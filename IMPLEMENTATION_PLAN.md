# Technical Implementation Plan: "I Love School" v2.0 (Lively Campus & Room Gameplay)

> **Source Specification:** [`URS.md`](./URS.md) (v2.0)  
> **Codebase Baseline:** `v1.3.2` (`RunState` v2, React 18 + TypeScript strict + Vite 5 + `vite-plugin-pwa` + Vitest)  
> **Target Platforms:** iOS Safari, Android Chrome (portrait `375×667`–`430×932` inside `480px` `AppShell`), and Desktop browsers (100% offline PWA)  
> **Visual Strategy:** Conservative, ultra-lightweight 2D Canvas placeholder geometry + existing `src/data/assets.json` emoji badges (zero generated raster sprite sheets)

---

## 1. Architectural Decisions & System Boundaries

This plan upgrades **I Love School** from a linear `GradeStep[]` stepper into a spatial **top-down campus + automatic room-view simulation** while preserving **100% of the existing exam minigames, grading math, 26 shop items, John Pork ambush, and 20-ending *Urakirja* system**.

### Key Locked Engineering Decisions

1. **Pure Engine vs. Imperative Canvas Loop Separation**
   - **Rule:** Never store high-frequency `60fps` animation coordinates (`x, y, vel, patrolPos`) in React `useState` every frame.
   - `CampusMapView.tsx` runs an imperative `requestAnimationFrame` loop using refs for real-time player position, A* waypoint interpolation, stamina, and patrolling NPC positions, calling pure functions from `src/engine/campusPhysics.ts`.
   - React / `gameReducer` (`RunState` v3) is updated only on **discrete gameplay events**:
     - Crossing a room doorway (`ENTER_ROOM` — also snapshots `playerPos`, `stamina`, `periodRemainingMs`).
     - Exiting a room (`EXIT_ROOM`).
     - Period bell expiry (`EXPIRE_PERIOD_BELL`).
     - Periodic checkpoint sync (every `2s` and on `pagehide` / `visibilitychange` so closing the app mid-walk saves cleanly).
     - Patrol infractions (`REPORT_HALLWAY_RUN`, `REPORT_RECESS_LOITER`).
     - Vendor / Hotspot interactions (`OPEN_SHADY_DEALER`, `TRIGGER_ROOM_HOTSPOT`).

2. **Cross-Platform 2D HTML5 Canvas (iOS Safari + Android Chrome)**
   - Use a single `<canvas>` inside `CampusMapView` wrapped in a `flex: 1; min-height: 0; touch-action: none;` container so portrait screens never scroll or rubber-band during map taps.
   - Size via `ResizeObserver` and cap `dpr = Math.min(window.devicePixelRatio || 1, 2)` to guarantee silky `60fps` on older iPhones and mid-range Android devices without excessive fill-rate.
   - **Conservative Placeholder Drawing Palette:** Draw clean rounded-rect room floors, `3px` wall strokes, labeled doorway mats, pulsing target beacon circles, simple `circle + directional dot` student/teacher tokens, translucent wedge vision cones (`rgba(239, 68, 68, 0.16)`), and crisp system-font / emoji labels directly on Canvas. Zero image loading, zero sprite-sheet atlases, zero token bloat.

3. **Tap-to-Walk & Double-Tap-to-Sprint Gesture Handling**
   - Unified **Pointer Events** (`onPointerDown`, `onPointerMove`, `onPointerUp`) with `touch-action: none` to eliminate the iOS `300ms` click delay and prevent pinch-zoom.
   - **Gesture Detection (`DOUBLE_TAP_MS = 320`, `DOUBLE_TAP_RADIUS_PX = 42`):**
     - **Single Tap:** Converts screen `(clientX, clientY)` → world `(wx, wy)` → tile `(tx, ty)`, runs fast 4/8-directional **Grid A\*** (`findTilePath`) with corner-cutting prevention, and sets `sprinting = false`.
     - **Double-Tap:** If a second tap occurs within `320ms` (either anywhere near the previous tap OR on a doorway/tile while already moving), recomputes path if needed and sets `sprinting = true` until arrival or stamina reaches `0`.
     - **Press-and-Hold Drag (> `160ms`):** Continuously updates the target tile under the finger so dragging smoothly steers the student.
   - **Keyboard Support:** `WASD` / Arrows cancel active A* path and steer directly; `Shift` toggles sprint; `M` toggles Mini-Map.

4. **Automatic Random Seating & Removal of Manual Seating**
   - Remove `SET_SEATING` action from `gameState.ts` and remove the seating selector UI from `GradeIntroView.tsx`.
   - Keep `src/data/seating.json` (`front`, `middle`, `back`) and `getSeatingDefinition()` in `economy.ts` because seating still drives exam mechanics (`timeMultiplier`, `catchMultiplier`, `hustleMultiplier`)!
   - When each class period starts (on time), `gameReducer` rolls `seating` randomly using `rngSeed` (`25% front`, `50% middle`, `25% back`).
   - When the player is **tardy**, `seating` is forced to `'front'`, `teacherRep -= 8`, `tardiesThisGrade += 1` (`behaviorDelta -= 1` if `tardiesThisGrade >= 2`), `PRE_MINIGAME` is skipped, and `tardyPenaltyActive = true` applies a `0.90` timer multiplier in `computeMiniGameModifiers`.

