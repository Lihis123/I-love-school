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
import type {
  CharacterProfile,
  ConsumableItemId,
  Language,
  RoomId,
  RunState,
} from '../engine/types';
import { GameArtIcon } from './GameArt';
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

/** Deterministic 0..1 hash per tile so floor texture is stable between frames. */
function tileHash(tx: number, ty: number): number {
  let h = (tx * 374761393 + ty * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function traceRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

const PATROL_TEACHER_PROFILE: Partial<CharacterProfile> = {
  skinTone: 'light',
  hairStyle: 'ponytail',
  hairColor: 'auburn',
  eyeColor: 'dark',
  outfitStyle: 'sweater',
  outfitColor: 'charcoal',
  accessory: 'glasses',
  backpackColor: 'charcoal',
};

const PATROL_MONITOR_PROFILE: Partial<CharacterProfile> = {
  skinTone: 'warm',
  hairStyle: 'short',
  hairColor: 'dark_brown',
  eyeColor: 'dark',
  outfitStyle: 'jacket',
  outfitColor: 'amber',
  accessory: 'cap',
  backpackColor: 'charcoal',
};

/** AI-generated seamless ground/wall textures (ComfyUI pipeline). */
const TEXTURE_MODULES = import.meta.glob('../assets/textures/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const TEXTURE_URLS: Record<string, string> = {};
for (const [path, url] of Object.entries(TEXTURE_MODULES)) {
  const match = path.match(/\/([^/]+)\.jpg$/);
  if (match) TEXTURE_URLS[match[1]] = url;
}

const textureImageCache = new Map<string, HTMLImageElement>();
function getTextureImage(name: string): HTMLImageElement | null {
  const url = TEXTURE_URLS[name];
  if (!url || typeof Image === 'undefined') return null;
  let img = textureImageCache.get(name);
  if (!img) {
    img = new Image();
    img.src = url;
    textureImageCache.set(name, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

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
  const patternCacheRef = useRef(new Map<string, CanvasPattern>());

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
      const bgGrad = ctx.createLinearGradient(0, 0, 0, viewH);
      if (run.grade >= 7) {
        bgGrad.addColorStop(0, '#A8B6C8');
        bgGrad.addColorStop(1, '#7E90A8');
      } else {
        bgGrad.addColorStop(0, '#E3D3B8');
        bgGrad.addColorStop(1, '#CBB99B');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.translate(-camX, -camY);

      // 1. Tiles (floors, yard, walls)
      const indoorFloor = run.grade >= 7 ? '#E2E8F0' : '#FEF9E7';
      const yardFloor =
        lp.season === 'winter' ? '#F8FAFC' : lp.season === 'spring' ? '#DCFCE7' : '#ECFCCB';
      const wallFill = run.grade >= 7 ? '#334155' : '#475569';

      const patternFor = (name: string): CanvasPattern | null => {
        const cached = patternCacheRef.current.get(name);
        if (cached) return cached;
        const img = getTextureImage(name);
        if (!img) return null;
        const pat = ctx.createPattern(img, 'repeat');
        if (pat) patternCacheRef.current.set(name, pat);
        return pat;
      };
      const brickPattern = patternFor('tex_brick');
      const grassPattern = patternFor(lp.season === 'winter' ? 'tex_snow' : 'tex_grass');
      const floorPattern = patternFor(run.grade >= 7 ? 'tex_floor_cool' : 'tex_floor_warm');

      for (let ty = 0; ty < CAMPUS_MAP.rows; ty++) {
        const row = CAMPUS_MAP.layout[ty] ?? '';
        for (let tx = 0; tx < CAMPUS_MAP.cols; tx++) {
          const ch = row[tx] ?? '#';
          const rx = tx * ts;
          const ry = ty * ts;
          const hsh = tileHash(tx, ty);
          if (ch === '#') {
            // Brick texture (or flat fallback) with top highlight and soft base shadow
            ctx.fillStyle = brickPattern ?? wallFill;
            ctx.fillRect(rx, ry, ts, ts);
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(rx, ry, ts, 3);
            ctx.fillStyle = 'rgba(0,0,0,0.18)';
            ctx.fillRect(rx, ry + ts - 3, ts, 3);
            if (!brickPattern) {
              ctx.strokeStyle = 'rgba(15,23,42,0.28)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(rx, ry + ts / 2);
              ctx.lineTo(rx + ts, ry + ts / 2);
              const seamX = rx + ((tx + ty) % 2 === 0 ? ts * 0.35 : ts * 0.7);
              ctx.moveTo(seamX, ry);
              ctx.lineTo(seamX, ry + ts / 2);
              ctx.moveTo(rx + ts - seamX + rx, ry + ts / 2);
              ctx.lineTo(rx + ts - seamX + rx, ry + ts);
              ctx.stroke();
            }
            if (hsh < 0.1) {
              ctx.fillStyle = 'rgba(255,255,255,0.1)';
              ctx.fillRect(rx + hsh * 200, ry + 6, 4, 4);
            }
          } else if (ch === ',') {
            ctx.fillStyle = grassPattern ?? yardFloor;
            ctx.fillRect(rx, ry, ts, ts);
            // Mottled ground patch
            if (hsh < 0.22) {
              ctx.fillStyle =
                run.grade >= 7
                  ? 'rgba(100,116,139,0.13)'
                  : lp.season === 'winter'
                    ? 'rgba(148,163,184,0.18)'
                    : 'rgba(22,101,52,0.12)';
              ctx.beginPath();
              ctx.ellipse(
                rx + 6 + hsh * 90,
                ry + 8 + ((hsh * 7919) % 16),
                7,
                4.5,
                hsh * 2,
                0,
                Math.PI * 2,
              );
              ctx.fill();
            }
            if (lp.season === 'winter') {
              // Snow sparkle + occasional footprint pair
              if (hsh < 0.3) {
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.fillRect(rx + 5 + hsh * 70, ry + 6 + ((hsh * 104729) % 20), 2, 2);
              }
              if (hsh > 0.82) {
                ctx.fillStyle = 'rgba(148,163,184,0.4)';
                ctx.beginPath();
                ctx.ellipse(rx + 10, ry + 12, 3, 2, 0.4, 0, Math.PI * 2);
                ctx.ellipse(rx + 18, ry + 20, 3, 2, 0.4, 0, Math.PI * 2);
                ctx.fill();
              }
            } else if (hsh < 0.45) {
              // Grass tufts
              ctx.strokeStyle = lp.season === 'spring' ? '#16A34A' : '#65A30D';
              ctx.lineWidth = 1.3;
              const gx = rx + 6 + hsh * 44;
              const gy = ry + 10 + ((hsh * 31337) % 14);
              ctx.beginPath();
              ctx.moveTo(gx, gy);
              ctx.lineTo(gx - 2, gy - 5);
              ctx.moveTo(gx + 3, gy);
              ctx.lineTo(gx + 3, gy - 6);
              ctx.moveTo(gx + 6, gy);
              ctx.lineTo(gx + 8, gy - 4);
              ctx.stroke();
              if (lp.season === 'spring' && hsh < 0.16) {
                ctx.fillStyle = '#F472B6';
                ctx.beginPath();
                ctx.arc(gx + 3, gy - 7, 1.8, 0, Math.PI * 2);
                ctx.fill();
              }
              if (lp.season === 'autumn' && hsh < 0.2) {
                ctx.fillStyle = '#EA580C';
                ctx.beginPath();
                ctx.ellipse(gx + 2, gy - 3, 2.6, 1.6, 0.7, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.strokeStyle = 'rgba(22,101,52,0.10)';
            ctx.lineWidth = 1;
            ctx.strokeRect(rx + 0.5, ry + 0.5, ts - 1, ts - 1);
          } else {
            // Indoor tile: AI floor texture (or flat) + subtle checker + grout + scuff
            ctx.fillStyle = floorPattern ?? indoorFloor;
            ctx.fillRect(rx, ry, ts, ts);
            if ((tx + ty) % 2 === 0) {
              ctx.fillStyle = floorPattern ? 'rgba(148,163,184,0.07)' : 'rgba(148,163,184,0.13)';
              ctx.fillRect(rx, ry, ts, ts);
            }
            ctx.fillStyle = 'rgba(255,255,255,0.20)';
            ctx.fillRect(rx, ry, ts, 2);
            ctx.strokeStyle = 'rgba(100,116,139,0.28)';
            ctx.lineWidth = 1;
            ctx.strokeRect(rx + 0.5, ry + 0.5, ts - 1, ts - 1);
            if (hsh < 0.07) {
              ctx.strokeStyle = 'rgba(71,85,105,0.35)';
              ctx.beginPath();
              ctx.arc(rx + 16, ry + 16, 5, hsh * 20, hsh * 20 + 1.6);
              ctx.stroke();
            }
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

        // Room floor with soft top sheen + border
        ctx.fillStyle = locked ? '#CBD5E1' : room.color;
        ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(bx + 1, by + 1, bw - 2, 5);
        ctx.strokeStyle = isTarget ? '#D97706' : '#64748B';
        ctx.lineWidth = isTarget ? 2.5 : 1.4;
        ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
        if (isTarget) {
          ctx.strokeStyle = `rgba(217,119,6,${0.35 + 0.3 * pulse})`;
          ctx.lineWidth = 4;
          ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);
        }

        // Top-down furniture per room (visual only)
        if (!locked) {
          const fx = (x: number, y: number, w: number, h: number, fill: string, alpha = 1) => {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = fill;
            traceRoundRect(ctx, bx + x, by + y, w, h, 2.5);
            ctx.fill();
            ctx.restore();
          };
          const dot = (x: number, y: number, r: number, fill: string) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.arc(bx + x, by + y, r, 0, Math.PI * 2);
            ctx.fill();
          };
          const deskCol = 'rgba(146,64,14,0.5)';
          switch (room.id) {
            case 'classroom_desk': {
              fx(4, 3, bw - 8, 7, 'rgba(20,83,45,0.6)'); // chalkboard strip
              fx(10, 14, bw - 20, 7, 'rgba(120,53,15,0.55)'); // teacher desk
              for (let r = 0; r < 2; r++)
                for (let c = 0; c < 4; c++)
                  fx(10 + c * ((bw - 24) / 4), 28 + r * 15, 17, 10, deskCol);
              dot(bw - 16, 17, 2.5, '#EF4444'); // apple on teacher desk
              break;
            }
            case 'art_science_room': {
              fx(7, 6, 28, 11, 'rgba(22,101,52,0.5)'); // sink counter
              fx(bw - 40, 8, 30, 13, 'rgba(109,40,217,0.45)'); // supply table
              fx(10, bh - 18, 34, 11, deskCol);
              fx(bw - 46, bh - 18, 34, 11, deskCol);
              // Easel triangles
              ctx.strokeStyle = 'rgba(120,53,15,0.7)';
              ctx.lineWidth = 2;
              for (const ex of [bw * 0.42, bw * 0.62]) {
                ctx.beginPath();
                ctx.moveTo(bx + ex, by + 22);
                ctx.lineTo(bx + ex + 9, by + 40);
                ctx.moveTo(bx + ex, by + 22);
                ctx.lineTo(bx + ex - 9, by + 40);
                ctx.stroke();
              }
              dot(bw - 24, 13, 3, '#EC4899');
              dot(bw - 16, 13, 3, '#2563EB');
              break;
            }
            case 'woodshop_workshop': {
              fx(6, 5, bw - 12, 9, 'rgba(120,53,15,0.6)'); // tool cabinet
              fx(10, 22, bw - 20, 12, deskCol); // benches
              fx(10, 42, bw - 20, 12, deskCol);
              fx(bw - 22, bh - 16, 14, 10, 'rgba(253,230,138,0.8)'); // plank stack
              break;
            }
            case 'music_bio_lab': {
              fx(6, 5, bw - 12, 8, 'rgba(124,58,237,0.5)'); // specimen shelf
              dot(16, 9, 2.5, '#22C55E');
              dot(26, 9, 2.5, '#38BDF8');
              dot(36, 9, 2.5, '#F472B6');
              fx(bw - 44, bh - 15, 36, 9, 'rgba(255,255,255,0.85)'); // keyboard
              ctx.fillStyle = 'rgba(15,23,42,0.8)';
              for (let k = 0; k < 5; k++) ctx.fillRect(bx + bw - 38 + k * 7, by + bh - 15, 3.5, 5);
              fx(10, 24, 22, 26, 'rgba(5,150,105,0.45)'); // lab bench
              break;
            }
            case 'computer_lab': {
              for (let r = 0; r < 2; r++)
                for (let c = 0; c < 3; c++) {
                  const cx0 = 10 + c * ((bw - 24) / 3);
                  fx(cx0, 14 + r * 20, 24, 13, 'rgba(30,41,59,0.75)');
                  fx(cx0 + 4, 17 + r * 20, 16, 7, 'rgba(56,189,248,0.85)');
                }
              break;
            }
            case 'hallway_lockers': {
              for (let c = 0; c < 6; c++) {
                fx(4 + c * 10, 4, 8, 10, 'rgba(71,85,105,0.65)');
                dot(10 + c * 10, 9, 1.1, '#FACC15');
              }
              break;
            }
            case 'library_study': {
              fx(4, 4, bw - 8, 9, 'rgba(146,64,14,0.65)'); // shelves
              for (let c = 0; c < 8; c++) fx(8 + c * ((bw - 16) / 8), 6, 5, 5, c % 3 ? 'rgba(239,68,68,0.7)' : 'rgba(37,99,235,0.7)');
              fx(bw * 0.3, bh - 22, bw * 0.4, 12, deskCol); // reading table
              fx(bw * 0.3, 24, bw * 0.4, 12, deskCol);
              break;
            }
            case 'nurse_office': {
              fx(8, 12, 30, 14, 'rgba(255,255,255,0.9)'); // beds
              fx(8, 34, 30, 14, 'rgba(255,255,255,0.9)');
              fx(11, 15, 9, 7, 'rgba(252,165,165,0.9)');
              fx(11, 37, 9, 7, 'rgba(252,165,165,0.9)');
              fx(bw - 30, 10, 20, 16, 'rgba(255,255,255,0.9)'); // cabinet
              dot(bw - 20, 18, 3.2, '#EF4444');
              break;
            }
            case 'kiosk_shop': {
              // Awning stripes along the top edge
              for (let c = 0; c < Math.floor(bw / 14); c++) {
                ctx.fillStyle = c % 2 ? 'rgba(255,255,255,0.85)' : 'rgba(220,38,38,0.75)';
                ctx.fillRect(bx + 4 + c * 14, by + 3, 13, 8);
              }
              fx(8, bh - 20, bw - 16, 12, 'rgba(146,64,14,0.6)'); // counter
              dot(20, bh - 14, 3, '#FACC15');
              dot(30, bh - 14, 2.4, '#EC4899');
              dot(bw - 22, bh - 14, 3, '#06B6D4');
              break;
            }
            case 'principals_office': {
              fx(bw * 0.45, bh * 0.38, bw * 0.45, 18, 'rgba(120,53,15,0.65)'); // big desk
              dot(bw * 0.38, bh * 0.5, 6, 'rgba(71,85,105,0.7)'); // chair
              fx(8, 6, bw * 0.4, 9, 'rgba(146,64,14,0.55)'); // cabinet
              fx(bw - 18, 6, 11, 16, 'rgba(37,99,235,0.55)'); // flag block
              break;
            }
            case 'gym_track': {
              ctx.strokeStyle = 'rgba(234,88,12,0.55)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(bx + bw / 2, by + bh / 2, Math.min(bw, bh) * 0.22, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = 'rgba(255,255,255,0.65)';
              ctx.beginPath();
              ctx.moveTo(bx + 4, by + bh * 0.35);
              ctx.lineTo(bx + bw - 4, by + bh * 0.35);
              ctx.moveTo(bx + 4, by + bh * 0.65);
              ctx.lineTo(bx + bw - 4, by + bh * 0.65);
              ctx.stroke();
              fx(6, 6, 18, 7, 'rgba(37,99,235,0.55)'); // mats
              fx(bw - 24, bh - 13, 18, 7, 'rgba(220,38,38,0.5)');
              break;
            }
            case 'cafeteria': {
              fx(6, 5, bw - 12, 10, 'rgba(148,163,184,0.7)'); // serving counter
              for (let r = 0; r < 2; r++)
                for (let c = 0; c < 4; c++) {
                  dot(24 + c * ((bw - 48) / 3), 34 + r * 26, 9, 'rgba(180,83,9,0.55)');
                  dot(24 + c * ((bw - 48) / 3), 34 + r * 26, 5, 'rgba(255,255,255,0.75)');
                }
              break;
            }
            case 'auditorium_ceremony': {
              fx(4, 3, bw - 8, 10, 'rgba(185,28,28,0.65)'); // curtain band
              fx(bw * 0.25, 18, bw * 0.5, 12, 'rgba(146,64,14,0.55)'); // stage
              ctx.fillStyle = 'rgba(220,38,38,0.45)';
              for (let r = 0; r < 2; r++)
                for (let c = 0; c < 8; c++) {
                  traceRoundRect(ctx, bx + 12 + c * ((bw - 24) / 8), by + bh - 26 + r * 11, 12, 7, 3);
                  ctx.fill();
                }
              break;
            }
            case 'recess_yard': {
              // Swing frame + sandbox + balls (outdoor furniture)
              ctx.strokeStyle = 'rgba(71,85,105,0.8)';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.moveTo(bx + 14, by + 12);
              ctx.lineTo(bx + bw - 14, by + 12);
              ctx.moveTo(bx + 22, by + 12);
              ctx.lineTo(bx + 22, by + 24);
              ctx.moveTo(bx + 34, by + 12);
              ctx.lineTo(bx + 34, by + 24);
              ctx.stroke();
              fx(Math.max(8, bw * 0.55), 10, 22, 12, 'rgba(253,224,71,0.5)'); // sandbox
              dot(bw * 0.3, bh - 14, 5, '#EF4444');
              dot(bw * 0.72, bh - 12, 4, '#2563EB');
              break;
            }
            default:
              break;
          }
        }

        // Doorway trigger mat with chevrons
        const dx = room.doorTrigger.x * ts;
        const dy = room.doorTrigger.y * ts;
        const dw = room.doorTrigger.w * ts;
        const dh = room.doorTrigger.h * ts;

        if (locked) {
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(dx + 2, dy + 2, dw - 4, dh - 4);
          // Drawn padlock on the mat
          ctx.fillStyle = '#334155';
          traceRoundRect(ctx, dx + dw / 2 - 5, dy + dh / 2 - 2, 10, 9, 2);
          ctx.fill();
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(dx + dw / 2, dy + dh / 2 - 2, 4, Math.PI, 0);
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(dx + dw / 2, dy + dh / 2 + 2.5, 1.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = isTarget
            ? `rgba(34, 197, 94, ${0.4 + 0.45 * pulse})`
            : 'rgba(59, 130, 246, 0.24)';
          ctx.fillRect(dx + 2, dy + 2, dw - 4, dh - 4);
          ctx.strokeStyle = isTarget ? 'rgba(21,128,61,0.85)' : 'rgba(37,99,235,0.55)';
          ctx.lineWidth = 1.8;
          const chevN = Math.max(1, Math.floor(dw / 22));
          for (let i = 0; i < chevN; i++) {
            const cxp = dx + 8 + i * ((dw - 16) / Math.max(1, chevN - 1 || 1));
            ctx.beginPath();
            ctx.moveTo(cxp - 3, dy + dh / 2 - 4);
            ctx.lineTo(cxp + 2, dy + dh / 2);
            ctx.lineTo(cxp - 3, dy + dh / 2 + 4);
            ctx.stroke();
          }
          if (isTarget) {
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 2;
            ctx.strokeRect(dx + 2, dy + 2, dw - 4, dh - 4);
          }
        }

        // Room label pill (legible backdrop) or locked pill with drawn lock
        ctx.font = 'bold 10px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = locked
          ? translate(lp.language, 'ui.grade7Short')
          : translate(lp.language, `rooms.${room.id}.short`);
        const labelW = Math.min(bw - 6, ctx.measureText(label).width + (locked ? 26 : 14));
        const labelH = 15;
        const labelX = bx + bw / 2 - labelW / 2;
        const labelY = by + bh / 2 - labelH / 2;
        ctx.save();
        ctx.globalAlpha = locked ? 0.75 : 0.88;
        ctx.fillStyle = '#FFFFFF';
        traceRoundRect(ctx, labelX, labelY, labelW, labelH, 7.5);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = locked ? '#94A3B8' : 'rgba(100,116,139,0.5)';
        ctx.lineWidth = 1;
        traceRoundRect(ctx, labelX, labelY, labelW, labelH, 7.5);
        ctx.stroke();
        if (locked) {
          ctx.fillStyle = '#475569';
          traceRoundRect(ctx, labelX + 6, labelY + 5, 8, 7, 1.5);
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(labelX + 10, labelY + 5, 3, Math.PI, 0);
          ctx.stroke();
        }
        ctx.fillStyle = locked ? '#475569' : '#0F172A';
        ctx.fillText(label, bx + bw / 2 + (locked ? 7 : 0), by + bh / 2 + 0.5, labelW - 10);
      }

      // 3. Shady Student Spot (if spawned) — drawn hooded figure with shades + gold chain
      if (lp.shadySpawnSpotId) {
        const spot = CAMPUS_MAP.shadySpots.find((s) => s.id === lp.shadySpawnSpotId);
        if (spot) {
          const sp = tileToWorldCenter(spot.tx, spot.ty, ts);
          const bob = Math.sin(performance.now() / 300) * 1.2;
          // Pulsing dashed ring
          ctx.strokeStyle = `rgba(250,204,21,${0.55 + 0.35 * pulse})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 15 + 2 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          // Shadow + body (hoodie torso seen from above)
          ctx.fillStyle = 'rgba(15,23,42,0.28)';
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y + 3, 11, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y + bob, 9.5, 10.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Hood + head
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y - 1 + bob, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F3C69F';
          ctx.beginPath();
          ctx.arc(sp.x, sp.y - 0.5 + bob, 5.2, 0, Math.PI * 2);
          ctx.fill();
          // Sunglasses (facing down-screen toward player approach)
          ctx.fillStyle = '#0F172A';
          traceRoundRect(ctx, sp.x - 4.6, sp.y + 0.6 + bob, 4, 2.8, 1);
          ctx.fill();
          traceRoundRect(ctx, sp.x + 0.6, sp.y + 0.6 + bob, 4, 2.8, 1);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(sp.x - 3.8, sp.y + 1.2 + bob, 1.4, 1);
          ctx.fillRect(sp.x + 1.4, sp.y + 1.2 + bob, 1.4, 1);
          // Gold chain glint
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y + 4.5 + bob, 4.5, 0.3, Math.PI - 0.3);
          ctx.stroke();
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
        const destCol = sprintingRef.current ? '#0EA5E9' : '#2563EB';
        // Pulsing halo ring
        ctx.strokeStyle = destCol;
        ctx.globalAlpha = 0.45 + 0.3 * pulse;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dest.x, dest.y, 8 + 2.5 * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = destCol;
        ctx.beginPath();
        ctx.arc(dest.x, dest.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(dest.x - 1.2, dest.y - 1.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(dest.x, dest.y, 4.5, 0, Math.PI * 2);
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

      // 5. Patrol Agents & Vision Cones — drawn top-down teacher/monitor figures
      patrolsRef.current.forEach((agent, agentIdx) => {
        if (!agent.active) return;
        const coneLen = agent.def.visionRangePx * lp.stealthMult;
        const halfRad = (agent.def.visionHalfAngleDeg * Math.PI) / 180;
        const isMonitor = agent.def.role === 'yard_monitor';

        // Vision cone with soft edge (two layered passes)
        ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
        ctx.beginPath();
        ctx.moveTo(agent.x, agent.y);
        ctx.arc(agent.x, agent.y, coneLen * 1.06, agent.headingRad - halfRad, agent.headingRad + halfRad);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
        ctx.beginPath();
        ctx.moveTo(agent.x, agent.y);
        ctx.arc(agent.x, agent.y, coneLen, agent.headingRad - halfRad, agent.headingRad + halfRad);
        ctx.closePath();
        ctx.fill();
        // Cone edge rays
        ctx.strokeStyle = 'rgba(220,38,38,0.35)';
        ctx.lineWidth = 1.2;
        for (const aOff of [-halfRad, 0, halfRad]) {
          ctx.beginPath();
          ctx.moveTo(agent.x, agent.y);
          ctx.lineTo(
            agent.x + Math.cos(agent.headingRad + aOff) * coneLen,
            agent.y + Math.sin(agent.headingRad + aOff) * coneLen,
          );
          ctx.stroke();
        }

        if (lp.radarActive) {
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(agent.x, agent.y, 18 + 4 * pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Role ring under the figure
        ctx.fillStyle = isMonitor ? 'rgba(245,158,11,0.35)' : 'rgba(220,38,38,0.3)';
        ctx.beginPath();
        ctx.ellipse(agent.x, agent.y + 2, 12, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        drawTopDownCharacter(ctx, {
          x: agent.x,
          y: agent.y,
          headingRad: agent.headingRad,
          radius: 10,
          walkPhase: performance.now() / 110 + agentIdx * 1.7,
          isMoving: true,
          character: isMonitor ? PATROL_MONITOR_PROFILE : PATROL_TEACHER_PROFILE,
        });

        if (isMonitor) {
          // Hi-vis vest band across the torso (rotated to heading)
          ctx.save();
          ctx.translate(agent.x, agent.y);
          ctx.rotate(agent.headingRad);
          ctx.fillStyle = '#F97316';
          ctx.fillRect(-2, -8, 5, 16);
          ctx.fillStyle = '#FDE047';
          ctx.fillRect(-2, -8, 5, 3);
          ctx.fillRect(-2, 5, 5, 3);
          ctx.restore();
        }
      });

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
          <GameArtIcon id="bolt_icon" className="game-art-inline" /> {translate(language, `items.${activeSprintId}.name`)}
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
              <h3>{translate(language, 'ui.miniMapTitle')}</h3>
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
                ? ` · ${translate(language, 'ui.shadyDetectedHint')}`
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
                      {shadyHere && radarActive ? ' · ●' : ''}
                    </span>
                    <span>
                      {locked ? (
                        <GameArtIcon id="lock_icon" className="game-art-inline" />
                      ) : isTarget ? (
                        <GameArtIcon id="target_icon" className="game-art-inline" />
                      ) : (
                        '➜'
                      )}
                    </span>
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
