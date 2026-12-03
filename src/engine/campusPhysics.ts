import campusMapData from '../data/campusMap.json';
import type {
  CampusMapData,
  GradeLevel,
  PatrolRouteDef,
  RoomId,
  RoomZoneDef,
  SchoolPeriod,
  TileRect,
} from './types';

export const CAMPUS_MAP = campusMapData as CampusMapData;

export const PLAYER_RADIUS_PX = 9;
export const BASE_WALK_SPEED_PX = 135;
export const BASE_SPRINT_SPEED_PX = 225;
export const STAMINA_DRAIN_PER_SEC = 28;
export const STAMINA_WALK_REGEN_PER_SEC = 14;
export const STAMINA_IDLE_REGEN_PER_SEC = 24;
export const DOOR_EXIT_COOLDOWN_MS = 850;

export interface PatrolAgentState {
  def: PatrolRouteDef;
  x: number;
  y: number;
  waypointIndex: number;
  headingRad: number;
  active: boolean;
}

export function tileToWorldCenter(tx: number, ty: number, tileSize = CAMPUS_MAP.tileSize): { x: number; y: number } {
  return {
    x: (tx + 0.5) * tileSize,
    y: (ty + 0.5) * tileSize,
  };
}

export function worldToTile(x: number, y: number, tileSize = CAMPUS_MAP.tileSize): { tx: number; ty: number } {
  return {
    tx: Math.floor(x / tileSize),
    ty: Math.floor(y / tileSize),
  };
}

export function pointInTileRect(tx: number, ty: number, rect: TileRect): boolean {
  return tx >= rect.x && tx < rect.x + rect.w && ty >= rect.y && ty < rect.y + rect.h;
}

export function isOutdoorTile(tx: number, ty: number, map: CampusMapData = CAMPUS_MAP): boolean {
  if (ty < 0 || ty >= map.rows || tx < 0 || tx >= map.cols) return false;
  return map.layout[ty]?.[tx] === ',';
}

export function isRoomLocked(room: RoomZoneDef, grade: GradeLevel): boolean {
  return Boolean(room.ylakouluOnly && grade < 7);
}

export function buildWalkableGrid(map: CampusMapData, grade: GradeLevel): Uint8Array {
  const grid = new Uint8Array(map.cols * map.rows);
  for (let y = 0; y < map.rows; y++) {
    const row = map.layout[y] ?? '';
    for (let x = 0; x < map.cols; x++) {
      const ch = row[x] ?? '#';
      grid[y * map.cols + x] = ch === '#' ? 1 : 0;
    }
  }
  for (const room of map.rooms) {
    if (isRoomLocked(room, grade)) {
      for (let ry = room.doorTrigger.y; ry < room.doorTrigger.y + room.doorTrigger.h; ry++) {
        for (let rx = room.doorTrigger.x; rx < room.doorTrigger.x + room.doorTrigger.w; rx++) {
          if (rx >= 0 && rx < map.cols && ry >= 0 && ry < map.rows) {
            grid[ry * map.cols + rx] = 1;
          }
        }
      }
    }
  }
  return grid;
}

export function isWalkableTile(
  tx: number,
  ty: number,
  grid: Uint8Array,
  cols: number,
  rows: number
): boolean {
  if (tx < 0 || tx >= cols || ty < 0 || ty >= rows) return false;
  return grid[ty * cols + tx] === 0;
}

export function resolveCircleGridCollision(
  nextX: number,
  nextY: number,
  prevX: number,
  prevY: number,
  radius: number,
  grid: Uint8Array,
  map: CampusMapData = CAMPUS_MAP
): { x: number; y: number } {
  const { cols, rows, tileSize } = map;
  const maxX = cols * tileSize - radius - 1;
  const maxY = rows * tileSize - radius - 1;

  const collidesAt = (cx: number, cy: number): boolean => {
    const minTx = Math.floor((cx - radius) / tileSize);
    const maxTx = Math.floor((cx + radius) / tileSize);
    const minTy = Math.floor((cy - radius) / tileSize);
    const maxTy = Math.floor((cy + radius) / tileSize);

    for (let ty = minTy; ty <= maxTy; ty++) {
      for (let tx = minTx; tx <= maxTx; tx++) {
        if (!isWalkableTile(tx, ty, grid, cols, rows)) {
          const rx = tx * tileSize;
          const ry = ty * tileSize;
          const closestX = Math.max(rx, Math.min(cx, rx + tileSize));
          const closestY = Math.max(ry, Math.min(cy, ry + tileSize));
          const dx = cx - closestX;
          const dy = cy - closestY;
          if (dx * dx + dy * dy < radius * radius) {
            return true;
          }
        }
      }
    }
    return false;
  };

  let resolvedX = Math.max(radius + 1, Math.min(maxX, nextX));
  let resolvedY = Math.max(radius + 1, Math.min(maxY, prevY));

  if (collidesAt(resolvedX, resolvedY)) {
    resolvedX = prevX;
  }

  const candidateY = Math.max(radius + 1, Math.min(maxY, nextY));
  if (!collidesAt(resolvedX, candidateY)) {
    resolvedY = candidateY;
  } else {
    resolvedY = prevY;
  }

  return { x: resolvedX, y: resolvedY };
}