5. **5 Classes + Recess + Lunch Per Grade & Multi-Occurrence Subject Grading**
   - Keep the 9 distinct subjects in `src/data/subjects.json` (`3` per grade band: Gr 1–3, Gr 4–6, Gr 7–9).
   - Each grade generates a deterministic **5-Class Timetable** (`scheduledClasses: ScheduledClassSlot[]`, length `5`):
     - Slots 0, 1, 2 contain all 3 core band subjects (shuffled via `rngSeed`), ensuring 100% subject coverage every grade.
     - Slots 3, 4 draw 2 additional class sessions from the band's 3 subjects (preferring 2 distinct subjects so no subject repeats 3 times in one grade).
     - All 5 slots are then shuffled across `CLASS_1..CLASS_5` with per-slot optional `mutator` rolls (`~32%` chance).
   - Store `subjectScoreHistory: Partial<Record<SubjectId, number[]>>` in `CurrentGradeState`. When a subject finishes an exam, push its score to `subjectScoreHistory[subject]` and recompute `subjectScores[subject] = Math.round(mean(scores))` and `subjectGrades[subject] = scoreToGrade(avg)`. This keeps `DiplomaView`, `grading.ts`, and `endingMatcher.ts` 100% compatible without changing `GradeRecord` or `endings.json`.

6. **Storage Versioning & Safe Upgrade**
   - Bump `RunState.version` to `3` and `RUN_STORAGE_KEY` to `'ils_current_run_v3'` in `src/engine/storage.ts`.
   - Keep `META_STORAGE_KEY = 'ils_meta_v2'` unchanged so players never lose *Urakirja* career unlocks, language preference, or run count.
   - Reloading during `MINIGAME` still resumes safely at `PRE_MINIGAME` (or directly starts `MINIGAME` if tardy). Reloading during `CAMPUS_ROAM` resumes at the saved tile with exact `periodRemainingMs`.

---

## 2. Project Directory & File Changes Map

```text
src/
├── data/
│   ├── campusMap.json              # [NEW] 24×20 tile floorplan, 15 room zones, doors, exitSpawns, shady spots, patrols
│   ├── roomActions.json            # [NEW] Player-caused mischief, lunch, recess & service room actions
│   ├── shopItems.json              # [MOD] Add `vendor: 'kiosk' | 'shady' | 'both'` + optional `campusSpeedMultiplier` / `stealthConeMultiplier`
│   ├── assets.json                 # [MOD] Add emoji icons for new rooms (nurse, library, principal, shady_dealer, compass, stamina)
│   └── events.json                 # [MOD] Add optional `roomIds?: RoomId[]` mapping (falls back to `getEventEnvironment(assetId)`)
├── locales/
│   ├── fi.json                     # [MOD] Add `rooms.*`, `periods.*`, `roomActions.*`, `vendors.*`, tardy/hungry/locker UI strings
│   └── en.json                     # [MOD] Exact 1:1 key parity with fi.json
├── engine/
│   ├── types.ts                    # [MOD] Add RoomId, SchoolPeriod, ScheduledClassSlot, CampusState, VendorId, RunState v3
│   ├── environments.ts             # [MOD] Expand EnvironmentId -> include nurse_office, library_study, principals_office; add room metadata
│   ├── campusPhysics.ts            # [NEW] Pure grid collision, A* pathfinding, doorway trigger + exit cooldown, patrol movement & vision cones
│   ├── schedule.ts                 # [MOD] Generate 5-class + Recess + Lunch timetable, roll shady dealer spawns, spatial event draw
│   ├── economy.ts                  # [MOD] Dual-vendor stock (`getKioskRotation`, `getShadyRotation`), tardy/hungry modifiers in `computeMiniGameModifiers`
│   ├── gameState.ts                # [MOD] RunState v3 reducer: campus roam, room enter/exit, bell expiry, tardiness, dual vendors, locker swap, room hotspots
│   └── storage.ts                  # [MOD] Bump run storage to `ils_current_run_v3`, preserve `ils_meta_v2`
├── components/
│   ├── CampusMapView.tsx           # [NEW] 2D Canvas top-down school renderer, tap-to-walk, double-tap sprint, compass arrow, mini-map modal
│   ├── CampusMapView.module.css    # [NEW]
│   ├── PeriodClockBar.tsx          # [NEW] Compact sticky sub-bar: active period, countdown clock, stamina gauge, target room pill
│   ├── PeriodClockBar.module.css   # [NEW]
│   ├── RoomView.tsx                # [NEW] Auto-entered room interior view (Kiosk, Shady Student, Cafeteria, Recess, Locker, Nurse, Library, Principal, Classrooms)
│   ├── RoomView.module.css         # [NEW]
│   ├── EnvironmentStage.tsx        # [MOD] Add compact placeholder SVG headers for nurse_office, library_study, principals_office
│   ├── GradeIntroView.tsx          # [MOD] Remove manual seating picker; display 5-class timetable preview + Yearly Dare + quick Kiosk/Start buttons
│   ├── ShopView.tsx                # [MOD] Refactor to reusable `VendorShopPanel` supporting `kiosk_shop` & `shady_dealer`, Locker overflow, and "Back to Hallway"
│   ├── TopHud.tsx                  # [MOD] Replace linear step stepper with 5-Class + Recess + Lunch day timeline pills
│   └── App.tsx                     # [MOD] Wire `CAMPUS_ROAM`, `ROOM_VIEW`, `PeriodClockBar`, patrol/tardy Wilma toasts & reactions
└── __tests__/
    ├── campusPhysics.test.ts       # [NEW] A* pathfinding, wall blocking, doorway triggers, exit cooldown, vision cone math
    ├── campusSchedule.test.ts      # [NEW] 5-class timetable coverage, multi-occurrence grade averaging, random seating, tardy penalties
    ├── roomInteractions.test.ts    # [NEW] Dual vendors, locker overflow/swap, lunch hungry debuff, recess loiter, nurse/library/principal services
    ├── gameState.test.ts           # [MOD] Update full Gr 1–9 simulation & repeat cap tests for RunState v3
    ├── compactLayouts.test.ts      # [MOD] Update GradeIntroView (no seating picker) & vendor panel tests
    ├── environments.test.ts        # [MOD] Cover new service RoomIds
    ├── i18nParity.test.ts          # [MOD] Assert translation coverage for `campusMap` rooms & `roomActions.json`
    └── assetsIntegrity.test.ts     # [MOD] Assert every new room & vendor assetId exists in `assets.json`
```

