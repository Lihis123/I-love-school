import { describe, expect, it } from 'vitest';
import {
  buildWalkableGrid,
  CAMPUS_MAP,
  createInitialPatrolAgents,
  findTriggeredRoom,
  getRoomDefinition,
  getRoomEntranceWorldPoint,
  isPlayerSpottedByPatrol,
  isPointInVisionCone,
  resolveCircleGridCollision,
  resolveTapTargetPath,
  stepPatrolAgents,
  tileToWorldCenter,
} from '../engine/campusPhysics';

describe('campusPhysics & pathfinding engine', () => {
  it('connects spawnTile to every unlocked room in Grade 1 and unlocks Upper Wing in Grade 7', () => {
    const gridGr1 = buildWalkableGrid(CAMPUS_MAP, 1);
    const gridGr7 = buildWalkableGrid(CAMPUS_MAP, 7);
    const spawn = tileToWorldCenter(CAMPUS_MAP.spawnTile.tx, CAMPUS_MAP.spawnTile.ty);

    for (const room of CAMPUS_MAP.rooms) {
      const target = getRoomEntranceWorldPoint(room.id, CAMPUS_MAP);
      const resGr1 = resolveTapTargetPath(
        spawn.x,
        spawn.y,
        target.x,
        target.y,
        1,
        gridGr1,
        CAMPUS_MAP
      );
      if (room.ylakouluOnly) {
        expect(resGr1.lockedRoomId).toBe(room.id);
        expect(resGr1.waypoints).toHaveLength(0);

        const resGr7 = resolveTapTargetPath(
          spawn.x,
          spawn.y,
          target.x,
          target.y,
          7,
          gridGr7,
          CAMPUS_MAP
        );
        expect(resGr7.lockedRoomId).toBeUndefined();
        expect(resGr7.waypoints.length).toBeGreaterThan(0);
      } else {
        expect(resGr1.lockedRoomId).toBeUndefined();
        expect(resGr1.waypoints.length).toBeGreaterThan(0);
      }
    }
  });

  it('snaps taps inside room interiors directly to that room doorway trigger', () => {
    const grid = buildWalkableGrid(CAMPUS_MAP, 5);
    const spawn = tileToWorldCenter(CAMPUS_MAP.spawnTile.tx, CAMPUS_MAP.spawnTile.ty);
    const cafeteria = getRoomDefinition('cafeteria')!;
    const interior = tileToWorldCenter(cafeteria.bounds.x + 1, cafeteria.bounds.y + 1);

    const res = resolveTapTargetPath(spawn.x, spawn.y, interior.x, interior.y, 5, grid, CAMPUS_MAP);
    expect(res.targetRoomId).toBe('cafeteria');
    const last = res.waypoints[res.waypoints.length - 1];
    const expectedDoor = getRoomEntranceWorldPoint('cafeteria', CAMPUS_MAP);
    expect(last.x).toBe(expectedDoor.x);
    expect(last.y).toBe(expectedDoor.y);
  });

  it('prevents walking through solid walls and enforces doorway exit cooldown', () => {
    const grid = buildWalkableGrid(CAMPUS_MAP, 4);
    const prev = tileToWorldCenter(1, 4);
    const blocked = resolveCircleGridCollision(
      prev.x - 40,
      prev.y,
      prev.x,
      prev.y,
      9,
      grid,
      CAMPUS_MAP
    );
    expect(blocked.x).toBeGreaterThan(CAMPUS_MAP.tileSize);

    const doorPt = getRoomEntranceWorldPoint('kiosk_shop', CAMPUS_MAP);
    expect(findTriggeredRoom(doorPt.x, doorPt.y, 4, 'kiosk_shop', 500, CAMPUS_MAP).room).toBeNull();
    expect(findTriggeredRoom(doorPt.x, doorPt.y, 4, 'kiosk_shop', 0, CAMPUS_MAP).room?.id).toBe(
      'kiosk_shop'
    );
  });

  it('occludes patrol vision cones through solid classroom walls and respects stealth multiplier', () => {
    const grid = buildWalkableGrid(CAMPUS_MAP, 5);
    const agents = createInitialPatrolAgents('PASSING_1', CAMPUS_MAP);
    const northHallAgent = agents.find((a) => a.def.id === 'patrol_north_hall')!;

    // Place player right in front of northHallAgent in the same corridor
    const inFrontX = northHallAgent.x + Math.cos(northHallAgent.headingRad) * 50;
    const inFrontY = northHallAgent.y + Math.sin(northHallAgent.headingRad) * 50;
    expect(isPointInVisionCone(inFrontX, inFrontY, northHallAgent, 1.0, grid, CAMPUS_MAP)).toBe(true);

    // Place player behind solid north wall inside art_science_room (row 1)
    const behindWall = tileToWorldCenter(7, 1);
    expect(isPointInVisionCone(behindWall.x, behindWall.y, northHallAgent, 1.0, grid, CAMPUS_MAP)).toBe(
      false
    );

    // Stealth multiplier shrinks vision range
    const edgeX = northHallAgent.x + Math.cos(northHallAgent.headingRad) * 100;
    const edgeY = northHallAgent.y + Math.sin(northHallAgent.headingRad) * 100;
    expect(isPointInVisionCone(edgeX, edgeY, northHallAgent, 1.0, grid, CAMPUS_MAP)).toBe(true);
    expect(isPointInVisionCone(edgeX, edgeY, northHallAgent, 0.7, grid, CAMPUS_MAP)).toBe(false);

    // Step patrols cleanly
    const beforeX = northHallAgent.x;
    stepPatrolAgents(agents, 0.5, 'PASSING_1', CAMPUS_MAP);
    expect(northHallAgent.x).not.toBe(beforeX);

    // Yard monitor is inactive during PASSING_1 and active during RECESS
    const yard = agents.find((a) => a.def.id === 'patrol_yard')!;
    expect(yard.active).toBe(false);
    stepPatrolAgents(agents, 0.5, 'RECESS', CAMPUS_MAP);
    expect(yard.active).toBe(true);
    expect(isPlayerSpottedByPatrol(yard.x + 15, yard.y, agents, 1.0, grid, CAMPUS_MAP)).toBeTruthy();
  });
});
