# User Requirements Specification (URS v2.0): "I Love School"

**Document Purpose:** Complete functional, gameplay, UX, and technical specification for **I Love School v2.0**—upgrading the mobile-first, offline-capable Finnish school-life simulation (`v1.3.2`) into a lively **top-down school campus & room exploration experience** with real-time walking/sprinting, automatic room views, timed school schedules leading to classroom exams, multiple in-school stores and services, and active Recess/Lunch zones where events can happen or be caused.  
**Default Language:** Finnish (`fi`), with full drop-in multi-language parity (`en`).

---

## 1. Product Vision & Non-Negotiable Constraints

**I Love School** is a satirical, replayable mobile web game following a student from **1st grade (*1. luokka*)** through **9th grade (*9. luokka*)** of Finnish comprehensive school (*peruskoulu*). Players physically navigate a top-down school campus between bells, visit rooms and vendors, survive or stir up Recess and Lunch chaos, and dash back to classrooms for timed subject exams to earn diplomas, build reputations, and unlock 20 humorous post-graduation career endings.

### Non-Negotiable Constraints
* **Platform & Distribution:** Installable **Progressive Web App (PWA)** hosted on **GitHub Pages** (`base: './'`). Must run smoothly on both **iOS Safari** and **Android Chrome** ("Add to Home Screen") and operate **100% offline** after first load.
* **Zero Backend:** No servers, accounts, analytics, or external API calls. All run state and meta-progression persist locally via `localStorage` + IndexedDB backup (preserving existing `ils_meta_v2` / *Urakirja* unlocks).
* **Conservative Placeholder Visuals:** Do **not** generate heavy raster art packs or complex sprite sheets. Campus rooms, hallways, yard, doors, NPCs, and patrolling teachers use clean, high-clarity **2D Canvas geometric placeholders** (distinct color-coded floor tiles, wall outlines, labeled doorways, simple character tokens, vision cones) combined with Unicode emojis routed through [`src/data/assets.json`](./src/data/assets.json) (`<AssetIcon />`) so players instantly understand what happens while keeping asset and token footprint minimal.
* **Strict Localization (i18n):** Zero hardcoded UI text in `.ts`/`.tsx` source code. Every visible string—including room names, schedule alerts, vendor dialogues, room mischief prompts, events, diploma remarks, career stories, and word banks—loads from `src/locales/<lang>.json` with automated parity enforcement.
* **Session Length:** Prioritize lively, complete gameplay across all **9 grades** with **5 classes + Recess + Lunch** per grade rather than artificially cutting activities to fit a strict minute target.
* **Tone & Humor:** Grounded Finnish school nostalgia (*Wilma*-style alerts, *yhdyssanat*, *Cooperin testi*, *pinaattiletut*, *välitunti*, *puukässä*) blended with escalating satirical comedy (including the 2% end-of-year **John Pork** diploma-eating ambush).

---

## 2. Top-Down School Campus, Controls & Automatic Room Views

### 2.1 Top-Down Camera & Campus Representation
* **Playable Top-Down View:** During breaks and passing periods (`CAMPUS_ROAM`), the player sees a top-down camera smoothly following their student token across the school building (central corridors, classrooms, service rooms, kiosk) and outdoor courtyard (`recess_yard`).
* **Cross-Platform Rendering (iOS & Android):** Rendered on a responsive **2D HTML5 Canvas** scaled to `devicePixelRatio` (capped at `2×`) using `requestAnimationFrame` delta-time updates for consistent physics across 60Hz and 120Hz phones.
* **Clear Wayfinding:**
  * Every room doorway has a colored floor mat and short localized label (`AssetIcon` + name).
  * The **currently scheduled room/zone** pulses with a visible doorway beacon.
  * A **floating edge compass arrow** always points toward the active objective (e.g., next exam classroom, `recess_yard` during Recess, `cafeteria` during Lunch, or `auditorium_ceremony` at Dismissal).
  * A corner **Mini-Map button (`🗺️`)** toggles a full-school floorplan overview (pausing the period clock while open).