export function findTilePath(
  start: { tx: number; ty: number },
  goal: { tx: number; ty: number },
  grid: Uint8Array,
  cols: number,
  rows: number,
  tilePenalty?: Float32Array
): Array<{ tx: number; ty: number }> {
  if (!isWalkableTile(goal.tx, goal.ty, grid, cols, rows)) {
    return [];
  }
  if (start.tx === goal.tx && start.ty === goal.ty) {
    return [];
  }

  const total = cols * rows;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const openSet: number[] = [];

  const idx = (x: number, y: number) => y * cols + x;
  const startIdx = idx(start.tx, start.ty);
  const goalIdx = idx(goal.tx, goal.ty);

  const heuristic = (x: number, y: number) =>
    Math.hypot(x - goal.tx, y - goal.ty);

  gScore[startIdx] = 0;
  fScore[startIdx] = heuristic(start.tx, start.ty);
  openSet.push(startIdx);

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ] as const;

  while (openSet.length > 0) {
    let bestPos = 0;
    for (let i = 1; i < openSet.length; i++) {
      if (fScore[openSet[i]] < fScore[openSet[bestPos]]) {
        bestPos = i;
      }
    }
    const current = openSet.splice(bestPos, 1)[0];
    if (current === goalIdx) {
      const path: Array<{ tx: number; ty: number }> = [];
      let cur = current;
      while (cur !== -1 && cur !== startIdx) {
        path.push({ tx: cur % cols, ty: Math.floor(cur / cols) });
        cur = cameFrom[cur];
      }
      path.reverse();
      return path;
    }

    closed[current] = 1;
    const cx = current % cols;
    const cy = Math.floor(current / cols);

    for (const [dx, dy, cost] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!isWalkableTile(nx, ny, grid, cols, rows)) continue;
      if (dx !== 0 && dy !== 0) {
        // Prevent diagonal corner cutting
        if (
          !isWalkableTile(cx + dx, cy, grid, cols, rows) ||
          !isWalkableTile(cx, cy + dy, grid, cols, rows)
        ) {
          continue;
        }
      }
      const nIdx = idx(nx, ny);
      if (closed[nIdx]) continue;
      const penalty = tilePenalty ? tilePenalty[nIdx] : 0;
      const tentativeG = gScore[current] + cost + penalty;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        fScore[nIdx] = tentativeG + heuristic(nx, ny);
        if (!openSet.includes(nIdx)) {
          openSet.push(nIdx);
        }
      }
    }
  }

  return [];
}

export function findNearestWalkableTile(
  tx: number,
  ty: number,
  grid: Uint8Array,
  cols: number,
  rows: number,
  maxRadius = 3
): { tx: number; ty: number } | null {
  if (isWalkableTile(tx, ty, grid, cols, rows)) return { tx, ty };
  for (let r = 1; r <= maxRadius; r++) {
    let best: { tx: number; ty: number; d: number } | null = null;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const nx = tx + dx;
        const ny = ty + dy;
        if (isWalkableTile(nx, ny, grid, cols, rows)) {
          const d = dx * dx + dy * dy;
          if (!best || d < best.d) {
            best = { tx: nx, ty: ny, d };
          }
        }
      }
    }
    if (best) return { tx: best.tx, ty: best.ty };
  }
  return null;
}

function buildDoorAvoidancePenalty(
  map: CampusMapData,
  allowedRoomId?: RoomId
): Float32Array {
  const penalty = new Float32Array(map.cols * map.rows);
  for (const room of map.rooms) {
    if (room.id === allowedRoomId) continue;
    for (let ry = room.doorTrigger.y; ry < room.doorTrigger.y + room.doorTrigger.h; ry++) {
      for (let rx = room.doorTrigger.x; rx < room.doorTrigger.x + room.doorTrigger.w; rx++) {
        if (rx >= 0 && rx < map.cols && ry >= 0 && ry < map.rows) {
          penalty[ry * map.cols + rx] = 40;
        }
      }
    }
  }
  return penalty;
}