---

## 3. Core Data & Type Specifications

### 3.1 Campus Tile Map Layout (`src/data/campusMap.json`)

**Grid Dimensions:** `24` columns × `20` rows, `tileSize = 32` logical pixels (`768 × 640` world units).  
Compact enough that crossing the entire school takes **~4–6 seconds walking** (`~2.5–3.5s` sprinting), keeping `16–18s` Passing Periods exciting without feeling tedious on portrait mobile screens!

```text
Col:  0  1  2  3  4  5  6  7  8  9 10 11 12 13 14 15 16 17 18 19 20 21 22 23
Row 0  [   CLASSROOM   ][   ART/SCI   ] |  [  WOODSHOP  ][   BIO/MUS* ][IT*]
Row 4  ======[D]=============[D]========|=======[D]===========[D*]=====[D*]=
Row 5  ................... MAIN NORTH CORRIDOR (Lockers) ...................
Row 6  ................... [L] Personal Locker & Board   ...................
Row 7  [  LIBRARY  ]   .                                   .  [   GYM    ]
Row 8  [           ][D].        CENTRAL LOBBY / ATRIUM     .[D][          ]
Row 9  [   NURSE   ][D].        [  KIOSK  ]  [PRINCIPAL]   .[D][          ]
Row 10 [           ]   .        ====[D]====  ====[D]====   .  [          ]
Row 11 ======================== SOUTH CORRIDOR =============================
Row 12 [  CAFETERIA (LUNCH)  ]   [   AUDITORIUM   ]   [Side Alcove / Stairs]
Row 14 =========[D]=====================[D]=================================
Row 15 ......................... SCHOOL DOORS [D] ..........................
Row 16 ................... RECESS YARD (OUTDOOR COURTYARD) .................
Row 19 ......... [Bike Racks] .... [Bench/Snow] .... [Shady Corner] ........
```
*(Legend: `[D]` = Doorway `ZoneTrigger`; `*` = Locked in Grades 1–6, unlocked in Grades 7–9.)*

#### `campusMap.json` Schema
```ts
export interface TileRect {
  x: number; // tile column
  y: number; // tile row
  w: number; // width in tiles
  h: number; // height in tiles
}

export interface RoomZoneDef {
  id: RoomId;
  bounds: TileRect;          // visual floor rectangle on canvas
  doorTrigger: TileRect;     // crossing triggers ENTER_ROOM(id)
  exitSpawn: { tx: number; ty: number }; // exterior tile on EXIT_ROOM
  color: string;             // placeholder floor tint
  ylakouluOnly?: boolean;    // locked when grade < 7
  isOutdoor?: boolean;       // true for recess_yard (sprinting allowed)
  assetId: string;           // icon shown on door & mini-map
}

export interface ShadySpawnSpot {
  id: string;
  tx: number;
  ty: number;
  areaHintRoom: RoomId;      // e.g. 'recess_yard', 'gym_track', 'hallway_lockers'
}

export interface PatrolRouteDef {
  id: string;
  role: 'hall_teacher' | 'yard_monitor';
  waypoints: Array<{ tx: number; ty: number }>;
  speedPxPerSec: number;
  visionRangePx: number;
  visionHalfAngleDeg: number;
  activePeriods?: SchoolPeriod[]; // e.g., yard_monitor patrols yard during RECESS
}
```

### 3.2 Updated Domain Types (`src/engine/types.ts`)