* **Visual Progression:**
  * **Grades 1–6 (*Alakoulu*):** Warm notebook/wood hallway palette; Upper School Wing rooms (`music_bio_lab`, `computer_lab`) are visibly locked/roped off with a *"Gr 7+"* indicator.
  * **Grades 7–9 (*Yläkoulu*):** Cool slate/binder palette; Upper School Wing unlocks physically on the map.
  * **Seasonal Shift (`autumn` → `winter` → `spring`):** Courtyard floor and simple particle accents evolve across the school day (autumn leaves → winter snow → spring sun).

### 2.2 Movement Controls (Tap-to-Walk & Double-Tap-to-Sprint)
* **Primary Mobile Touch Controls (Portrait One-Handed):**
  * **Single Tap** on any walkable tile or doorway computes an automatic shortest path (grid A*) around walls and **walks** the student to that spot (`135 px/s`, unlimited, zero stamina cost).
  * **Double-Tap** engages **Sprint** (`225 px/s`, `~1.67×` walk speed) along the path, consuming **Stamina (`0–100`)** (`-28/s`), which recharges automatically while walking (`+14/s`) or standing (`+24/s`).
  * **Touch-and-Drag** optionally steers continuously for quick micro-adjustments without needing a fixed on-screen thumbstick.
* **Desktop Controls:** Click/double-click via Pointer Events + `WASD`/Arrow keys to move, `Shift` to sprint, `M` to toggle Mini-Map.
* **No Late Dash Mode:** Movement always uses standard walk/sprint controls.
* **Campus Speed & Patrol Interactions:**
  * `item_sneakers` increases campus walk & sprint speed by `+15%`.
  * `item_energy_drink` / `item_coffee_thermos` can be consumed on campus for infinite sprint + `+20%` speed for the current break (still causing Sugar Crash on the next exam unless cleared).
  * **Hallway Running Rule:** Sprinting inside indoor corridors directly inside a patrolling Teacher's vision cone triggers a warning (*"Ei juosta käytävillä!"*); repeating it costs `-2 Teacher Rep`. Sprinting outdoors in the Recess Yard is always allowed.

### 2.3 Automatic Room Transitions
* **Auto-Enter:** Crossing any active room doorway or zone portal immediately transitions from `CAMPUS_ROAM` into that room's **`ROOM_VIEW`** (with a short audio cue).
* **Anti-Bounce Exit:** Every `ROOM_VIEW` features an **"Exit to Hallway / Yard"** button placing the player cleanly on the room's exterior `exitSpawn` tile with a `0.8s` door trigger cooldown so they never bounce back inside accidentally.
* **Locked Doors:** Stepping against locked Grade 7+ doors in Grades 1–6 displays a short floating notice without transitioning views.

---

## 3. School Rooms, In-School Stores & Services

All 13 existing school environments map onto the physical floorplan, joined by **3 dedicated in-school service rooms** and a roaming **Shady Student** vendor:

### 3.1 Exam Classrooms (Scheduled 5 Times Per Grade)
| Room ID | Active Subjects | Purpose |
| :--- | :--- | :--- |
| **`classroom_desk`** | `math_early` (Gr 1–3), `language_early` (Gr 1–3), `english_mid` (Gr 4–6), `algebra_late` (Gr 7–9) | Main exam classroom. Entering during its scheduled period starts `PRE_MINIGAME` → `MINIGAME`. Off-period: optional risky peek at teacher's desk/notes. |
| **`art_science_room`** | `memory_early` (Gr 1–3) | Science & Art exam room. Off-period: inspect supplies / cause messy paint prank. |
| **`gym_track`** | `pe_mid` (Gr 4–6) | Gym & Track exam room. Off-period: quick warm-up (`+10` Stamina / small PE prep once/grade). |
| **`woodshop_workshop`** | `crafts_mid` (Gr 4–6) | Woodshop exam room. Off-period: workbench interactions / craft events. |
| **`music_bio_lab`** | `bio_music_late` (Gr 7–9, locked Gr 1–6) | Bio & Music exam lab. Off-period: speaker blast / Bunsen burner mischief. |
| **`computer_lab`** | `it_late` (Gr 7–9, locked Gr 1–6) | IT exam lab + **Wilma Terminal** (peek at upcoming lesson mutator or pull an IT prank). |

