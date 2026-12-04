import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundFx } from '../engine/audio';
import {
  BASE_SPRINT_SPEED_PX,
  BASE_WALK_SPEED_PX,
  buildWalkableGrid,
  CAMPUS_MAP,
  createInitialPatrolAgents,
  DOOR_EXIT_COOLDOWN_MS,
  findTriggeredRoom,
  getRoomEntranceWorldPoint,
  isOutdoorTile,
  isPlayerSpottedByPatrol,
  isRoomLocked,
  PLAYER_RADIUS_PX,
  resolveCircleGridCollision,
  resolveTapTargetPath,
  STAMINA_DRAIN_PER_SEC,
  STAMINA_IDLE_REGEN_PER_SEC,
  STAMINA_WALK_REGEN_PER_SEC,
  stepPatrolAgents,
  tileToWorldCenter,
  worldToTile,
  type PatrolAgentState,
} from '../engine/campusPhysics';
import { drawTopDownCharacter } from '../engine/characterCanvas';
import {
  getCampusSpeedMultiplier,
  getPreGameBoostConsumables,
  getStealthConeMultiplier,
  hasPatrolRadar,
} from '../engine/economy';
import type { SeasonId } from '../engine/environments';
import { hasUsedRoomOption } from '../engine/gameState';
import { translate } from '../engine/i18n';
import type { ConsumableItemId, Language, RoomId, RunState } from '../engine/types';
import { usePresence } from './ViewTransition';
import styles from './CampusMapView.module.css';

interface CampusMapViewProps {
  run: RunState;
  language: Language;
  season: SeasonId;
  targetRoom: RoomId;
  paused: boolean;
  mapOpen: boolean;
  onCloseMap: () => void;
  onToggleMap?: () => void;
  onLiveTimerTick: (remainingMs: number, stamina: number) => void;
  onSyncSnapshot: (
    playerPos: { x: number; y: number },
    stamina: number,
    remainingMs: number
  ) => void;
  onEnterRoom: (
    roomId: RoomId,
    playerPos: { x: number; y: number },
    stamina: number,
    remainingMs: number,
    spottedByPatrol: boolean
  ) => void;
  onOpenShadyDealer: (
    caughtByPatrol: boolean,
    playerPos?: { x: number; y: number },
    stamina?: number,
    remainingMs?: number
  ) => void;
  onReportInfraction: (kind: 'hallway_run' | 'recess_loiter') => void;
  onUseCampusSprintItem: (itemId: ConsumableItemId) => void;
  onExpireBell: () => void;
}

const DOUBLE_TAP_MS = 340;
const DOUBLE_TAP_RADIUS_PX = 52;
const DRAG_REPATH_MS = 55;