```ts
export type RoomId =
  | 'hallway_lockers'
  | 'classroom_desk'
  | 'art_science_room'
  | 'woodshop_workshop'
  | 'gym_track'
  | 'music_bio_lab'
  | 'computer_lab'
  | 'recess_yard'
  | 'cafeteria'
  | 'kiosk_shop'
  | 'nurse_office'
  | 'library_study'
  | 'principals_office'
  | 'summer_classroom'
  | 'auditorium_ceremony';

export type VendorId = 'kiosk' | 'shady';

export type SchoolPeriod =
  | 'MORNING_ARRIVAL'
  | 'PASSING_1'
  | 'CLASS_1'
  | 'PASSING_2'
  | 'CLASS_2'
  | 'RECESS'
  | 'PASSING_3'
  | 'CLASS_3'
  | 'LUNCH'
  | 'PASSING_4'
  | 'CLASS_4'
  | 'PASSING_5'
  | 'CLASS_5'
  | 'DISMISSAL';

export type GamePhase =
  | 'GRADE_INTRO'
  | 'CAMPUS_ROAM'
  | 'ROOM_VIEW'
  | 'PRE_MINIGAME'
  | 'MINIGAME'
  | 'MINIGAME_RESULT'
  | 'SCHOOL_EVENT'
  | 'RECESS_HUSTLE'
  | 'RECESS_OUTCOME'
  | 'DIPLOMA'
  | 'SUMMER_SCHOOL'
  | 'HELD_BACK'
  | 'GRADUATION_DIPLOMA'
  | 'ENDING_REVEAL';

export interface ScheduledClassSlot {
  slotIndex: 0 | 1 | 2 | 3 | 4;
  subject: SubjectId;
  roomId: RoomId;
  mutator?: LessonMutatorId;
  mutatorRevealed?: boolean;
  completed: boolean;
  tardy?: boolean;
  score?: number;
}

export interface ShadyOfferSlot {
  itemId: ShopItemId;
  price: number;        // supports discounted gear (~20% off)
  discounted: boolean;
  sold: boolean;
}

export interface CampusState {
  period: SchoolPeriod;
  periodDurationMs: number;
  periodRemainingMs: number;
  playerPos: { x: number; y: number };
  stamina: number;                       // 0..100
  activeRoomId: RoomId | null;
  activeVendor: VendorId | null;
  campusSprintBoostActive: boolean;      // from sipping energy drink/coffee on campus
  scheduledClasses: ScheduledClassSlot[];
  activeClassIndex: number;              // 0..4
  shadySpawnSpotId: string | null;       // null if shady student didn't spawn this break
  shadyOffers: ShadyOfferSlot[];
  kioskOffers: ShopOfferSlot[];
  visitedRecessYard: boolean;
  ateLunch: boolean;
  hungryDebuff: boolean;
  tardyPenaltyActive: boolean;           // -10% timer for current exam if arrived late
  tardiesThisGrade: number;
  nurseUsedThisGrade: boolean;
  libraryUsedThisGrade: boolean;
  gymWarmupUsedThisGrade: boolean;
  principalUsedThisGrade: boolean;
  reactiveEventFiredThisBreak: boolean;
  triggeredActionIds: string[];          // prevents repeating same room hotspot in same grade
  hallwayRunWarnings: number;
}
```

#### `RunState` v3 Additions
- `version: 3`
- `credits` starts at `8` (gives players immediate small-item purchasing agency on Day 1)
- `lockerConsumables: ConsumableItemId[]` (unlimited or generous `8`-slot overflow stash accessible at `hallway_lockers`)
- `gradeState.subjectScoreHistory: Partial<Record<SubjectId, number[]>>` (averages duplicate subjects cleanly)
- `gradeState.campus: CampusState`
- `history` telemetry additions (all optional/defaulted to `0`): `totalTardies`, `lunchesEaten`, `lunchesSkipped`, `mischiefPulled`, `shadyDealsMade`.

### 3.3 Room Actions Schema (`src/data/roomActions.json`)

```ts
export interface RoomActionDefinition {
  id: string;
  roomId: RoomId;
  activePeriods?: SchoolPeriod[]; // undefined = any break/passing period
  minGrade?: GradeLevel;
  timeCostSec: number;            // deducts from periodRemainingMs (0 = instant)
  requiresStealth?: boolean;      // checked against nearest patrol vision cone
  bustChanceBase?: number;        // additional risk roll (0..1)
  oncePerGrade: boolean;
  effect: {
    creditsDelta?: number;
    teacherRepDelta?: number;
    classRepDelta?: number;
    behaviorDelta?: number;
    staminaDelta?: number;
    clearsCrash?: boolean;
    clearsHungry?: boolean;
    marksAteLunch?: boolean;
    revealsMutators?: boolean;
    nextExamBoost?: NextMiniGameBoostEffect;
  };
  bustEffect?: {
    teacherRepDelta: number;
    behaviorDelta: number;
    wilmaKey: string;
  };
}
```