### 3.2 Multiple Places to Buy Stuff (Spend Money Anytime During the School Year)
The detached post-grade `SHOP` screen is replaced by **live in-school shopping** available during breaks and passing periods throughout every grade:

| Vendor / ID | Location & Availability | Stock, Pricing & Risk |
| :--- | :--- | :--- |
| **School Kiosk (`kiosk_shop`)** | Fixed room off the main lobby/hallway. Open during **every** Morning Arrival, Passing Period, Recess, and Lunch. | Rotating **3-slot stock** refreshed each grade from legal school supplies, snacks, and standard gear (`item_study_guide`, `item_fountain_pen`, `item_sketchbook`, `item_pencil_case`, `item_lucky_eraser`, `item_tidy_notebook`, `item_stopwatch`, `item_backpack`, `item_calculator`, `item_sneakers`, `item_apple`, `item_milk_carton`, `item_salmiakki`, `item_correction_tape`, `item_cram_notes`, `item_chocolate_bar`, `item_chewing_gum`). Zero bust risk when buying. |
| **Shady Student (`shady_dealer`)** | **Randomly spawns** (`~65%` chance per break) in tucked-away campus spots (behind Recess Yard bike racks, side stairwell alcove, gym side corner, or back hallway). Marked by a subtle `🕶️` token when nearby. | Rotating **2–3 contraband / grey-market slots**: `item_cheat_sheet`, `item_crib_eraser`, `item_energy_drink`, `item_coffee_thermos`, `item_bathroom_pass`, `item_hoodie`, `item_walkie_talkie`, `item_headphones`, `item_candy`, plus occasional **discounted gear (`~20%` off)**. **Risk:** Buying while a patrolling Teacher has line-of-sight risks an immediate bust (`-12 Teacher Rep` + confiscated item + Wilma alert). |

* **Belt & Locker Overflow:** Carrying capacity remains `2` base belt slots (`+1` per slot-granting gear like `item_backpack` / `item_pencil_case`). Buying a non-instant consumable when the belt is full automatically routes it to your **Hallway Locker** (`lockerConsumables[]`), so you are never blocked from spending Credits!
* **Year-End Allowance Carryover:** Credits awarded from the Diploma (`Todistuspalkkio`) carry directly into the next grade, ready to spend immediately during Morning Arrival or any break.

### 3.3 In-School Service Rooms & Assembly Areas
| Room ID | Purpose & Services |
| :--- | :--- |
| **`hallway_lockers`** | **Personal Locker & Bulletin Board:** Swap consumables between carried belt and Locker stash, toggle risky gear (`item_calculator`, `item_headphones`), review Yearly Dare, and read Hallway Rumors. |
| **`nurse_office`** | **School Nurse (*Terveydenhoitaja*):** Once free per grade—restores full Stamina, clears active **Sugar Crash** (`pendingCrash`), and removes **Hungry** debuff. Optional *"Fake a stomach ache"* gamble. |
| **`library_study`** | **Library & Study Hall (*Kirjasto*):** (1) **Cram (`4s` clock)** → arms `+12%` next-exam boost (`-3 Class Rep`); (2) **Check Exam Board** → reveals upcoming lesson mutators; (3) **Shelve Books (`4s` clock)** → earns `+5 Credits` & `+4 Teacher Rep`. |
| **`principals_office`** | **Principal & Counselor (*Kanslia*):** Volunteer for cleanup/apology (costs break time & `-Class Rep` → restores `+1 Behavior` or `+8 Teacher Rep`); consult Study Counselor for an *Urakirja* career hint. |
| **`recess_yard`** | **Recess Yard (*Välituntipiha*):** Destination during `RECESS`. Hosts **Bike Rack Side-Hustles** ([`hustles.json`](./src/data/hustles.json)), Snow/Yard hangout (`+Class Rep`, clears Sugar Crash), Shady Student spawn candidate, and mischief hotspots. |
| **`cafeteria`** | **Cafeteria (*Ruokala*):** Destination during `LUNCH`. Eating school lunch (*Pinaattiletut* / hot meal) restores Stamina, clears Sugar Crash, prevents `Hungry` debuff, and enables Lunch events (reactive & player-caused). |
| **`auditorium_ceremony`** | **Auditorium (*Juhlasali*):** Entered at `DISMISSAL` after Class 5 to trigger End-of-Grade `DIPLOMA` (and Grade 9 `GRADUATION_DIPLOMA`, with 2% **John Pork** ambush). |
| **`summer_classroom`** | **Summer School (*Ehdot*):** Auto-entered from `DIPLOMA` if failing criteria are met (`failed >= 2` or `Behavior === 4 && GPA < 5.0`). |