function clampPointInWalkableTile(
  wx: number,
  wy: number,
  tx: number,
  ty: number,
  grid: Uint8Array,
  map: CampusMapData
): { x: number; y: number } {
  const ts = map.tileSize;
  const pad = PLAYER_RADIUS_PX + 2;
  const left = tx * ts + (isWalkableTile(tx - 1, ty, grid, map.cols, map.rows) ? 0 : pad);
  const right = (tx + 1) * ts - (isWalkableTile(tx + 1, ty, grid, map.cols, map.rows) ? 0 : pad);
  const top = ty * ts + (isWalkableTile(tx, ty - 1, grid, map.cols, map.rows) ? 0 : pad);
  const bottom = (ty + 1) * ts - (isWalkableTile(tx, ty + 1, grid, map.cols, map.rows) ? 0 : pad);

  return {
    x: left <= right ? Math.max(left, Math.min(right, wx)) : (tx + 0.5) * ts,
    y: top <= bottom ? Math.max(top, Math.min(bottom, wy)) : (ty + 0.5) * ts,
  };
}

export function resolveTapTargetPath(
  playerX: number,
  playerY: number,
  tapWorldX: number,
  tapWorldY: number,
  grade: GradeLevel,
  grid: Uint8Array,
  map: CampusMapData = CAMPUS_MAP
): {
  waypoints: Array<{ x: number; y: number }>;
  lockedRoomId?: RoomId;
  targetRoomId?: RoomId;
} {
  const startTileRaw = worldToTile(playerX, playerY, map.tileSize);
  const startTile =
    findNearestWalkableTile(startTileRaw.tx, startTileRaw.ty, grid, map.cols, map.rows) ??
    map.spawnTile;

  const tapTile = worldToTile(tapWorldX, tapWorldY, map.tileSize);

  // Check if player tapped inside any room's interior or door -> snap to its doorway
  const tappedRoom = map.rooms.find(
    (r) =>
      pointInTileRect(tapTile.tx, tapTile.ty, r.bounds) ||
      pointInTileRect(tapTile.tx, tapTile.ty, r.doorTrigger)
  );

  if (tappedRoom) {
    if (isRoomLocked(tappedRoom, grade)) {
      return { waypoints: [], lockedRoomId: tappedRoom.id };
    }
    const doorGoal = {
      tx: tappedRoom.doorTrigger.x + Math.floor(tappedRoom.doorTrigger.w / 2),
      ty: tappedRoom.doorTrigger.y + Math.floor(tappedRoom.doorTrigger.h / 2),
    };
    const penalty = buildDoorAvoidancePenalty(map, tappedRoom.id);
    const path = findTilePath(startTile, doorGoal, grid, map.cols, map.rows, penalty);
    const waypoints = path.map((t) => tileToWorldCenter(t.tx, t.ty, map.tileSize));
    if (waypoints.length === 0) {
      const doorCenter = getRoomEntranceWorldPoint(tappedRoom.id, map);
      if (Math.hypot(doorCenter.x - playerX, doorCenter.y - playerY) > 2) {
        waypoints.push(doorCenter);
      }
    }
    return {
      waypoints,
      targetRoomId: tappedRoom.id,
    };
  }

  const goalTile = findNearestWalkableTile(tapTile.tx, tapTile.ty, grid, map.cols, map.rows);
  if (!goalTile) return { waypoints: [] };

  if (startTile.tx === goalTile.tx && startTile.ty === goalTile.ty) {
    const exact = clampPointInWalkableTile(tapWorldX, tapWorldY, goalTile.tx, goalTile.ty, grid, map);
    if (Math.hypot(exact.x - playerX, exact.y - playerY) > 4) {
      return { waypoints: [exact] };
    }
    return { waypoints: [] };
  }

  const penalty = buildDoorAvoidancePenalty(map);
  const path = findTilePath(startTile, goalTile, grid, map.cols, map.rows, penalty);
  const waypoints = path.map((t) => tileToWorldCenter(t.tx, t.ty, map.tileSize));

  if (waypoints.length > 0 && goalTile.tx === tapTile.tx && goalTile.ty === tapTile.ty) {
    const exactEnd = clampPointInWalkableTile(tapWorldX, tapWorldY, goalTile.tx, goalTile.ty, grid, map);
    waypoints[waypoints.length - 1] = exactEnd;
  }

  return { waypoints };
}

export function findTriggeredRoom(
  x: number,
  y: number,
  grade: GradeLevel,
  ignoreRoomId: RoomId | null,
  cooldownMs: number,
  map: CampusMapData = CAMPUS_MAP
): { room: RoomZoneDef | null; lockedRoomId: RoomId | null } {
  const { tx, ty } = worldToTile(x, y, map.tileSize);
  for (const room of map.rooms) {
    if (pointInTileRect(tx, ty, room.doorTrigger)) {
      if (isRoomLocked(room, grade)) {
        return { room: null, lockedRoomId: room.id };
      }
      if (room.id === ignoreRoomId && cooldownMs > 0) {
        return { room: null, lockedRoomId: null };
      }
      return { room, lockedRoomId: null };
    }
  }
  return { room: null, lockedRoomId: null };
}