#### Initial Set of 14 Concrete Room Actions (`roomActions.json`)
1. `cafeteria_eat_lunch` (`cafeteria`, `LUNCH`, `3s`): Restores Stamina `100`, clears Sugar Crash, sets `ateLunch = true`.
2. `cafeteria_cut_queue` (`cafeteria`, `LUNCH`, `0s`, `bustChanceBase: 0.35`): Instant lunch + `+5 Class Rep`; bust → `-8 Teacher Rep`.
3. `cafeteria_help_kitchen` (`cafeteria`, `LUNCH`, `4s`): `+8 Teacher Rep`, `+1 Behavior`, sets `ateLunch = true`.
4. `cafeteria_food_toss` (`cafeteria`, `LUNCH`, `0s`, `requiresStealth: true`, `bustChanceBase: 0.30`): Causes Cafeteria Commotion (`+12 Class Rep`; bust → `-12 Teacher Rep`, `-1 Behavior`).
5. `recess_snowball_tag` (`recess_yard`, `RECESS`, `4s`, `bustChanceBase: 0.20`): `+8 Class Rep`, clears Sugar Crash; bust (hit teacher!) → `-10 Teacher Rep`.
6. `recess_bench_cram` (`recess_yard`, `RECESS`, `4s`): Arms `+12%` next-exam boost, `-4 Class Rep`.
7. `library_cram` (`library_study`, any break, `4s`): Arms `+12%` next-exam boost, `-3 Class Rep`.
8. `library_check_syllabus` (`library_study`, any break, `0s`): Reveals `mutator` for all remaining classes today (`revealsMutators: true`).
9. `library_shelve_books` (`library_study`, any break, `4s`): `+5 Credits`, `+4 Teacher Rep`.
10. `nurse_rest` (`nurse_office`, any break, `2s`): Stamina `100`, clears Sugar Crash & `Hungry`.
11. `nurse_fake_stomachache` (`nurse_office`, any break, `2s`, `bustChanceBase: 0.40`): Restores Stamina + `+6%` exam focus; bust → `-8 Teacher Rep`.
12. `principal_volunteer_cleanup` (`principals_office`, any break, `4s`): `+1 Behavior`, `+6 Teacher Rep`, `-6 Class Rep`.
13. `hallway_pa_prank` (`hallway_lockers`, any break, `0s`, `requiresStealth: true`, `bustChanceBase: 0.30`): `+12 Class Rep`; bust → `-12 Teacher Rep`, `-1 Behavior`.
14. `classroom_peek_desk` (`classroom_desk`, off-period, `0s`, `requiresStealth: true`, `bustChanceBase: 0.35`): Reveals next mutator + `+5 Credits` or exam tip; bust → `-10 Teacher Rep`.
*(Plus `music_bio_lab` speaker blast & `computer_lab` Wilma terminal peek for Gr 7–9, and `gym_track` warm-up!)*

---

## 4. Pure Physics, Pathfinding & Patrol Engine (`src/engine/campusPhysics.ts`)

All spatial math lives in pure, deterministic, DOM-free functions so Vitest can test 100% of navigation and detection edge cases:

1. **Grid Walkability & Collision:**
   - `buildWalkableGrid(map, grade): Uint8Array` marks walls, furniture blockers, and locked `ylakouluOnly` doors (`grade < 7`) as blocked (`1`), hallways/yard/open doorways as walkable (`0`).
   - `resolveCircleGridCollision(x, y, radius, grid, tileSize)` slides smoothly along wall axes (separate X/Y sweeps) so players never snag on doorway corners.
2. **Fast Grid A\* Pathfinding (Tap-to-Walk):**
   - `findTilePath(startTile, goalTile, grid, cols, rows): Array<{ tx: number; ty: number }>`
   - If the tapped tile is inside a room interior (`room.bounds`), automatically snaps `goalTile` to that room's `doorTrigger` center! *(Huge UX win on small phone screens: tapping anywhere on "Cafeteria" or "Kiosk" walks straight to its door and enters automatically!)*
   - If the tapped tile is a wall, snaps to the nearest walkable neighbor within 2 tiles.
   - Smooths consecutive collinear waypoints so movement looks crisp and natural.
3. **Automatic Doorway Entry & Anti-Bounce:**
   - `findTriggeredRoom(x, y, map, grade, ignoreRoomId, cooldownMs): RoomZoneDef | null`
   - Entering a room sets `activeRoomId`; exiting places the player at `room.exitSpawn` and sets a `800ms` local cooldown for that specific doorway.
4. **Patrol Agents & Vision Cones:**
   - `stepPatrolAgents(agents, dtSec)` loops patrol NPCs smoothly along their `waypoints` and computes facing angle `headingRad`.
   - `isPointInVisionCone(px, py, agent, stealthMultiplier)`:
     - Computes Euclidean distance `<= agent.visionRangePx * stealthMultiplier` and angle diff `<= agent.visionHalfAngleDeg * stealthMultiplier` (note: `item_hoodie` applies `0.7` multiplier!).
     - Runs a fast Bresenham tile raycast (`hasLineOfSight`) so teachers **cannot** see through solid classroom walls!

---

## 5. Schedule, Period Bell & State Machine Specification (`src/engine/gameState.ts`)

### 5.1 Period Transitions Table