---

## 4. Core Game Loop, 5-Class Daily Schedule & Tardiness

Each playthrough progresses from **Grade 1** through **Grade 9**. Each grade unfolds as a **5-Class School Day + Recess + Lunch**:

### 4.1 Per-Grade Period Sequence
1. **`MORNING_ARRIVAL` (Untimed):** Student spawns in the main hallway by their Locker. Shows Grade Banner, *Yläkoulu* unlock alert (Grade 7), Yearly Dare ([`dares.json`](./src/data/dares.json)), and today's **5-Class Timetable**. Player may freely visit Kiosk/Locker/services or tap **"Start School Day"** to ring the first bell.
2. **`PASSING_1` (`18s`) → `CLASS_1` (Exam 1)**
3. **`PASSING_2` (`16s`) → `CLASS_2` (Exam 2)**
4. **`RECESS` (`28s`):** Move to **`recess_yard`** (with time for quick Kiosk/Shady Student/Locker runs).
5. **`PASSING_3` (`16s`) → `CLASS_3` (Exam 3)**
6. **`LUNCH` (`28s`):** Move to **`cafeteria`** to eat lunch, handle/cause lunch events, or make side errands.
7. **`PASSING_4` (`16s`) → `CLASS_4` (Exam 4)**
8. **`PASSING_5` (`16s`) → `CLASS_5` (Exam 5)**
9. **`DISMISSAL` (`Untimed` or quick walk) → `auditorium_ceremony` (`DIPLOMA`):** Walk to Auditorium (or click quick-enter prompt) to collect Report Card (*Todistus*), Diploma Allowance, Dare rewards, *Ehdot* check, or Grade 9 Graduation!

### 4.2 5-Class Subject Mapping Across Grades 1–9
* The 9 distinct subject minigames remain grouped in 3 signature grade bands ([`subjects.json`](./src/data/subjects.json)):
  * **Grades 1–3:** `math_early`, `language_early`, `memory_early`
  * **Grades 4–6:** `pe_mid`, `english_mid`, `crafts_mid`
  * **Grades 7–9:** `bio_music_late`, `algebra_late`, `it_late`
* Every grade schedules **5 class periods**: all **3 core subjects** of that grade's band are guaranteed at least once, plus **2 additional periods** drawn deterministically from the grade's eligible subjects (so a grade can feature e.g. double Math or a second PE/Crafts session).
* **Multi-Period Subject Grade Averaging:** When a subject occurs twice in the same grade, its final Diploma score for that subject is the rounded arithmetic mean of both exam scores (`scoreToGrade(avgScore)`), preserving exact compatibility with `GradeRecord`, GPA, *Ehdot*, and all 20 Career Endings.

### 4.3 Automatic Random Seating & Tardiness (*Myöhästyminen*)
* **No Manual Seating Selection:** Manual seat choice is removed from `GRADE_INTRO` and period starts. Before each exam, the student's seat (`front`, `middle`, or `back`) is assigned **automatically at random** via deterministic `rngSeed`.
* **Arriving On Time:** Entering the scheduled classroom before the bell expires transitions to `PRE_MINIGAME` (brief gear toggle / pre-exam boost window, auto-countdown or tap-to-start) → `MINIGAME` ([`MiniGameHost`](./src/minigames/MiniGameHost.tsx)) → `MINIGAME_RESULT` → exits back to campus for the next period.
* **Arriving Late (Bell Hits `0:00` Outside Target Classroom):**
  * No late-dash mini-mode—when the period bell expires outside the target room, the player is **immediately escorted into the classroom exam** (guaranteeing zero soft-locks) with **three penalties**:
    1. **Forced Front Seat:** Overrides random seating and puts the student in the **`front` row** (`1.8×` cheat/gear catch multiplier).
    2. **Teacher Reputation Loss:** `-8` Teacher Rep + **Wilma Tardy Alert** (plus `-1` Behavior on the 2nd+ tardy within the same grade).
    3. **Exam Gameplay Penalty:** Skips `PRE_MINIGAME` prep (cannot pop boosts at the door) and applies a **`-10%` exam timer penalty** (*"Arrived late & breathless"*).