export function getRoomDefinition(roomId: RoomId, map: CampusMapData = CAMPUS_MAP): RoomZoneDef | undefined {
  return map.rooms.find((r) => r.id === roomId);
}

export function createInitialPatrolAgents(
  period: SchoolPeriod,
  map: CampusMapData = CAMPUS_MAP
): PatrolAgentState[] {
  return map.patrols.map((def) => {
    const start = tileToWorldCenter(def.waypoints[0].tx, def.waypoints[0].ty, map.tileSize);
    const next = def.waypoints[1]
      ? tileToWorldCenter(def.waypoints[1].tx, def.waypoints[1].ty, map.tileSize)
      : start;
    const active = !def.activePeriods || def.activePeriods.includes(period);
    return {
      def,
      x: start.x,
      y: start.y,
      waypointIndex: def.waypoints.length > 1 ? 1 : 0,
      headingRad: Math.atan2(next.y - start.y, next.x - start.x),
      active,
    };
  });
}

export function stepPatrolAgents(
  agents: PatrolAgentState[],
  dtSec: number,
  period: SchoolPeriod,
  map: CampusMapData = CAMPUS_MAP
): void {
  for (const agent of agents) {
    agent.active = !agent.def.activePeriods || agent.def.activePeriods.includes(period);
    if (!agent.active || agent.def.waypoints.length < 2) continue;

    const target = tileToWorldCenter(
      agent.def.waypoints[agent.waypointIndex].tx,
      agent.def.waypoints[agent.waypointIndex].ty,
      map.tileSize
    );
    const dx = target.x - agent.x;
    const dy = target.y - agent.y;
    const dist = Math.hypot(dx, dy);
    const stepDist = agent.def.speedPxPerSec * dtSec;

    if (dist <= stepDist || dist < 0.5) {
      agent.x = target.x;
      agent.y = target.y;
      agent.waypointIndex = (agent.waypointIndex + 1) % agent.def.waypoints.length;
      const nextPt = tileToWorldCenter(
        agent.def.waypoints[agent.waypointIndex].tx,
        agent.def.waypoints[agent.waypointIndex].ty,
        map.tileSize
      );
      agent.headingRad = Math.atan2(nextPt.y - agent.y, nextPt.x - agent.x);
    } else {
      agent.headingRad = Math.atan2(dy, dx);
      agent.x += (dx / dist) * stepDist;
      agent.y += (dy / dist) * stepDist;
    }
  }
}

export function hasLineOfSight(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  grid: Uint8Array,
  map: CampusMapData = CAMPUS_MAP
): boolean {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / (map.tileSize * 0.4)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = x0 + (x1 - x0) * t;
    const sy = y0 + (y1 - y0) * t;
    const { tx, ty } = worldToTile(sx, sy, map.tileSize);
    if (!isWalkableTile(tx, ty, grid, map.cols, map.rows)) {
      return false;
    }
  }
  return true;
}

export function isPointInVisionCone(
  px: number,
  py: number,
  agent: PatrolAgentState,
  stealthMultiplier: number,
  grid: Uint8Array,
  map: CampusMapData = CAMPUS_MAP
): boolean {
  if (!agent.active) return false;
  const dx = px - agent.x;
  const dy = py - agent.y;
  const dist = Math.hypot(dx, dy);
  const effectiveRange = agent.def.visionRangePx * stealthMultiplier;
  if (dist > effectiveRange) return false;
  if (dist < 10) return true;

  const angleToTarget = Math.atan2(dy, dx);
  let diff = angleToTarget - agent.headingRad;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;

  const halfConeRad = (agent.def.visionHalfAngleDeg * Math.PI) / 180;
  if (Math.abs(diff) > halfConeRad) return false;

  return hasLineOfSight(agent.x, agent.y, px, py, grid, map);
}

export function isPlayerSpottedByPatrol(
  px: number,
  py: number,
  agents: PatrolAgentState[],
  stealthMultiplier: number,
  grid: Uint8Array,
  map: CampusMapData = CAMPUS_MAP
): PatrolAgentState | null {
  for (const agent of agents) {
    if (isPointInVisionCone(px, py, agent, stealthMultiplier, grid, map)) {
      return agent;
    }
  }
  return null;
}

export function getRoomEntranceWorldPoint(
  roomId: RoomId,
  map: CampusMapData = CAMPUS_MAP
): { x: number; y: number } {
  const room = map.rooms.find((r) => r.id === roomId);
  if (!room) {
    return tileToWorldCenter(map.spawnTile.tx, map.spawnTile.ty, map.tileSize);
  }
  const tx = room.doorTrigger.x + (room.doorTrigger.w - 1) * 0.5;
  const ty = room.doorTrigger.y + (room.doorTrigger.h - 1) * 0.5;
  return {
    x: (tx + 0.5) * map.tileSize,
    y: (ty + 0.5) * map.tileSize,
  };
}