| Current Period | Target Destination | Base Duration | What Happens on Target Entry | What Happens When Bell Hits `0:00` |
| :--- | :--- | :---: | :--- | :--- |
| `MORNING_ARRIVAL` | Any prep / Tap Start | Untimed | Free visit to Kiosk / Locker / Shady Student | N/A (manual start or entering Class 1) |
| `PASSING_1` | `scheduledClasses[0].roomId` | `18s` | Random seat roll → `PRE_MINIGAME` → `MINIGAME` | **Tardy Escort:** Force `front` seat, `-8 Teacher Rep`, skip `PRE_MINIGAME`, `-10%` exam timer → `MINIGAME` |
| `CLASS_1` | *(In Exam)* | Exam timer | On exam complete → exit to `CAMPUS_ROAM` (`PASSING_2`) | Handled by `MiniGameHost` |
| `PASSING_2` | `scheduledClasses[1].roomId` | `16s` | Same as `PASSING_1` | Same Tardy Escort |
| `CLASS_2` | *(In Exam)* | Exam timer | On exam complete → exit to `CAMPUS_ROAM` (`RECESS`) | Handled by `MiniGameHost` |
| `RECESS` | `recess_yard` | `28s` | Enters Recess Yard (Hustles, Snow/Tag, Shady Student); sets `visitedRecessYard = true` | Bell rings → transitions seamlessly to `PASSING_3` (`16s`) |
| `PASSING_3` | `scheduledClasses[2].roomId` | `16s` | Same as `PASSING_1` | Same Tardy Escort |
| `CLASS_3` | *(In Exam)* | Exam timer | On exam complete → exit to `CAMPUS_ROAM` (`LUNCH`) | Handled by `MiniGameHost` |
| `LUNCH` | `cafeteria` | `28s` | Enters Cafeteria (Eat Lunch, Food Events, Mischief) | Bell rings → if `!ateLunch`, sets `hungryDebuff = true`; transitions to `PASSING_4` (`16s`) |
| `PASSING_4` | `scheduledClasses[3].roomId` | `16s` | Same as `PASSING_1` | Same Tardy Escort |
| `CLASS_4` | *(In Exam)* | Exam timer | On exam complete → exit to `CAMPUS_ROAM` (`PASSING_5`) | Handled by `MiniGameHost` |
| `PASSING_5` | `scheduledClasses[4].roomId` | `16s` | Same as `PASSING_1` | Same Tardy Escort |
| `CLASS_5` | *(In Exam)* | Exam timer | On exam complete → exit to `CAMPUS_ROAM` (`DISMISSAL`) | Handled by `MiniGameHost` |
| `DISMISSAL` | `auditorium_ceremony` | Untimed | Enters Auditorium → triggers `DIPLOMA` (Allowance, *Ehdot*, 2% John Pork, or Grade 9 Graduation) | N/A (quick-go button also available in `PeriodClockBar`) |

### 5.2 New & Modified Reducer Actions (`GameAction`)
- **Removed:** `SET_SEATING`, `ADVANCE_TO_NEXT_GRADE` (from old detached `SHOP` — instead `CONTINUE_AFTER_DIPLOMA` directly advances to `setupGradeState(nextGrade)` after passing Grade 1–8, since the Kiosk & Shady Student live inside the school!).
- **Added:**
  - `SYNC_CAMPUS_SNAPSHOT`: `{ playerPos, stamina, periodRemainingMs }`
  - `ENTER_ROOM`: `{ roomId: RoomId; playerPos; stamina; periodRemainingMs }` — checks if `roomId` is the current scheduled exam room during a `PASSING_*` period (immediately launches `PRE_MINIGAME` with random seating!), checks `auditorium_ceremony` during `DISMISSAL` (launches `DIPLOMA`), checks spatial reactive events (max 1 per break), otherwise enters `ROOM_VIEW`.
  - `EXIT_ROOM`: returns to `CAMPUS_ROAM` at `room.exitSpawn`.
  - `OPEN_SHADY_DEALER`: `{ caughtByPatrol: boolean }` — opens Shady Student shop overlay inside `ROOM_VIEW` (or busts if spotted on approach/purchase).
  - `BUY_VENDOR_ITEM`: `{ vendor: VendorId; itemId: ShopItemId; caughtByPatrol?: boolean }` — supports Kiosk & Shady pricing, Locker overflow for full belt, and Shady sight-check bust.
  - `SWAP_LOCKER_ITEM`: `{ direction: 'to_belt' | 'to_locker'; itemId: ConsumableItemId }`.
  - `USE_CAMPUS_SPRINT_ITEM`: `{ itemId: ConsumableItemId }` — sip `item_energy_drink` / `item_coffee_thermos` on campus for infinite sprint (`+20%` speed) during the current break + sets `pendingCrash`.
  - `TRIGGER_ROOM_HOTSPOT`: `{ actionId: string; seenByPatrol: boolean }` — resolves `roomActions.json` deltas, clock time cost, stealth/bust roll, and `lastEventOutcome` / reaction feedback.
  - `OPEN_RECESS_HUSTLE`: `{ monitorNearby: boolean }` — opens `RECESS_HUSTLE` from Recess Yard Bike Racks with proximity-scaled bust multiplier.
  - `EXPIRE_PERIOD_BELL`: advances `RECESS → PASSING_3`, `LUNCH → PASSING_4` (applying `hungryDebuff` if `!ateLunch`), or triggers **Tardy Escort** during `PASSING_1..5`.
  - `REPORT_PATROL_INFRACTION`: `{ kind: 'hallway_run' | 'recess_loiter' }`.