* **Fair Clock Pausing:** The period countdown **pauses automatically** while reading Event modals, shopping at Kiosk or Shady Student, managing the Locker, inspecting the Mini-Map, or when App Pause is active.

---

## 5. Recess, Lunch & Event System ("Happen vs. Caused")

### 5.1 Spatial Reactive Events (Events That *Happen*)
* All 40+ push-pull events in [`events.json`](./src/data/events.json) (retaining grade tiers, zero-repeat `seenEventIds`, and `grantsTag`/`requiresTag` callbacks) trigger **based on where the player goes**:
  * Food events (`event_food`) trigger inside **`cafeteria`** during `LUNCH`.
  * Snow/yard/bus events (`event_snow`, `event_bus`) trigger inside **`recess_yard`** during `RECESS`.
  * Craft, lab, sports, IT, and classroom events trigger when entering or exiting their respective rooms.
* Capped at **1 reactive event per break** (`2–4` per grade) so the player remains in control of their time.

### 5.2 Player-Caused Events & Interactive Hotspots
Rooms and corridors feature interactive hotspots (`✨` / `!`) where the player can **deliberately cause events**, earn rewards, or risk trouble—checked dynamically against patrolling Teacher vision cones (`👀`):
* **Cafeteria (`LUNCH`):**
  * *Eat School Lunch:* Restores full Stamina, clears `pendingCrash`, marks `ateLunch = true` (preventing `Hungry`).
  * *Cut the Spinach Pancake Queue:* Instant meal + `+5 Class Rep`; risk `-8 Teacher Rep` if spotted.
  * *Compliment Kitchen Staff / Help Clear Trays:* Spends `4s` clock → `+8 Teacher Rep`, `+1 Behavior`.
  * *Toss Pea / Pancake Distraction:* Causes **Cafeteria Commotion** (`+12 Class Rep` unseen; `-12 Teacher Rep`, `-1 Behavior` + Wilma alert if caught).
* **Recess Yard (`RECESS`):**
  * *Bike Racks:* Launches [`RecessHustleView`](./src/components/RecessHustleView.tsx) (`2–4` random selectable choices from [`hustles.json`](./src/data/hustles.json) + Double Down). Bust odds scale dynamically with Yard Monitor proximity!
  * *Start Snowball Fight (Winter) / Yard Tag (Autumn/Spring):* Spends `4s` → `+8 Class Rep`, clears Sugar Crash; small chance of accidentally hitting a teacher (`-10 Teacher Rep`).
  * *Bench Cramming:* Spends `4s` → arms `+12%` next-exam boost, `-4 Class Rep`.
* **Hallways & Specialty Rooms (Any Break):**
  * *PA Mic / Locker Prank (`hallway_lockers`),* *Speaker Blast (`music_bio_lab`),* *Teacher Desk Peek (`classroom_desk` when empty)* — clean reward + `prank_success` reaction if outside patrol line-of-sight; `teacher_angry` + Wilma alert if seen!

### 5.3 Mandatory Presence Rules (Recess & Lunch)
* **Recess Rule:** During `RECESS`, loitering indoors inside empty classrooms or halls (beyond brief Kiosk/Locker/Nurse errands) causes patrolling Teachers to shoo you outside (`-4 Teacher Rep` if caught loitering). Visiting `recess_yard` clears the outdoor check.
* **Lunch Rule:** Skipping `cafeteria` during `LUNCH` is allowed as a strategic gamble (e.g., to cram or shop) at the cost of the **`Hungry`** debuff for Classes 4–5 (`-35%` Stamina regen and `-5%` afternoon exam timer).

---

## 6. Preserved Core Systems (Grading, Economy, Failure & 20 Endings)