export function CampusMapView({
  run,
  language,
  season,
  targetRoom,
  paused,
  mapOpen,
  onCloseMap,
  onToggleMap,
  onLiveTimerTick,
  onSyncSnapshot,
  onEnterRoom,
  onOpenShadyDealer,
  onReportInfraction,
  onUseCampusSprintItem,
  onExpireBell,
}: CampusMapViewProps) {
  const campus = run.gradeState.campus;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const [alertMsg, setAlertMsg] = useState<string | null>(null);
  const [compassAngleDeg, setCompassAngleDeg] = useState(0);
  const [compassDistTiles, setCompassDistTiles] = useState(0);

  const grid = useMemo(() => buildWalkableGrid(CAMPUS_MAP, run.grade), [run.grade]);
  const speedMult = useMemo(
    () =>
      getCampusSpeedMultiplier(run.ownedGear) *
      (campus.campusSprintBoostActive ? 1.2 : 1.0),
    [run.ownedGear, campus.campusSprintBoostActive]
  );
  const stealthMult = useMemo(
    () => getStealthConeMultiplier(run.ownedGear),
    [run.ownedGear]
  );
  const radarActive = useMemo(() => hasPatrolRadar(run.ownedGear), [run.ownedGear]);
  const recessLocked = campus.period === 'RECESS' && hasUsedRoomOption(run, 'recess_yard');
  const activeShadySpotId = recessLocked ? null : campus.shadySpawnSpotId;

  const posRef = useRef({ ...campus.playerPos });
  const headingRef = useRef(0);
  const walkPhaseRef = useRef(0);
  const isMovingRef = useRef(false);
  const staminaRef = useRef(campus.stamina);
  const remainingMsRef = useRef(campus.periodRemainingMs);
  const cameraRef = useRef({ x: 0, y: 0, viewW: 360, viewH: 360 });
  const waypointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const tapMarkerRef = useRef<{ x: number; y: number; alpha: number } | null>(null);
  const sprintingRef = useRef(false);
  const keysRef = useRef<Set<string>>(new Set());
  const patrolsRef = useRef<PatrolAgentState[]>(createInitialPatrolAgents(campus.period));
  const doorCooldownRef = useRef(DOOR_EXIT_COOLDOWN_MS);
  const ignoreRoomRef = useRef<RoomId | null>(null);
  const ignoreShadyUntilLeaveRef = useRef(false);
  const warningCooldownRef = useRef(0);
  const recessLoiterMsRef = useRef(0);
  const stuckFramesRef = useRef(0);
  const bellFiredRef = useRef(false);
  const enteredRef = useRef(false);
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({
    time: 0,
    x: 0,
    y: 0,
  });
  const dragStateRef = useRef<{
    active: boolean;
    startClientX: number;
    startClientY: number;
    dragging: boolean;
    lastRepathTime: number;
  }>({ active: false, startClientX: 0, startClientY: 0, dragging: false, lastRepathTime: 0 });
  const alertTimerRef = useRef<number | null>(null);

  const showTempAlert = useCallback((msg: string) => {
    setAlertMsg(msg);
    if (alertTimerRef.current !== null) window.clearTimeout(alertTimerRef.current);
    alertTimerRef.current = window.setTimeout(() => {
      setAlertMsg(null);
      alertTimerRef.current = null;
    }, 2100);
  }, []);

  // Keep latest callbacks and reactive props in refs so parent re-renders
  // (e.g. 5Hz HUD clock ticks) NEVER tear down the 60fps Canvas loop or clear waypoints.
  const callbacksRef = useRef({
    onCloseMap,
    onToggleMap,
    onLiveTimerTick,
    onSyncSnapshot,
    onEnterRoom,
    onOpenShadyDealer,
    onReportInfraction,
    onExpireBell,
    showTempAlert,
  });
  callbacksRef.current = {
    onCloseMap,
    onToggleMap,
    onLiveTimerTick,
    onSyncSnapshot,
    onEnterRoom,
    onOpenShadyDealer,
    onReportInfraction,
    onExpireBell,
    showTempAlert,
  };

  const livePropsRef = useRef({
    paused,
    mapOpen,
    language,
    season,
    targetRoom,
    speedMult,
    stealthMult,
    radarActive,
    ownedGear: run.ownedGear,
    character: run.character,
    hungryDebuff: campus.hungryDebuff,
    campusSprintBoostActive: campus.campusSprintBoostActive,
    shadySpawnSpotId: activeShadySpotId,
    visitedRecessYard: campus.visitedRecessYard,
  });
  livePropsRef.current = {
    paused,
    mapOpen,
    language,
    season,
    targetRoom,
    speedMult,
    stealthMult,
    radarActive,
    ownedGear: run.ownedGear,
    character: run.character,
    hungryDebuff: campus.hungryDebuff,
    campusSprintBoostActive: campus.campusSprintBoostActive,
    shadySpawnSpotId: activeShadySpotId,
    visitedRecessYard: campus.visitedRecessYard,
  };

  useEffect(() => {
    return () => {
      if (alertTimerRef.current !== null) window.clearTimeout(alertTimerRef.current);
    };
  }, []);

  // Reset physics refs ONLY on mount or when grade/period changes (never on periodic snapshots)
  useEffect(() => {
    posRef.current = { ...campus.playerPos };
    staminaRef.current = campus.stamina;
    remainingMsRef.current = campus.periodRemainingMs;
    waypointsRef.current = [];
    sprintingRef.current = false;
    bellFiredRef.current = false;
    enteredRef.current = false;
    recessLoiterMsRef.current = 0;
    stuckFramesRef.current = 0;
    patrolsRef.current = createInitialPatrolAgents(campus.period);

    // Ignore immediate re-entry to the room we just exited from
    const nearbyExit = CAMPUS_MAP.rooms.find((r) => {
      const ex = tileToWorldCenter(r.exitSpawn.tx, r.exitSpawn.ty);
      return Math.hypot(ex.x - campus.playerPos.x, ex.y - campus.playerPos.y) < 20;
    });
    ignoreRoomRef.current = nearbyExit?.id ?? null;
    doorCooldownRef.current = DOOR_EXIT_COOLDOWN_MS;

    // If spawning right next to Shady Student (e.g. after closing Shady overlay), require walking away first
    if (campus.shadySpawnSpotId) {
      const spot = CAMPUS_MAP.shadySpots.find((s) => s.id === campus.shadySpawnSpotId);
      if (spot) {
        const sp = tileToWorldCenter(spot.tx, spot.ty, CAMPUS_MAP.tileSize);
        ignoreShadyUntilLeaveRef.current =
          Math.hypot(campus.playerPos.x - sp.x, campus.playerPos.y - sp.y) < 28;
      } else {
        ignoreShadyUntilLeaveRef.current = false;
      }
    } else {
      ignoreShadyUntilLeaveRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campus.period, run.grade]);

  // Reflect external sprint boost activation without clearing active walk path
  useEffect(() => {
    if (campus.campusSprintBoostActive) {
      staminaRef.current = 100;
    }
  }, [campus.campusSprintBoostActive]);

  // ResizeObserver for crisp iOS/Android HiDPI canvas
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const resize = () => {
      const w = Math.max(240, Math.floor(wrap.clientWidth || wrap.getBoundingClientRect().width));
      const h = Math.max(240, Math.floor(wrap.clientHeight || wrap.getBoundingClientRect().height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(w * dpr);
      const targetH = Math.floor(h * dpr);
      if (canvas.width !== targetW) canvas.width = targetW;
      if (canvas.height !== targetH) canvas.height = targetH;
      cameraRef.current.viewW = w;
      cameraRef.current.viewH = h;
    };

    resize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(resize);
      ro.observe(wrap);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Keyboard movement + M to toggle mini-map
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'm') {
        if (callbacksRef.current.onToggleMap) {
          callbacksRef.current.onToggleMap();
        } else {
          callbacksRef.current.onCloseMap();
        }
        return;
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift'].includes(k)) {
        keysRef.current.add(k);
        if (k !== 'shift') {
          waypointsRef.current = [];
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const navigateToWorldPoint = useCallback(
    (wx: number, wy: number, sprint: boolean) => {
      // Explicit tap on Shady Student allows immediate re-interaction
      const shadyId = livePropsRef.current.shadySpawnSpotId;
      if (shadyId) {
        const spot = CAMPUS_MAP.shadySpots.find((s) => s.id === shadyId);
        if (spot) {
          const sp = tileToWorldCenter(spot.tx, spot.ty, CAMPUS_MAP.tileSize);
          if (Math.hypot(wx - sp.x, wy - sp.y) < 28) {
            ignoreShadyUntilLeaveRef.current = false;
            if (Math.hypot(posRef.current.x - sp.x, posRef.current.y - sp.y) < 24) {
              if (!enteredRef.current) {
                enteredRef.current = true;
                const spottedBy = isPlayerSpottedByPatrol(
                  posRef.current.x,
                  posRef.current.y,
                  patrolsRef.current,
                  livePropsRef.current.stealthMult,
                  grid,
                  CAMPUS_MAP
                );
                soundFx.tap();
                callbacksRef.current.onOpenShadyDealer(
                  Boolean(spottedBy),
                  { ...posRef.current },
                  staminaRef.current,
                  remainingMsRef.current
                );
              }
              return;
            }
          }
        }
      }

      const res = resolveTapTargetPath(
        posRef.current.x,
        posRef.current.y,
        wx,
        wy,
        run.grade,
        grid,
        CAMPUS_MAP
      );
      if (res.lockedRoomId) {
        soundFx.wrong();
        callbacksRef.current.showTempAlert(
          translate(livePropsRef.current.language, 'ui.roomLockedGrade7')
        );
        return;
      }

      // Explicit tap on a room clears exit anti-bounce cooldown so player can walk right back in
      if (res.targetRoomId && res.targetRoomId === ignoreRoomRef.current) {
        ignoreRoomRef.current = null;
        doorCooldownRef.current = 0;
      }

      waypointsRef.current = res.waypoints;
      stuckFramesRef.current = 0;
      sprintingRef.current = sprint;
      const lastWp = res.waypoints[res.waypoints.length - 1];
      tapMarkerRef.current = {
        x: lastWp ? lastWp.x : wx,
        y: lastWp ? lastWp.y : wy,
        alpha: 1,
      };
    },
    [run.grade, grid]
  );

  const clientToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? cameraRef.current.viewW / rect.width : 1;
    const scaleY = rect.height > 0 ? cameraRef.current.viewH / rect.height : 1;
    const sx = (clientX - rect.left) * scaleX;
    const sy = (clientY - rect.top) * scaleY;
    return {
      sx,
      sy,
      wx: sx + cameraRef.current.x,
      wy: sy + cameraRef.current.y,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (livePropsRef.current.paused || livePropsRef.current.mapOpen) return;
    e.preventDefault();
    const pt = clientToWorld(e.clientX, e.clientY);
    if (!pt) return;

    const now = performance.now();
    const isDoubleTap =
      now - lastTapRef.current.time < DOUBLE_TAP_MS &&
      Math.hypot(pt.sx - lastTapRef.current.x, pt.sy - lastTapRef.current.y) <
        DOUBLE_TAP_RADIUS_PX;
    lastTapRef.current = { time: now, x: pt.sx, y: pt.sy };

    dragStateRef.current = {
      active: true,
      startClientX: e.clientX,
      startClientY: e.clientY,
      dragging: false,
      lastRepathTime: now,
    };

    navigateToWorldPoint(pt.wx, pt.wy, isDoubleTap);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active || livePropsRef.current.paused || livePropsRef.current.mapOpen) {
      return;
    }
    const dist = Math.hypot(
      e.clientX - dragStateRef.current.startClientX,
      e.clientY - dragStateRef.current.startClientY
    );
    const now = performance.now();
    if (dist > 14 && now - dragStateRef.current.lastRepathTime >= DRAG_REPATH_MS) {
      dragStateRef.current.dragging = true;
      dragStateRef.current.lastRepathTime = now;
      const pt = clientToWorld(e.clientX, e.clientY);
      if (!pt) return;
      navigateToWorldPoint(pt.wx, pt.wy, sprintingRef.current);
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
    dragStateRef.current.dragging = false;
  };

  // Main imperative 60Hz/120Hz delta-time physics + Canvas render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiTickAccum = 0;
    let snapshotAccum = 0;

    const isTimedPeriod =
      campus.period !== 'MORNING_ARRIVAL' && campus.period !== 'DISMISSAL';

    const updateCamera = () => {
      const viewW = cameraRef.current.viewW;
      const viewH = cameraRef.current.viewH;
      const worldW = CAMPUS_MAP.cols * CAMPUS_MAP.tileSize;
      const worldH = CAMPUS_MAP.rows * CAMPUS_MAP.tileSize;

      let camX = posRef.current.x - viewW / 2;
      let camY = posRef.current.y - viewH / 2;
      if (worldW <= viewW) {
        camX = -(viewW - worldW) / 2;
      } else {
        camX = Math.max(0, Math.min(worldW - viewW, camX));
      }
      if (worldH <= viewH) {
        camY = -(viewH - worldH) / 2;
      } else {
        camY = Math.max(0, Math.min(worldH - viewH, camY));
      }
      cameraRef.current.x = camX;
      cameraRef.current.y = camY;
    };

    updateCamera();

    const drawFrame = () => {
      updateCamera();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const lp = livePropsRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewW = cameraRef.current.viewW;
      const viewH = cameraRef.current.viewH;
      const ts = CAMPUS_MAP.tileSize;
      const camX = cameraRef.current.x;
      const camY = cameraRef.current.y;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = run.grade >= 7 ? '#94A3B8' : '#D6C7B2';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.translate(-camX, -camY);

      // 1. Tiles (floors, yard, walls)
      const indoorFloor = run.grade >= 7 ? '#E2E8F0' : '#FEF9E7';
      const yardFloor =
        lp.season === 'winter' ? '#F8FAFC' : lp.season === 'spring' ? '#DCFCE7' : '#ECFCCB';
      const wallFill = run.grade >= 7 ? '#334155' : '#475569';

      for (let ty = 0; ty < CAMPUS_MAP.rows; ty++) {
        const row = CAMPUS_MAP.layout[ty] ?? '';
        for (let tx = 0; tx < CAMPUS_MAP.cols; tx++) {
          const ch = row[tx] ?? '#';
          const rx = tx * ts;
          const ry = ty * ts;
          if (ch === '#') {
            ctx.fillStyle = wallFill;
            ctx.fillRect(rx, ry, ts, ts);
          } else if (ch === ',') {
            ctx.fillStyle = yardFloor;
            ctx.fillRect(rx, ry, ts, ts);
          } else {
            ctx.fillStyle = indoorFloor;
            ctx.fillRect(rx, ry, ts, ts);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(rx, ry, ts, ts);
          }
        }
      }

      // 2. Room Zones + Doorway Mats + Labels
      const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 220);

      for (const room of CAMPUS_MAP.rooms) {
        const locked = isRoomLocked(room, run.grade);
        const isTarget = room.id === lp.targetRoom;
        const bx = room.bounds.x * ts;
        const by = room.bounds.y * ts;
        const bw = room.bounds.w * ts;
        const bh = room.bounds.h * ts;

        ctx.fillStyle = locked ? '#CBD5E1' : room.color;
        ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
        ctx.strokeStyle = isTarget ? '#D97706' : '#64748B';
        ctx.lineWidth = isTarget ? 2.5 : 1.2;
        ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

        // Doorway trigger mat
        const dx = room.doorTrigger.x * ts;
        const dy = room.doorTrigger.y * ts;
        const dw = room.doorTrigger.w * ts;
        const dh = room.doorTrigger.h * ts;

        if (locked) {
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(dx + 2, dy + 2, dw - 4, dh - 4);
        } else {
          ctx.fillStyle = isTarget
            ? `rgba(34, 197, 94, ${0.4 + 0.45 * pulse})`
            : 'rgba(59, 130, 246, 0.24)';
          ctx.fillRect(dx + 2, dy + 2, dw - 4, dh - 4);
          if (isTarget) {
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 2;
            ctx.strokeRect(dx + 2, dy + 2, dw - 4, dh - 4);
          }
        }

        // Room placeholder label
        ctx.fillStyle = locked ? '#475569' : '#0F172A';
        ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = locked
          ? `🔒 ${translate(lp.language, 'ui.grade7Short')}`
          : translate(lp.language, `rooms.${room.id}.short`);
        ctx.fillText(label, bx + bw / 2, by + bh / 2, bw - 6);
      }

      // 3. Shady Student Spot (if spawned)
      if (lp.shadySpawnSpotId) {
        const spot = CAMPUS_MAP.shadySpots.find((s) => s.id === lp.shadySpawnSpotId);
        if (spot) {
          const sp = tileToWorldCenter(spot.tx, spot.ty, ts);
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🕶️', sp.x, sp.y + 1);
        }
      }

      // 4. Dotted Path Preview, Destination Dot & Tap Ripple
      if (waypointsRef.current.length > 0) {
        ctx.strokeStyle = sprintingRef.current ? '#0EA5E9' : '#2563EB';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(posRef.current.x, posRef.current.y);
        for (const wp of waypointsRef.current) {
          ctx.lineTo(wp.x, wp.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        const dest = waypointsRef.current[waypointsRef.current.length - 1];
        ctx.fillStyle = sprintingRef.current ? '#0EA5E9' : '#2563EB';
        ctx.beginPath();
        ctx.arc(dest.x, dest.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (tapMarkerRef.current && tapMarkerRef.current.alpha > 0.05) {
        ctx.strokeStyle = `rgba(37, 99, 235, ${tapMarkerRef.current.alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(
          tapMarkerRef.current.x,
          tapMarkerRef.current.y,
          12 * (1.2 - tapMarkerRef.current.alpha * 0.4),
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      // 5. Patrol Agents & Vision Cones
      for (const agent of patrolsRef.current) {
        if (!agent.active) continue;
        const coneLen = agent.def.visionRangePx * lp.stealthMult;
        const halfRad = (agent.def.visionHalfAngleDeg * Math.PI) / 180;

        ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
        ctx.beginPath();
        ctx.moveTo(agent.x, agent.y);
        ctx.arc(
          agent.x,
          agent.y,
          coneLen,
          agent.headingRad - halfRad,
          agent.headingRad + halfRad
        );
        ctx.closePath();
        ctx.fill();

        if (lp.radarActive) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(agent.x, agent.y, 18 + 4 * pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = agent.def.role === 'yard_monitor' ? '#F59E0B' : '#DC2626';
        ctx.beginPath();
        ctx.arc(agent.x, agent.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(agent.def.role === 'yard_monitor' ? '🦺' : '👩‍🏫', agent.x, agent.y + 1);
      }

      // 6. Dynamic Top-Down Player Character
      const px = posRef.current.x;
      const py = posRef.current.y;
      drawTopDownCharacter(ctx, {
        x: px,
        y: py,
        headingRad: headingRef.current,
        radius: PLAYER_RADIUS_PX,
        walkPhase: walkPhaseRef.current,
        isMoving: isMovingRef.current,
        isSprinting: sprintingRef.current,
        sprintBoostActive: lp.campusSprintBoostActive,
        character: lp.character,
        ownedGear: lp.ownedGear,
      });

      ctx.restore();
    };

    const tick = (now: number) => {
      const dtMs = Math.min(60, Math.max(0, now - lastTime));
      lastTime = now;
      const dtSec = dtMs / 1000;
      const lp = livePropsRef.current;

      if (!lp.paused && !lp.mapOpen && !enteredRef.current) {
        if (doorCooldownRef.current > 0) {
          doorCooldownRef.current = Math.max(0, doorCooldownRef.current - dtMs);
        }
        if (warningCooldownRef.current > 0) {
          warningCooldownRef.current = Math.max(0, warningCooldownRef.current - dtMs);
        }
        if (tapMarkerRef.current) {
          tapMarkerRef.current.alpha = Math.max(0, tapMarkerRef.current.alpha - dtSec * 1.4);
        }

        // Keyboard velocity
        let kvx = 0;
        let kvy = 0;
        if (keysRef.current.has('w') || keysRef.current.has('arrowup')) kvy -= 1;
        if (keysRef.current.has('s') || keysRef.current.has('arrowdown')) kvy += 1;
        if (keysRef.current.has('a') || keysRef.current.has('arrowleft')) kvx -= 1;
        if (keysRef.current.has('d') || keysRef.current.has('arrowright')) kvx += 1;

        const keySprint = keysRef.current.has('shift');
        let moving = false;
        let activeSprint = false;

        if (kvx !== 0 || kvy !== 0) {
          moving = true;
          activeSprint = keySprint;
        } else if (waypointsRef.current.length > 0) {
          moving = true;
          activeSprint = sprintingRef.current;
        }

        const hungrySpeedMult = lp.hungryDebuff ? 0.88 : 1.0;
        const canSprint =
          lp.campusSprintBoostActive || staminaRef.current > 2;
        const isSprintingNow = activeSprint && canSprint;
        isMovingRef.current = moving;
        if (moving) {
          walkPhaseRef.current += dtSec * (isSprintingNow ? 14 : 9);
        }
        const moveSpeed =
          (isSprintingNow ? BASE_SPRINT_SPEED_PX : BASE_WALK_SPEED_PX) *
          lp.speedMult *
          hungrySpeedMult;

        if (kvx !== 0 || kvy !== 0) {
          const len = Math.hypot(kvx, kvy);
          headingRef.current = Math.atan2(kvy, kvx);
          const nextX = posRef.current.x + (kvx / len) * moveSpeed * dtSec;
          const nextY = posRef.current.y + (kvy / len) * moveSpeed * dtSec;
          posRef.current = resolveCircleGridCollision(
            nextX,
            nextY,
            posRef.current.x,
            posRef.current.y,
            PLAYER_RADIUS_PX,
            grid,
            CAMPUS_MAP
          );
        } else if (waypointsRef.current.length > 0) {
          let remainingStep = moveSpeed * dtSec;
          while (remainingStep > 0.01 && waypointsRef.current.length > 0) {
            const target = waypointsRef.current[0];
            const dx = target.x - posRef.current.x;
            const dy = target.y - posRef.current.y;
            const dist = Math.hypot(dx, dy);

            if (dist <= remainingStep || dist < 1.5) {
              const resolved = resolveCircleGridCollision(
                target.x,
                target.y,
                posRef.current.x,
                posRef.current.y,
                PLAYER_RADIUS_PX,
                grid,
                CAMPUS_MAP
              );
              posRef.current = resolved;
              waypointsRef.current.shift();
              remainingStep -= dist;
              stuckFramesRef.current = 0;
              if (waypointsRef.current.length === 0) {
                sprintingRef.current = false;
              }
            } else {
              headingRef.current = Math.atan2(dy, dx);
              const prevX = posRef.current.x;
              const prevY = posRef.current.y;
              const nextX = prevX + (dx / dist) * remainingStep;
              const nextY = prevY + (dy / dist) * remainingStep;
              const resolved = resolveCircleGridCollision(
                nextX,
                nextY,
                prevX,
                prevY,
                PLAYER_RADIUS_PX,
                grid,
                CAMPUS_MAP
              );
              posRef.current = resolved;
              const moved = Math.hypot(resolved.x - prevX, resolved.y - prevY);
              if (moved < 0.05 && remainingStep > 0.25) {
                stuckFramesRef.current += 1;
                if (stuckFramesRef.current > 8) {
                  // Unstuck gracefully if wedged against a corner
                  waypointsRef.current.shift();
                  stuckFramesRef.current = 0;
                  if (waypointsRef.current.length === 0) {
                    sprintingRef.current = false;
                  }
                }
              } else {
                stuckFramesRef.current = 0;
              }
              remainingStep = 0;
            }
          }
        }

        // Stamina update
        const regenFactor = lp.hungryDebuff ? 0.65 : 1.0;
        if (lp.campusSprintBoostActive) {
          staminaRef.current = 100;
        } else if (isSprintingNow && moving) {
          staminaRef.current = Math.max(0, staminaRef.current - STAMINA_DRAIN_PER_SEC * dtSec);
          if (staminaRef.current <= 0) {
            sprintingRef.current = false;
          }
        } else if (moving) {
          staminaRef.current = Math.min(
            100,
            staminaRef.current + STAMINA_WALK_REGEN_PER_SEC * regenFactor * dtSec
          );
        } else {
          staminaRef.current = Math.min(
            100,
            staminaRef.current + STAMINA_IDLE_REGEN_PER_SEC * regenFactor * dtSec
          );
        }

        // Patrol step + hallway sprint / recess loiter checks
        stepPatrolAgents(patrolsRef.current, dtSec, campus.period, CAMPUS_MAP);
        const pTile = worldToTile(posRef.current.x, posRef.current.y, CAMPUS_MAP.tileSize);
        const outdoors = isOutdoorTile(pTile.tx, pTile.ty, CAMPUS_MAP);
        const spottedBy = isPlayerSpottedByPatrol(
          posRef.current.x,
          posRef.current.y,
          patrolsRef.current,
          lp.stealthMult,
          grid,
          CAMPUS_MAP
        );

        if (isSprintingNow && !outdoors && spottedBy && warningCooldownRef.current <= 0) {
          warningCooldownRef.current = 3800;
          soundFx.wrong();
          callbacksRef.current.showTempAlert(translate(lp.language, 'ui.noRunningInHalls'));
          callbacksRef.current.onReportInfraction('hallway_run');
        }

        if (campus.period === 'RECESS' && !lp.visitedRecessYard && !outdoors) {
          recessLoiterMsRef.current += dtMs;
          if (recessLoiterMsRef.current > 12000 && spottedBy && warningCooldownRef.current <= 0) {
            recessLoiterMsRef.current = 6000;
            warningCooldownRef.current = 4500;
            soundFx.wrong();
            callbacksRef.current.showTempAlert(
              translate(lp.language, 'ui.recessGoOutsideWarning')
            );
            callbacksRef.current.onReportInfraction('recess_loiter');
          }
        }

        // Shady Student proximity trigger (requires stepping away after closing overlay)
        if (lp.shadySpawnSpotId) {
          const spot = CAMPUS_MAP.shadySpots.find((s) => s.id === lp.shadySpawnSpotId);
          if (spot) {
            const sp = tileToWorldCenter(spot.tx, spot.ty, CAMPUS_MAP.tileSize);
            const distToShady = Math.hypot(posRef.current.x - sp.x, posRef.current.y - sp.y);
            if (ignoreShadyUntilLeaveRef.current) {
              if (distToShady > 32) {
                ignoreShadyUntilLeaveRef.current = false;
              }
            } else if (distToShady < 22) {
              enteredRef.current = true;
              soundFx.tap();
              callbacksRef.current.onOpenShadyDealer(
                Boolean(spottedBy),
                { ...posRef.current },
                staminaRef.current,
                remainingMsRef.current
              );
              return;
            }
          }
        }

        // Doorway entry check
        const doorRes = findTriggeredRoom(
          posRef.current.x,
          posRef.current.y,
          run.grade,
          ignoreRoomRef.current,
          doorCooldownRef.current,
          CAMPUS_MAP
        );
        if (doorRes.room) {
          enteredRef.current = true;
          soundFx.click();
          callbacksRef.current.onEnterRoom(
            doorRes.room.id,
            { ...posRef.current },
            staminaRef.current,
            remainingMsRef.current,
            Boolean(spottedBy)
          );
          return;
        }

        // Period clock countdown
        if (isTimedPeriod) {
          remainingMsRef.current = Math.max(0, remainingMsRef.current - dtMs);
          if (remainingMsRef.current <= 0 && !bellFiredRef.current) {
            bellFiredRef.current = true;
            soundFx.bell();
            callbacksRef.current.onExpireBell();
            return;
          }
        }

        // Compass update & throttled HUD sync (5Hz)
        uiTickAccum += dtMs;
        if (uiTickAccum >= 180) {
          uiTickAccum = 0;
          callbacksRef.current.onLiveTimerTick(remainingMsRef.current, staminaRef.current);

          const targetPt = getRoomEntranceWorldPoint(lp.targetRoom, CAMPUS_MAP);
          const dx = targetPt.x - posRef.current.x;
          const dy = targetPt.y - posRef.current.y;
          setCompassAngleDeg((Math.atan2(dy, dx) * 180) / Math.PI);
          setCompassDistTiles(Math.max(0, Math.round(Math.hypot(dx, dy) / CAMPUS_MAP.tileSize)));
        }

        // Periodic checkpoint snapshot (2s)
        snapshotAccum += dtMs;
        if (snapshotAccum >= 2000) {
          snapshotAccum = 0;
          callbacksRef.current.onSyncSnapshot(
            { ...posRef.current },
            staminaRef.current,
            remainingMsRef.current
          );
        }
      }

      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (!enteredRef.current && !bellFiredRef.current) {
        callbacksRef.current.onSyncSnapshot(
          { ...posRef.current },
          staminaRef.current,
          remainingMsRef.current
        );
      }
    };
  }, [run.grade, campus.period, grid]);

  const sprintConsumables = getPreGameBoostConsumables(run.consumables).filter((item) =>
    Boolean(item.onUse?.tracksStat === 'energyDrinksConsumed')
  );
  const showSprintBtn =
    !campus.campusSprintBoostActive && sprintConsumables.length > 0;
  const sprintPresence = usePresence(showSprintBtn, 200);
  const lastSprintIdRef = useRef<ConsumableItemId | null>(null);
  if (showSprintBtn && sprintConsumables[0]) {
    lastSprintIdRef.current = sprintConsumables[0].id;
  }
  const activeSprintId = sprintConsumables[0]?.id ?? lastSprintIdRef.current;

  const alertPresence = usePresence(Boolean(alertMsg), 220);
  const lastAlertRef = useRef<string | null>(null);
  if (alertMsg) lastAlertRef.current = alertMsg;
  const displayedAlert = alertMsg ?? lastAlertRef.current;

  const mapPresence = usePresence(mapOpen, 220);

  return (
    <div ref={wrapRef} className={`${styles.wrap} no-select`}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      <div className={styles.hintPill}>
        {translate(language, 'ui.campusControlsHint')}
      </div>

      {alertPresence.shouldRender && displayedAlert && (
        <div
          className={`${styles.alertToast} ${
            alertPresence.stage === 'exit' ? styles.toastExit : styles.toastEnter
          }`}
        >
          {displayedAlert}
        </div>
      )}

      <div className={styles.compassBadge}>
        <span
          className={styles.compassArrow}
          style={{ transform: `rotate(${compassAngleDeg}deg)` }}
          aria-hidden="true"
        >
          ➤
        </span>
        <span>
          {translate(language, `rooms.${targetRoom}.short`)} ({compassDistTiles}m)
        </span>
      </div>

      {sprintPresence.shouldRender && activeSprintId && (
        <button
          type="button"
          className={`${styles.sprintConsumableBtn} ${
            sprintPresence.stage === 'exit' ? 'pop-out' : 'pop-in'
          }`}
          disabled={sprintPresence.stage === 'exit'}
          onClick={() => {
            soundFx.correct();
            onUseCampusSprintItem(activeSprintId);
          }}
        >
          ⚡ {translate(language, `items.${activeSprintId}.name`)}
        </button>
      )}

      {mapPresence.shouldRender && (
        <div
          className={`${styles.minimapOverlay} ${
            mapPresence.stage === 'exit' ? 'modal-backdrop-exit' : 'modal-backdrop-enter'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={translate(language, 'ui.miniMapTitle')}
        >
          <div
            className={`${styles.minimapCard} ${
              mapPresence.stage === 'exit' ? 'modal-card-exit' : 'modal-card-enter'
            }`}
          >
            <div className={styles.minimapHeader}>
              <h3>🗺️ {translate(language, 'ui.miniMapTitle')}</h3>
              <button
                type="button"
                className={`btn-secondary ${styles.minimapClose}`}
                onClick={onCloseMap}
              >
                {translate(language, 'ui.close')}
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
              {translate(language, 'ui.miniMapHint')}
              {radarActive && activeShadySpotId
                ? ` · 🕶️ ${translate(language, 'ui.shadyDetectedHint')}`
                : ''}
            </p>
            <div className={styles.minimapGrid}>
              {CAMPUS_MAP.rooms.map((room) => {
                const locked = isRoomLocked(room, run.grade);
                const isTarget = room.id === targetRoom;
                const shadyHere =
                  activeShadySpotId &&
                  CAMPUS_MAP.shadySpots.find((s) => s.id === activeShadySpotId)
                    ?.areaHintRoom === room.id;

                return (
                  <button
                    key={room.id}
                    type="button"
                    className={`${styles.minimapRoomBtn} ${
                      isTarget ? styles.minimapRoomTarget : ''
                    } ${locked ? styles.minimapRoomLocked : ''}`}
                    onClick={() => {
                      if (locked) {
                        soundFx.wrong();
                        showTempAlert(translate(language, 'ui.roomLockedGrade7'));
                        return;
                      }
                      const pt = getRoomEntranceWorldPoint(room.id, CAMPUS_MAP);
                      navigateToWorldPoint(pt.x, pt.y, false);
                      onCloseMap();
                    }}
                  >
                    <span>
                      {translate(language, `rooms.${room.id}.name`)}
                      {shadyHere && radarActive ? ' 🕶️' : ''}
                    </span>
                    <span>{locked ? '🔒' : isTarget ? '🎯' : '➜'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