---

## 6. UI Component & Mobile Layout Contracts

1. **`TopHud.tsx` (Static, Compact):**
   - Keeps Grade badge, Phase pill (`Alakoulu`/`Yläkoulu`), Season icon, Mood emoji, Pause/Menu/Settings buttons, and 3 stat boxes (Credits, Teacher Rep, Class Rep).
   - Replaces the old linear step dots with a crisp **7-slot Day Timeline** (`[1] [2] [🌳] [3] [🍽️] [4] [5] [📜]`) showing earned grades on completed classes and highlighting the active period!
2. **`PeriodClockBar.tsx` (Height `~42px`, shown during `CAMPUS_ROAM` & `ROOM_VIEW`):**
   - Left: Active period & target room badge (e.g., `🔨 Woodshop` / `🌳 Recess Yard` / `🍽️ Cafeteria`).
   - Center: Live countdown pill (`18s`, turns red/pulsing under `5s`) + compact **Stamina micro-bar** (`👟`).
   - Right: **Mini-Map (`🗺️`)** toggle button (plus quick **"Go to Auditorium"** shortcut during `DISMISSAL` or **"Start Day"** during `MORNING_ARRIVAL`).
3. **`CampusMapView.tsx`:**
   - Flex-fills the remaining `100dvh` viewport cleanly with zero vertical overflow on `375×667` iPhone SE and `430×932` Pro Max / Android viewports.
   - Renders:
     - Floor rooms + labels + locked Gr 7+ stripes + seasonal outdoor yard.
     - Patrolling Teachers & Yard Monitor with soft vision cones (plus wall-piercing radar dots if `item_walkie_talkie` is owned!).
     - Shady Student (`🕶️`) token at `shadySpawnSpotId` when spawned.
     - Student token + tapped destination ring + dotted A* path preview + sprint trail particles.
     - Floating **Edge Compass Arrow** pointing to the active target doorway.
     - Optional quick-tap **Backpack Sprint Pill** (if player owns `item_energy_drink` / `item_coffee_thermos`) in bottom-right corner.