All core progression systems from `v1.3.2` remain intact and integrate seamlessly with campus gameplay:
* **Player Stats:** Grade (`1–9`), Credits (*Viikkoraha*, starts at `8`), Teacher Rep (`0–100`, starts at `50`), Class Rep (`0–100`, starts at `50`), Behavior (`4–10`, derived from Teacher Rep + event/tardy modifiers, forced to `4` if caught cheating), plus campus **Stamina (`0–100`)**.
* **4–10 Grading & *Todistus*:** `0–24 → 4`, `25–39 → 5`, `40–54 → 6`, `55–69 → 7`, `70–82 → 8`, `83–92 → 9`, `93–100 → 10`; stickers in Grades 1–3, formal card in Grades 7–9.
* **Summer School (*Ehdot*) & Anti-Softlock Repeat Cap:** Triggered at `DIPLOMA` if `failedSubjects >= 2` or `(behaviorGrade === 4 && gpa < 5.0)`. 12s makeup test; max 1 repeat per grade (*Armoviitonen* mercy pass on second failure).
* **John Pork Ambush:** 2% chance at end-of-year `DIPLOMA` that John Pork eats the diploma, forcing a grade retake.
* **26 Shop Items ([`shopItems.json`](./src/data/shopItems.json)):** All gear & consumables retain their exam modifiers in `MiniGameHost`, plus new campus utilities (`item_sneakers` speed, `item_hoodie` stealth cone reduction, `item_walkie_talkie` teacher radar on mini-map, `item_energy_drink`/`item_coffee_thermos` campus sprint).
* **20 Career Endings & *Urakirja*:** Priority-evaluated at Grade 9 graduation with localized interpolated life stories (`{{finalGPA}}`, `{{bestSubject}}`, `{{worstSubject}}`, `{{timesRepeated}}`, `{{timesCaughtCheating}}`, `{{energyDrinksConsumed}}`, `{{favoriteItem}}`) saved persistently in `ils_meta_v2`.

---

## 7. Persistence, UX & Acceptance Criteria

* **Persistence:**
  * `ils_current_run_v3` (`RunState` v3): Auto-saved on every period change, room entry/exit, purchase, event, and exam completion (persisted in `localStorage` + IndexedDB backup). Reloading mid-minigame resumes safely at `PRE_MINIGAME`; reloading mid-roam resumes cleanly in `CAMPUS_ROAM` with saved position and remaining period milliseconds.
  * `ils_meta_v2` (`MetaState`): Preserved unchanged so existing players keep all unlocked *Urakirja* endings and settings.
* **Mobile Ergonomics:** Portrait `100dvh` layout (`max-width: 480px`), zero scrolling during campus roaming or minigames, `>= 44×44px` buttons, `env(safe-area-inset-top/bottom)`, WCAG AA contrast, and icons + text labels (never color alone).

### Definition of Done (v2.0 Acceptance Checklist)
- [ ] Top-down 2D Canvas campus map runs smoothly on iOS Safari and Android Chrome with conservative, clearly labeled placeholder visuals.
- [ ] Tap-to-walk and double-tap-to-sprint (A* pathfinding + stamina) navigate hallways, doorways, and courtyard cleanly without snagging on walls.
- [ ] Crossing any active doorway automatically opens `ROOM_VIEW`; exiting places the student cleanly outside with anti-bounce cooldown.
- [ ] Every grade (`1–9`) runs **5 Classes + Recess + Lunch**; manual seating selection is removed (randomized per period); missing a bell immediately escorts the student into class on the **`front` seat** with `-8 Teacher Rep`, skipped prep, and `-10%` exam timer (zero soft-locks).
- [ ] Credits can be spent any time during the school year at both the **School Kiosk (`kiosk_shop`)** and randomly spawning **Shady Student (`shady_dealer`)**, with Locker overflow for consumables.
- [ ] Recess and Lunch require moving to `recess_yard` and `cafeteria` and feature both spatial reactive events and player-caused events with patrol line-of-sight checks.
- [ ] All 9 subject minigames, 4–10 grading, *Ehdot*, 2% John Pork, 20 *Urakirja* endings, and `fi`/`en` localization pass `npm test` and `npm run build` cleanly offline.