4. **`RoomView.tsx` (Automatic Interior View):**
   - Top: Compact [`EnvironmentStage`](file:///home/antigravity/Lihis123/I-love-school/src/components/EnvironmentStage.tsx) diorama banner (`height: ~92px`) + room title & **"Exit to Hallway"** button (`min-height: 44px`).
   - Body (Room-specific compact card, zero unnecessary scrolling):
     - **`kiosk_shop` / `shady_dealer`:** Renders `VendorShopPanel` (refactored from `ShopView.tsx`) with 3 Kiosk slots or 2–3 Shady slots (with discount badge & patrol warning badge), belt/locker indicator, and instant feedback.
     - **`hallway_lockers`:** Belt vs. Locker tap-to-swap chips, risky gear toggles, Yearly Dare progress, and Hallway Rumor banner.
     - **`cafeteria`:** Prominent **"Eat School Lunch"** button + 2–3 contextual/caused Lunch action buttons (`Cut Queue`, `Help Kitchen`, `Food Toss`).
     - **`recess_yard`:** **"Bike Racks (Side-Hustle)"** button + Yard actions (`Snowball/Tag`, `Bench Cram`) + Shady Student alert if spawned in the yard!
     - **`nurse_office` / `library_study` / `principals_office`:** 2–3 clear service buttons with clock-cost badges (`⏱️ 4s`).
     - **Off-Period Classrooms:** Shows *"Next class here: Period X"* + 1 optional room hotspot (e.g., *Peek Teacher Desk*, *Gym Warm-Up*, *Wilma Terminal*).
   - Note: Entering the **currently scheduled exam classroom** during its `PASSING_*` period skips `ROOM_VIEW` straight into `PRE_MINIGAME` (or directly `MINIGAME` if tardy) for snappy pacing!

---

## 7. Phased Implementation Roadmap & Verification Gates

### Phase 1 — Campus Data, Physics Engine & `RunState` v3 State Machine
- [ ] **1.1 Data Authoring:** Create `src/data/campusMap.json` (`24×20` floorplan, 15 rooms, doors, exitSpawns, 4 shady spawn spots, 3 patrol routes), `src/data/roomActions.json` (14+ room actions), tag `vendor` on all 26 items in `src/data/shopItems.json`, and add missing room/vendor asset emojis to `src/data/assets.json`.
- [ ] **1.2 Pure Physics Engine:** Build `src/engine/campusPhysics.ts` (grid builder, A* pathfinding with room-interior-to-doorway snapping, circle-grid collision, doorway triggers + `0.8s` exit cooldown, patrol movement, Bresenham wall-occluded vision cones).
- [ ] **1.3 Engine & Storage Upgrade:** Update `src/engine/types.ts`, `src/engine/environments.ts`, `src/engine/schedule.ts` (5-class + Recess + Lunch timetable, random seating, spatial event mapping), `src/engine/economy.ts` (`getKioskRotation`, `getShadyRotation`, tardy/hungry modifiers), `src/engine/gameState.ts` (`RunState` v3), and `src/engine/storage.ts` (`ils_current_run_v3`, preserving `ils_meta_v2`).
- [ ] **1.4 Phase 1 Tests:** Write `campusPhysics.test.ts`, `campusSchedule.test.ts`, `roomInteractions.test.ts`, and update `gameState.test.ts` (full Gr 1–9 run covering 5 classes/grade, multi-occurrence averaging, tardiness penalties, and 1-repeat cap).
- **Gate 1:** `npm test` passes 100% of engine & physics suites with zero TypeScript errors (`tsc --noEmit`).

### Phase 2 — Lightweight 2D Canvas Campus & Touch Controls
- [ ] **2.1 `PeriodClockBar.tsx`:** Build compact sticky period/timer/stamina/minimap bar under `TopHud.tsx` and update `TopHud.tsx` to show the 5-Class + Recess + Lunch timeline.
- [ ] **2.2 `CampusMapView.tsx`:** Implement `ResizeObserver` + `dpr <= 2` 2D Canvas renderer with conservative placeholder rooms, pulsing target doorway beacon, edge compass arrow, seasonal courtyard, Grade 7 *Yläkoulu* wing unlock, patrolling NPCs + vision cones, Shady Student marker, and tap-to-walk / double-tap-to-sprint + drag + keyboard controls.
- [ ] **2.3 Mini-Map Overlay:** Implement clock-pausing floorplan overlay with `item_walkie_talkie` live teacher radar.
- **Gate 2:** Smooth `60fps` roaming, tap-to-walk, double-tap sprint, wall sliding, and zero viewport scrolling verified on `375×667` and desktop viewports.

### Phase 3 — Automatic Room Views, Dual Vendors & Service Rooms
- [ ] **3.1 `RoomView.tsx` & `EnvironmentStage.tsx`:** Build automatic room entry/exit wrapper and add lightweight SVG headers for `nurse_office`, `library_study`, and `principals_office`.
- [ ] **3.2 Dual Vendors & Locker:** Refactor `ShopView.tsx` into `VendorShopPanel` wired to both `kiosk_shop` and random `shady_dealer` (with patrol bust check + discounted gear + Locker overflow); build `hallway_lockers` belt/locker swapper.
- [ ] **3.3 Service Rooms & `GradeIntroView.tsx`:** Implement Nurse, Library, Principal, and off-period classroom panels; remove manual seating picker from `GradeIntroView.tsx` and show today's 5-class timetable.
- **Gate 3:** Crossing any doorway opens its room automatically; exiting never double-triggers; Credits can be earned in Recess Yard and spent immediately at Kiosk or Shady Student before Class 3.

### Phase 4 — Recess, Lunch, Caused Events, Localization & Final Verification
- [ ] **4.1 Spatial & Caused Events:** Wire `events.json` spatial room triggers (max 1/break) + all `roomActions.json` hotspots in Cafeteria, Recess Yard, Hallways, and Specialty Rooms with patrol vision-cone checks, Wilma toasts, and `FunnyScene` reactions.
- [ ] **4.2 Full `fi.json` & `en.json` Parity:** Add all localized room names, period headers, vendor dialogues, room action labels/outcomes, tardy/hungry alerts, and patch notes entry (`v2.0.0`).
- [ ] **4.3 Full Test & Offline Build Gate:** Update `compactLayouts.test.ts`, `environments.test.ts`, `i18nParity.test.ts`, and `assetsIntegrity.test.ts`; run `npm test` and `npm run build`; verify `dist/` offline PWA precaching and zero console errors.

---

## 8. Definition of Done (v2.0 Verification Checklist)

- [ ] `npm test` passes all existing and new Vitest suites (`campusPhysics`, `campusSchedule`, `roomInteractions`, `gameState`, `economy`, `grading`, `endingMatcher`, `i18nParity`, `assetsIntegrity`, `environments`, `compactLayouts`).
- [ ] `npm run build` (`tsc --noEmit && vite build`) succeeds cleanly with relative `base: './'` paths and full Workbox PWA precache.
- [ ] Tap-to-walk and double-tap-to-sprint work reliably on portrait mobile touch and desktop pointer/keyboard with conservative, clear placeholder visuals.
- [ ] Every doorway auto-enters `ROOM_VIEW` and exits cleanly with anti-bounce cooldown.
- [ ] Every grade (`1–9`) runs **5 Classes + Recess + Lunch**, with automatic random seating, zero manual seating UI, and immediate tardy escort (`front` seat, `-8` Teacher Rep, skipped prep, `-10%` exam timer) with zero soft-locks.
- [ ] Both **School Kiosk** and randomly appearing **Shady Student** allow spending Credits any time during the school year with Locker overflow.
- [ ] Recess and Lunch require moving to `recess_yard` and `cafeteria` and support both reactive events and player-caused events with patrol line-of-sight detection.
- [ ] Existing `ils_meta_v2` (*Urakirja* unlocked endings and settings) survives intact across upgrade.
