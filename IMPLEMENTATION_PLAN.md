# Implementation Plan: "I Love School" (v1.0 MVP)

> **Source Specification:** [`URS.md`](./URS.md)  
> **Target Release:** v1.0 (Mobile-first, offline-capable Finnish *peruskoulu* simulation PWA)  
> **Default Language:** Finnish (`fi`), with full drop-in multi-language parity (`en`)

---

## 1. Architecture & Resolved Technical Decisions

This implementation plan translates [`URS.md`](./URS.md) into a concrete, four-phase engineering blueprint. Where the preliminary URS left implementation choices open or had edge-case interactions, the following architectural decisions are locked in:

1. **Root-Level Repository Layout & GitHub Pages CI/CD**
   - Scaffold Vite (`package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `public/`, `src/`) directly at the repository root rather than inside a nested subfolder.
   - Configure `vite.config.ts` with `base: './'` so relative asset paths work identically on GitHub Pages subpaths (`/<repo>/`), custom domains, and local static servers.
   - Include `.github/workflows/deploy.yml` to run type-checking, Vitest unit tests, and `vite build`, deploying `dist/` automatically to GitHub Pages.

2. **Styling System: Mobile-First CSS Modules + CSS Custom Properties**
   - Use **CSS Modules** (`*.module.css`) paired with global theme tokens (`src/styles/tokens.css` and `src/styles/global.css`).
   - Drive school-phase theming via a root `data-school-phase="alakoulu" | "ylakoulu"` attribute:
     - **Grades 1–6 (*Alakoulu*):** Warm lined-notebook paper background, playful rounded cards, bright crayon accents, and encouraging sticker badges in Grades 1–3.
     - **Grades 7–9 (*Yläkoulu*):** Cool/muted graph-paper & plastic-binder palette, sharper typography, and stark *Wilma*-inspired UI framing.
   - Zero external font CDN calls (system font stacks only) to guarantee 100% offline first-load fidelity and instant rendering.

3. **Strict Localization (`fi` + Complete Playable `en`)**
   - Bundle `src/locales/fi.json` and `src/locales/en.json` statically via ES module imports so translations and language mini-game word banks work synchronously offline with zero network fetch failures.
   - Ship **complete localization parity** in both `fi.json` and `en.json` (including English spelling/grammar word banks for the Language mini-game when toggled to `en`), enforced by an automated Vitest key-parity test and zero hardcoded UI literals in `.ts`/`.tsx`.

4. **Deterministic Per-Grade Schedule & Anti-Exploit Save State**
   - When entering a grade, pre-generate the interleaved `GradeStep[]` schedule and a seeded PRNG state inside `ils_current_run_v1`.
   - Auto-save immediately after every state transition (grade start, consumable activation, cheat roll, mini-game completion, event choice, recess hustle, diploma calculation, summer school result, and shop action).
   - If the browser closes mid-mini-game, reloading resumes cleanly at the `PRE_MINIGAME` screen for that subject (preserving any already-committed consumable/cheat consequences) so 20–25s action timers never resume half-expired.

5. **Inventory, Consumable Belt & Risk Mechanics**
   - **Consumable Capacity:** Base belt holds **2 consumables** (`maxConsumables = 2`), expanding to **3 consumables** when `item_backpack` (*Katu-uskottava reppu*) is owned.
   - **Social Consumables (`item_apple`, `item_candy`):** Can be used immediately upon purchase in the Shop or from the belt during `GRADE_INTRO` / `PRE_MINIGAME`.
   - **Mini-Game Consumables (`item_energy_drink`, `item_cheat_sheet`):**
     - `item_energy_drink` activates on `PRE_MINIGAME`: grants `+25%` timer/zone boost on the upcoming mini-game, immediately applies `-1` to the current grade's Behavior modifier (preventing a last-subject-of-grade exploit), and sets `pendingSugarCrash = true` (`-15%` timer/zone penalty on the very next mini-game played).
     - `item_cheat_sheet` activates inside `MiniGameHost` via a dedicated button during gameplay: skips 1 active question/wave/item for full credit, unless the catch roll triggers (`20%` base, `35%` if `teacherRep < 30`), which revokes credit, applies `-25` Teacher Rep, increments `timesCaughtCheating`, and locks that grade's Behavior to `4`.
   - **Calculator Risk Toggle (`item_calculator`):** Owned permanently once bought; includes an ON/OFF toggle in Grades 1–4 on `PRE_MINIGAME` (Math) so players actively choose whether to risk the `25%` confiscation roll (`-15` Teacher Rep, `-1` Behavior modifier). Auto-enabled risk-free in Grades 5–9.

6. **Procedural Web Audio Synth (Zero Audio Files)**
   - Implement a tiny Web Audio API utility (`src/engine/audio.ts`) gated by `ils_meta_v1.soundEnabled` for tactile chimes (correct tap, mistake buzz, school bell, graduation fanfare) without shipping binary audio assets.

---

## 2. Project Directory Structure

```text
I-love-school/
├── .github/
│   └── workflows/
│       └── deploy.yml                # CI test + build + GitHub Pages deployment
├── public/
│   ├── icons/
│   │   ├── icon-192.svg              # Vector PWA icon (192x192)
│   │   ├── icon-512.svg              # Vector PWA icon (512x512)
│   │   └── apple-touch-icon.svg      # iOS home-screen icon
│   └── favicon.svg
├── src/
│   ├── data/
│   │   ├── assets.json               # Central emoji/image manifest (<AssetIcon />)
│   │   ├── shopItems.json            # 8 shop items, costs, types, effect configs
│   │   ├── events.json               # 40 push-pull events, grade tiers, choice deltas
│   │   └── endings.json              # 20 career endings, priority order, predicate rules
│   ├── locales/
│   │   ├── fi.json                   # Complete Finnish UI, events, endings, remarks, word banks
│   │   └── en.json                   # Complete English parity translation & EN word banks
│   ├── styles/
│   │   ├── tokens.css                # Alakoulu / Yläkoulu CSS custom properties & spacing
│   │   └── global.css                # Reset, mobile container, safe-area insets, touch rules
│   ├── engine/
│   │   ├── types.ts                  # Shared domain types (Stats, SubjectId, RunState, MetaState)
│   │   ├── prng.ts                   # Seeded deterministic RNG (Mulberry32) for testable rolls
│   │   ├── i18n.ts                   # Translation loader, t(key, vars), token interpolation
│   │   ├── storage.ts                # Versioned localStorage read/write & schema validation
│   │   ├── grading.ts                # Score->Grade (4-10), GPA, Behavior, Ehdot / Repeat logic
│   │   ├── economy.ts                # Allowance math, side-hustles, shop rotation, risk rolls
│   │   ├── schedule.ts               # Per-grade interleaved step generator & event draw
│   │   ├── endingMatcher.ts          # 3-tier priority matcher & life story token resolver
│   │   ├── gameState.ts              # Pure state machine reducer & action creators
│   │   └── audio.ts                  # Zero-asset Web Audio API synth effects
│   ├── components/
│   │   ├── AssetIcon.tsx             # Renders emoji badge or <img> from assets.json
│   │   ├── AppShell.tsx              # Portrait 480px frame, phase theme wrapper, safe areas
│   │   ├── TopHud.tsx                # Grade, Credits, Teacher Rep, Class Rep, Gear/Settings
│   │   ├── MainMenuView.tsx          # Title, New Game, Continue, Urakirja badge, Settings
│   │   ├── GradeIntroView.tsx        # Grade banner, Alakoulu/Yläkoulu phase transition, belt use
│   │   ├── PreMiniGameView.tsx       # Subject briefing, gear toggles, Energy Drink activation
│   │   ├── EventModal.tsx            # Narrative push-pull event card & outcome delta summary
│   │   ├── RecessHustleView.tsx      # Optional side-hustle selection & risk feedback
│   │   ├── DiplomaView.tsx           # End-of-grade Todistus, stickers (Gr 1-3), Päättötodistus
│   │   ├── SummerSchoolView.tsx      # Ehdot 15s challenge wrapper & "Jäit luokalle!" notice
│   │   ├── ShopView.tsx              # Koulukauppa gear & consumable store
│   │   ├── EndingView.tsx            # Graduation career reveal, life story, share button
│   │   ├── CollectionView.tsx        # Urakirja (20 endings gallery, stats, cryptic hints)
│   │   └── SettingsModal.tsx         # Language toggle (fi/en), sound toggle, run reset
│   ├── minigames/
│   │   ├── types.ts                  # MiniGameProps, MiniGameModifiers, MiniGameResult
│   │   ├── MiniGameHost.tsx          # Shared timer, pause, Mistake Shield, Cheat Sheet button
│   │   ├── MathGame.tsx              # Matematiikka (Gr 1-9 rapid equations)
│   │   ├── LanguageGame.tsx          # Äidinkieli (Gr 1-9 spelling & yhdyssanat tap/swipe)
│   │   ├── PeGame.tsx                # Liikunta (Gr 1-9 delta-time rhythm/timing bar)
│   │   ├── MemoryGame.tsx            # Ympäristöoppi/Kuvis (Gr 1-9 sequence grid + distractors)
│   │   └── HomeEcChemGame.tsx        # Kotitalous/Kemia (Gr 7-9 fast binary swipe/tap sorting)
│   ├── __tests__/
│   │   ├── grading.test.ts           # Grade mapping, GPA, Behavior, Summer School/Repeat caps
│   │   ├── economy.test.ts           # Allowance, Backpack hustle math, shop & cheat rolls
│   │   ├── endingMatcher.test.ts     # Priority rules, 20-ending reachability, interpolation
│   │   ├── gameState.test.ts         # Full Gr 1-9 reducer simulation & persistence restore
│   │   ├── i18nParity.test.ts        # Deep key parity between fi.json & en.json + token check
│   │   └── assetsIntegrity.test.ts   # Verifies every referenced asset ID exists in assets.json
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── URS.md
└── IMPLEMENTATION_PLAN.md
```

---

## 3. Core Engine & Data Specifications

### 3.1 Persistence Schema (`src/engine/storage.ts`)

Maintain two isolated, versioned `localStorage` keys with try/catch JSON parsing and schema validation:

1. **`ils_current_run_v1` (`RunState | null`)**
   - `version: 1`
   - `rngSeed: number` (advanced deterministically on every random roll)
   - `grade: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9`
   - `phase: 'GRADE_INTRO' | 'PRE_MINIGAME' | 'MINIGAME' | 'MINIGAME_RESULT' | 'SCHOOL_EVENT' | 'EVENT_OUTCOME' | 'RECESS_HUSTLE' | 'DIPLOMA' | 'SUMMER_SCHOOL' | 'HELD_BACK' | 'SHOP' | 'GRADUATION_DIPLOMA' | 'ENDING_REVEAL'`
   - `credits: number` (starts at `10`), `totalCreditsEarned: number` (starts at `0`, accumulates all positive inflows)
   - `teacherRep: number` (`0..100`, starts at `50`), `classRep: number` (`0..100`, starts at `50`)
   - `ownedGear: GearItemId[]`, `consumables: ConsumableItemId[]`, `calculatorEnabled: boolean`
   - `itemUseCounts: Record<ShopItemId, number>` (tracks purchases + uses to resolve `{{favoriteItem}}`)
   - `energyDrinkActiveNext: boolean`, `pendingSugarCrash: boolean`
   - `gradeState`:
     - `steps: GradeStep[]`, `currentStepIndex: number`
     - `subjectScores: Partial<Record<SubjectId, number>>`
     - `subjectGrades: Partial<Record<SubjectId, GradeValue>>`
     - `behaviorDelta: number`, `caughtCheating: boolean`
     - `summerSchoolSubject?: SubjectId`
   - `history`:
     - `gradeRecords: GradeRecord[]` (completed diplomas per grade)
     - `seenEventIds: string[]` (guarantees zero repeat events across the entire run)
     - `repeatedGrades: number[]` (enforces max 1 repeat per grade; `timesRepeated = repeatedGrades.length`)
     - `timesCaughtCheating: number`, `cheatSheetsUsed: number`, `energyDrinksConsumed: number`

2. **`ils_meta_v1` (`MetaState`)**
   - `version: 1`
   - `language: 'fi' | 'en'` (defaults to `'fi'`)
   - `soundEnabled: boolean` (defaults to `true`)
   - `totalRunsCompleted: number`
   - `unlockedEndings: Record<string, { unlockedAt: string; bestGPA: number; timesUnlocked: number }>`

---

### 3.2 Grading, Behavior & Failure Math (`src/engine/grading.ts`)

- **Score-to-Grade Mapping (`scoreToGrade(score: number): 4 | 5 | 6 | 7 | 8 | 9 | 10`):**
  - Clamp `Math.round(score)` to `[0, 100]`:
    - `0–24` → `4` (*Hylätty*)
    - `25–39` → `5` (*Välttävä*)
    - `40–54` → `6` (*Kohtalainen*)
    - `55–69` → `7` (*Tyydyttävä*)
    - `70–82` → `8` (*Hyvä*)
    - `83–92` → `9` (*Kiitettävä*)
    - `93–100` → `10` (*Erinomainen*)
- **Subject GPA (*Keskiarvo*):**
  - Arithmetic mean of active subject grades in that grade (`4` subjects in Gr 1–6; `5` subjects in Gr 7–9), rounded to 2 decimal places (`Number(avg.toFixed(2))`).
  - Final Graduation GPA (`finalGPA`): mean across all final per-grade subject grades from Grades 1–9 (using the passing attempt's grades if a grade was repeated).
- **Behavior Grade (*Käyttäytyminen*):**
  - `baseBehavior = Math.round(5 + (clamp(teacherRep, 0, 100) / 100) * 5)` (maps `0 → 5`, `50 → 8`, `100 → 10`).
  - `behaviorGrade = caughtCheating ? 4 : clamp(baseBehavior + behaviorDelta, 4, 10)`.
- **Summer School (*Ehdot*) & Held Back (*Jäit luokalle!*) Resolution:**
  - `failedSubjects = activeSubjects.filter(s => subjectGrades[s] === 4)`.
  - Trigger `SUMMER_SCHOOL` if `failedSubjects.length >= 3 || (behaviorGrade === 4 && gpa < 5.0)`. *(Mathematical invariant: since subject grades are integers in `4..10`, `gpa < 5.0` guarantees `failedSubjects.length >= 1`, so a failed subject always exists for the makeup test.)*
  - **Makeup Challenge:** 15-second rapid round of one deterministically chosen subject from `failedSubjects`.
    - **Pass (`score >= 25`):** Bump every `4` in `subjectGrades` to `5`, recalculate `gpa`, award Diploma Allowance, and advance to `SHOP` (or `GRADUATION_DIPLOMA` after Grade 9).
    - **Fail (`score < 25`):**
      - If `!repeatedGrades.includes(grade)`: transition to `HELD_BACK` (*"Jäit luokalle!"*), add `grade` to `repeatedGrades`, award `+10` consolation Credits, and restart `grade` with a fresh schedule.
      - If `repeatedGrades.includes(grade)` (already repeated once): enforce the URS anti-softlock cap (max 1 repeat per grade) via a humorous *"Armoviitonen!"* (Mercy Pass) teacher remark, bumping failed `4`s to `5`s and advancing.

---

### 3.3 Economy, Recess Side-Hustles & Shop (`src/engine/economy.ts`)

- **Diploma Allowance (*Todistuspalkkio*):**
  - `teacherRepBonus = Math.round(clamp(teacherRep, 0, 100) / 10)` (`0..10`).
  - `allowance = 15 + Math.round((gpa - 4) * 5) + teacherRepBonus`.
- **Recess Side-Hustles (*Välituntibisnes*):**
  - Scheduled once per grade mid-year; unlocked if `classRep >= 55` (otherwise step auto-skips silently).
  - Payouts scale by `hustleMultiplier = ownedGear.includes('item_backpack') ? 1.35 : 1.0`:
    1. `hustle_candy` (*Karkkikauppa välitunnilla*, req `classRep >= 55`): `+Math.round(15 * hustleMultiplier)` Credits, `-5` Teacher Rep.
    2. `hustle_homework` (*Kotiläksyjen myynti*, req `classRep >= 55`): `+Math.round(25 * hustleMultiplier)` Credits, `+5` Class Rep, `25%` chance of `-15` Teacher Rep.
    3. `hustle_stickers` (*Salainen tarrapörssi*, req `classRep >= 75`): `+Math.round(35 * hustleMultiplier)` Credits, `+10` Class Rep, `30%` chance of `-1` Behavior modifier.
    4. `hustle_skip` (*Normaali välitunti*): `0` Credits, no risk.
- **Shop Rotation & Item Mechanics (`src/data/shopItems.json`):**
  - Between Grades 1–8, display up to **6 items**: up to 3 unowned Permanent Gear items + 3 Consumables (or all remaining unowned gear + all 4 consumables when `<= 2` gear items remain).

| Item ID | Type | Cost | Implementation Hook |
| :--- | :--- | :---: | :--- |
| `item_calculator` | Gear | 30 | Math timer duration `× 1.30` (or +30% time). Toggleable in Gr 1–4 (`25%` roll at Math start → `-15` Teacher Rep, `-1` Behavior). Risk-free Gr 5–9. |
| `item_sneakers` | Gear | 35 | On purchase: instant `+15` Class Rep. Passive: PE target zone width `× 1.15`. |
| `item_study_guide` | Gear | 40 | On purchase: instant `-5` Class Rep. Passive: `mistakeShields = 1` per Math and Language mini-game round. |
| `item_backpack` | Gear | 35 | Passive: Recess Side-Hustle credits `× 1.35`; increases `maxConsumables` from `2` to `3`. |
| `item_energy_drink` | Consumable | 15 | Pre-game use: increments `energyDrinksConsumed`, `-1` Behavior in current grade, `+25%` timer/window boost for current mini-game, sets `pendingSugarCrash = true` (`-15%` timer/window on next mini-game). |
| `item_cheat_sheet` | Consumable | 20 | In-game use: increments `cheatSheetsUsed`. Rolls catch (`0.35` if `teacherRep < 30` else `0.20`). Uncaught: auto-completes current question/wave/item. Caught: increments `timesCaughtCheating`, sets `caughtCheating = true` (Behavior `= 4`), `-25` Teacher Rep, no question credit. |
| `item_apple` | Consumable | 15 | Instant/belt use: `+15` Teacher Rep, `-10` Class Rep. |
| `item_candy` | Consumable | 15 | Instant/belt use: `+15` Class Rep; `20%` confiscation roll → `-5` Teacher Rep. |

---

### 3.4 Complete 20 Career Endings Matrix (`src/data/endings.json` & `src/engine/endingMatcher.ts`)

Evaluated strictly top-to-bottom at Grade 9 graduation. First matching rule wins; Ending #20 is an unconditional fallback guaranteeing 100% stat-space coverage.

#### Tier 1 — Secret & Extreme Combos (Priority 1–6)
1. `ending_skatepark_legend` (*Paikallinen skeittiparkkilegenda* / *Local Skatepark Legend*): `avg.pe >= 8.5 && avg.math < 5.5 && classRep >= 80 && teacherRep < 25`
2. `ending_energy_reviewer` (*Viraali energiajuoma-arvostelija* / *Viral Energy Drink Reviewer*): `energyDrinksConsumed >= 4 && avgBehavior < 6.0`
3. `ending_con_artist` (*Ammattilobbaaja & huijari* / *Professional Con Artist / Lobbyist*): `timesCaughtCheating === 0 && cheatSheetsUsed >= 3 && classRep >= 70`
4. `ending_eternal_student` (*Ikuinen ysiluokkalainen* / *Eternal Student / 9th Grade Veteran*): `timesRepeated >= 2`
5. `ending_principal` (*Opettajan lellikistä rehtoriksi* / *Teacher's Pet Turned School Principal*): `teacherRep >= 90 && classRep < 30 && finalGPA >= 8.5`
6. `ending_crypto_hustler` (*Välituntien pöhinäyrittäjä* / *Recess Crypto Bro / Startup Hustler*): `totalCreditsEarned >= 350 && avg.math >= 6.5 && classRep >= 75`

#### Tier 2 — Subject Specialist Endings (Priority 7–12)
7. `ending_nuclear_physicist` (*Ydinvoimalan pääfyysikko* / *Nuclear Physicist*): `avg.math >= 8.5 && bestSubject === 'math' && finalGPA >= 7.5`
8. `ending_grammar_pedant` (*Menestyvä pilkunviilaaja & kirjailija* / *Bestselling Grammar Pedant*): `avg.language >= 8.5 && bestSubject === 'language'`
9. `ending_pro_athlete` (*Olympiajoukkueen penkinlämmittäjä* / *Olympic Benchwarmer / Pro Athlete*): `avg.pe >= 8.5 && bestSubject === 'pe'`
10. `ending_abstract_artist` (*Käsittämätön nykytaiteilija* / *Abstract Artist Nobody Understands*): `avg.memory >= 8.5 && bestSubject === 'memory'`
11. `ending_chaos_chef` (*Michelin-tason kaaoskokki* / *Michelin-Starred Chaos Chef*): `avg.homeEcChem >= 8.5 && bestSubject === 'homeEcChem'`
12. `ending_industrial_chemist` (*Saippuatehtaan erikoiskemisti* / *Eccentric Industrial Chemist*): `avg.homeEcChem >= 8.0 && avg.math >= 8.0 && classRep < 55`

#### Tier 3 — General GPA & Reputation Archetypes (Priority 13–20)
13. `ending_overworked_ceo` (*Loppuunpalanut pörssijohtaja* / *Overworked CEO*): `finalGPA >= 8.8 && teacherRep >= 65`
14. `ending_municipal_politician` (*Kaikkien kaveri & kunnallispoliitikko* / *Silver-Tongued Municipal Politician*): `finalGPA >= 7.5 && classRep >= 70 && teacherRep >= 60`
15. `ending_reality_tv` (*Ammattimainen tosi-TV-tähti* / *Professional Reality TV Contestant*): `classRep >= 75 && finalGPA < 7.5`
16. `ending_garage_rocker` (*Takapenkin kapinallisrokkari* / *Garage Punk Legend*): `teacherRep < 35 && avgBehavior <= 6.5`
17. `ending_cafe_owner` (*Rakastettu kulmakahvilan pitäjä* / *Beloved Local Café Owner*): `finalGPA >= 6.8 && classRep >= 55`
18. `ending_archive_curator` (*Tunnollinen arkistonhoitaja* / *Quiet Archive & Library Curator*): `finalGPA >= 6.8 && teacherRep >= 55`
19. `ending_municipal_worker` (*Rento kunnan virastotyöntekijä* / *Chill Municipal Office Worker*): `finalGPA >= 5.5`
20. `ending_lottery_winner` (*Yllättävä lottovoittaja* / *Surprise Lottery Winner*): `true` *(unconditional fallback for sub-5.5 GPA survivors)*

#### Story Interpolation Tokens
`interpolateStory(template, runSummary, locale)` replaces:
- `{{finalGPA}}` (formatted per locale, e.g., `8,25` in `fi`, `8.25` in `en`)
- `{{bestSubject}}` & `{{worstSubject}}` (localized subject names; ties broken deterministically)
- `{{timesRepeated}}`, `{{timesCaughtCheating}}`, `{{energyDrinksConsumed}}`
- `{{favoriteItem}}` (localized name of highest-count item in `itemUseCounts`, or localized fallback *"koulun pinaattiletut"* / *"cafeteria spinach pancakes"* when zero items were bought)

---

### 3.5 Low-Budget Asset Manifest (`src/data/assets.json` & `AssetIcon.tsx`)

- Schema per entry:
  ```json
  {
    "subject_math_t1": { "type": "emoji", "value": "🍎", "bg": "#FFE5E5" },
    "subject_math_t2": { "type": "emoji", "value": "📏", "bg": "#E5F0FF" },
    "subject_math_t3": { "type": "emoji", "value": "🧮", "bg": "#E8E5FF" }
  }
  ```
- `<AssetIcon id={assetId} size="sm" | "md" | "lg" | "xl" label={accessibleLabel} />`:
  - Renders a styled badge container (`background: entry.bg`) containing a centered `<span>` when `entry.type === 'emoji'`, or `<img src={entry.value} alt={label ?? ''} loading="lazy" />` when `entry.type === 'image'`.
  - Zero raw emoji literals allowed in UI components or mini-games; all icons (subjects across 3 tiers, 8 shop items, HUD stats, stickers, memory grid tiles, chemistry/kitchen items, and 20 career emblems) route exclusively through `assets.json`.

---

## 4. Mini-Games & Session Pacing Specification

### 4.1 Session Time Budget (15–20 Minute Target)
- **Grades 1–6 (6 grades):** 4 mini-games (`~22s` avg) + 2–3 events (`~15s`) + recess/diploma/shop (`~18s`) ≈ **120s (2.0 min) / grade** → `12 min`.
- **Grades 7–9 (3 grades):** 5 mini-games (`~24s` avg) + 2–3 events (`~15s`) + recess/diploma/shop (`~18s`) ≈ **145s (2.4 min) / grade** → `7.2 min`.
- **Total 9-Grade Run:** **~19 minutes** (well inside the 15–20 minute URS target).

### 4.2 Shared `MiniGameHost.tsx` Contract
- Manages:
  1. Top progress/countdown timer bar scaled by active modifiers (`timeMultiplier = 1.0 * (calculator ? 1.30 : 1) * (energyDrink ? 1.25 : 1) * (sugarCrash ? 0.85 : 1)`).
  2. Pause modal (`Pysäytä`) that freezes timers and hides active prompts/grids so pausing cannot be used to cheat memory/math questions.
  3. Active buff/debuff pills (`Mistake Shield ×1`, `ES Boost +25%`, `Sugar Crash -15%`, `Calculator`).
  4. Interactive **Use Cheat Sheet (`Lunttilappu`)** button (visible if player holds `item_cheat_sheet` and hasn't used one this round), triggering `onCheatSkip()` in the active mini-game if uncaught or displaying the caught alert if busted.
  5. Normalized `0–100` score emission + `15s` accelerated mode when `isSummerSchool === true`.

### 4.3 Per-Subject Mechanics & Grade 1–9 Scaling Curves

| Mini-Game | Base Duration | Grade 1–3 (*Alakoulu* Early, `t1`) | Grade 4–6 (*Alakoulu* Upper, `t2`) | Grade 7–9 (*Yläkoulu*, `t3`) |
| :--- | :---: | :--- | :--- | :--- |
| **`MathGame`** (*Matematiikka*) | `24s` | Single-digit `+` / `-` (`0..18`), target `6` correct, wide answer spacing. Icons: `🍎` / `🧱` | Multiplication `2..10`, exact integer `÷`, 2-digit `+/-`, target `8` correct. Icons: `📏` / `✏️` | Negatives, percentages (`10/20/25/50%`), linear equations (`ax + b = c`), target `10` correct, close distractors. Icons: `🧮` / `📈` |
| **`LanguageGame`** (*Äidinkieli*) | `22s` | Basic words & obvious typos (`tier1` bank), target `7` cards, tap **Oikein/Väärin** or swipe L/R. Icons: `🔤` | Double vowels/consonants & loanwords (`tier2` bank), target `9` cards. Icons: `📓` | *Yhdyssanat* (compound words) & tricky inflections (`tier3` bank), target `11` cards, faster per-card timeout. Icons: `📕` |
| **`PeGame`** (*Liikunta*) | `20s` | `6` reps, `32%` target zone width, steady bar speed (*Ruutuhyppely*). Icons: `👟` | `7` reps, `22%` zone width, faster speed, shifting target positions (*Polttopallo*). Icons: `🏐` | `8` reps, `14%` zone width, mid-bar speed changes & brief stutter fake-outs (*Cooperin testi*). Icons: `⏱️` |
| **`MemoryGame`** (*Ympäristöoppi / Kuvis*) | `25s` | `2×2` grid, 3 waves (`3, 3, 4` steps), `550ms` flash. Icons: `🍃`, `🖍️`, `🐞`, `🌼` | `3×3` grid, 3 waves (`4, 4, 5` steps), `420ms` flash. Icons: `🪐`, `🖌️`, `🔭`, `🌿` | `3×3` grid, 3 waves (`5, 6, 7` steps), `330ms` flash + `1` clearly marked red-dashed decoy flash to ignore. Icons: `⚛️`, `🔬`, `🧬`, `🧪` |
| **`HomeEcChemGame`** (*Kotitalous / Kemia*) | `24s` | *Locked (Grades 1–6)* | *Locked (Grades 1–6)* | **Gr 7:** `12` items, `2.2s`/item, clear Kitchen vs Lab items (`🎽`). **Gr 8:** `15` items, `1.7s`/item + tricky household chemicals (`⚗️`). **Gr 9:** `18` items, `1.35s`/item, combo multiplier streaks (`☣️`). |

---

## 5. Content Scope & Cultural Flavor

1. **40 Push-Pull School Events (`src/data/events.json` + `locales/*.json`):**
   - Exceeds the 35-event URS minimum to guarantee zero event exhaustion even if a player repeats 2 grades (`11` grade-years × up to `3` events = `33` max draws):
     - **12 Tier 1 Events (Grades 1–3):** Indoor-shoe policing (*sisäkengät*), sticker-book drama, spinach-pancake day (*pinaattilettupäivä*) queue cutting, snowy sledding hill turf war, lost mitten investigation, recorder (*nokkahuilu*) concert solo, etc.
     - **12 Tier 2 Events (Grades 4–6):** Forgotten homework collection, *polttopallo* team captain picks, woodshop/textile craft (*tekninen/tekstiilityö*) mishap, class trip (*luokkaretki*) bus back-row chaos, substitute teacher prank, *välituntipipolätkä* snowbank dispute, etc.
     - **12 Tier 3 Events (Grades 7–9):** *Wilma* notification panic, *Cooperin testi* shortcut temptation, moped/energy-drink corner hangout, *TET*-harjoittelu workplace choice, chemistry Bunsen burner dare, 9th-grade spring celebration (*kevätjuhla*) speech, etc.
     - **4 Universal / Repeat-Grade Events (Grades 1–9):** Includes 2 special events weighted when `timesRepeated >= 1` ("Senior Citizen of the Classroom" nostalgia jokes).
   - Every event provides **2–3 choices** with explicit push-pull trade-offs across `teacherRep`, `classRep`, `behaviorDelta`, and `credits`.

2. **Language Word Banks (`locales/fi.json` & `locales/en.json`):**
   - **32 entries per tier × 3 tiers = 96 entries per language** (balanced 50% correct / 50% incorrect spellings) so players rarely see repeated words in a single playthrough.

3. **Dynamic Teacher Remarks:**
   - Matrix keyed by school phase (`early_alakoulu`, `upper_alakoulu`, `ylakoulu`) × GPA bracket (`fail`, `low`, `mid`, `high`, `top`) + special overrides for `caughtCheating` and `repeatedGrade`.

---

## 6. UX, Mobile Ergonomics & PWA Requirements

- **Portrait Mobile Frame:** Fluid `100dvh` layout optimized for `375×667` through `430×932`, centered inside a `max-width: 480px` elevated card frame on desktop viewports.
- **Touch & Gesture Polish:**
  - Minimum `44×44px` hit areas on all controls; mini-game action buttons `>= 56px` tall.
  - Global `touch-action: manipulation` to eliminate double-tap zoom delay; `user-select: none` and `-webkit-touch-callout: none` inside mini-game arenas.
  - `requestAnimationFrame` delta-time normalization in `PeGame` and `HomeEcChemGame` so gameplay speed is identical across 60Hz and 120Hz displays.
- **iOS & Android PWA Readiness:**
  - `index.html` includes `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">`, `<meta name="apple-mobile-web-app-capable" content="yes">`, `<meta name="apple-mobile-web-app-status-bar-style" content="default">`, and `<link rel="apple-touch-icon" ...>`.
  - Layout respects `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)`.
  - `vite-plugin-pwa` configured with `registerType: 'autoUpdate'` and Workbox precaching for `**/*.{js,css,html,json,svg,png,webmanifest}`.
- **Accessibility:**
  - WCAG AA contrast (`>= 4.5:1`) in both *Alakoulu* and *Yläkoulu* palettes.
  - Every stat change, correct/wrong flash, and sorting bin pairs a distinct icon + text label alongside color.

---

## 7. Phased Implementation Roadmap

### Phase 1 — Foundation, Shell, Localization & Core State
**Goal:** Bootable, installable, offline-capable PWA shell with theme switching, asset manifest rendering, i18n, and persistent Main Menu / HUD / Settings flows.

- [ ] **1.1 Project Scaffolding:** Initialize `package.json`, `tsconfig.json` (`strict: true`), `vite.config.ts` (`base: './'`, `@vitejs/plugin-react`, `vite-plugin-pwa`), Vitest config, and `.github/workflows/deploy.yml`.
- [ ] **1.2 PWA Icons & HTML Shell:** Create vector icons in `public/icons/`, configure `manifest.webmanifest`, and add mobile/iOS PWA meta tags in `index.html`.
- [ ] **1.3 Theme & Global CSS:** Build `src/styles/tokens.css` (*Alakoulu* vs *Yläkoulu* CSS variables) and `src/styles/global.css` (portrait container, safe-area padding, touch ergonomics).
- [ ] **1.4 Asset Manifest & `<AssetIcon />`:** Populate `src/data/assets.json` with all required emoji entries and build `src/components/AssetIcon.tsx` supporting seamless `"emoji"` and `"image"` rendering.
- [ ] **1.5 Localization Engine:** Implement `src/engine/i18n.ts` (`t(key, vars)`, locale context hook) and scaffold `src/locales/fi.json` and `src/locales/en.json` UI namespaces.
- [ ] **1.6 Storage & State Skeleton:** Implement `src/engine/prng.ts`, `src/engine/storage.ts` (`ils_current_run_v1`, `ils_meta_v1`), `src/engine/audio.ts`, and core `RunState` / `MetaState` reducer in `src/engine/gameState.ts`.
- [ ] **1.7 Shell UI Components:** Build `AppShell.tsx`, `TopHud.tsx`, `MainMenuView.tsx`, `GradeIntroView.tsx`, and `SettingsModal.tsx` (instant `fi`/`en` switch, sound toggle, reset confirmation).
- **Phase 1 Verification Gate:** `npm run build` succeeds; language toggle switches all visible UI text live with zero hardcoded strings; refreshing mid-session restores `ils_current_run_v1` and `ils_meta_v1`.

---

### Phase 2 — Mini-Game Host & All 5 Touch Mini-Games
**Goal:** All 5 portrait mini-games playable with smooth Grade 1–9 difficulty scaling, Grade 7 unlock for *Kotitalous/Kemia*, and full item modifier hooks.

- [ ] **2.1 Shared `MiniGameHost.tsx`:** Implement countdown timer bar, pause modal (hiding playfield), active boost badges, Mistake Shield consumption feedback, Cheat Sheet skip button, and `15s` Summer School mode.
- [ ] **2.2 `MathGame.tsx` (*Matematiikka*):** Equation generator for Gr 1–2 (`+/-`), Gr 3–5 (`×/÷`), Gr 6–7 (negatives/%), and Gr 8–9 (`ax + b = c`), 4 large answer buttons, Mistake Shield & Calculator hooks.
- [ ] **2.3 `LanguageGame.tsx` (*Äidinkieli*):** Author `96` Finnish and `96` English tiered word-bank entries in `fi.json` / `en.json`; build swipe/tap **Oikein / Väärin** card UI with Mistake Shield hook.
- [ ] **2.4 `PeGame.tsx` (*Liikunta*):** Build `requestAnimationFrame` delta-time timing bar with Gr 1–3 steady zones, Gr 4–6 shifting faster zones, Gr 7–9 *Cooperin testi* speed shifts/fake-outs, and Sneakers `+15%` zone modifier.
- [ ] **2.5 `MemoryGame.tsx` (*Ympäristöoppi / Kuvis*):** Build `2×2` (Gr 1–3) and `3×3` (Gr 4–6, Gr 7–9) sequence flash grid with Gr 7–9 decoy flash distractors.
- [ ] **2.6 `HomeEcChemGame.tsx` (*Kotitalous / Kemia*):** Build Gr 7–9 fast binary tap/swipe sorter with Kitchen vs Lab item streams, combo multipliers, and urgent per-item timers.
- [ ] **2.7 `PreMiniGameView.tsx`:** Build pre-class briefing card with Calculator toggle (Gr 1–4 risk warning) and Energy Drink activation button.
- **Phase 2 Verification Gate:** Every mini-game outputs accurate `0–100` scores across Grades 1, 5, and 9, handles touch/click with `>= 44×44px` hit targets, and properly applies Calculator, Sneakers, Study Guide, Energy Drink, Sugar Crash, and Cheat Sheet hooks.

---

### Phase 3 — School Year Loop, Events, Diplomas, Economy & Shop
**Goal:** Complete playable loop from Grade 1 through Grade 9 including interleaved events, recess economy, diplomas, Summer School / repeating grades, and the between-grade shop.

- [ ] **3.1 Schedule & Grading Engines:** Implement `src/engine/schedule.ts` (interleaving 4 or 5 subjects + 2–3 non-repeating events + conditional Recess Hustle) and `src/engine/grading.ts` (4–10 mapping, GPA, Behavior, Summer School & 1-repeat cap).
- [ ] **3.2 Economy & Shop Engine:** Implement `src/engine/economy.ts` and `src/data/shopItems.json` covering Diploma Allowance, Recess Side-Hustles (with Backpack `1.35×` payout), shop item rotation, belt slot limits, and risk rolls.
- [ ] **3.3 40 Push-Pull Events:** Author `src/data/events.json` and full localized texts in `fi.json` and `en.json` across Tier 1 (Gr 1–3), Tier 2 (Gr 4–6), Tier 3 (Gr 7–9), and Universal/Repeat pools; build `EventModal.tsx`.
- [ ] **3.4 Recess Hustle UI:** Build `RecessHustleView.tsx` showing unlocked hustles (`classRep >= 55` and `>= 75`), risk odds, Backpack bonus indicator, and outcome toast.
- [ ] **3.5 Diplomas & Summer School UI:** Build `DiplomaView.tsx` (Gr 1–3 stickers, Gr 4–6 clean card, Gr 7–9 formal *Yläkoulu* card + localized teacher remarks) and `SummerSchoolView.tsx` (`Ehdot` 15s makeup flow + `"Jäit luokalle!"` notice).
- [ ] **3.6 Between-Grade Shop UI:** Build `ShopView.tsx` (*Koulukauppa*) with permanent gear ownership badges, consumable belt slots (`2` / `3`), instant social item triggers, and Grade 7 *Yläkoulu* transition celebration.
- **Phase 3 Verification Gate:** Full Grade 1 → Grade 9 loop executes end-to-end; failing 3+ subjects triggers *Ehdot*; failing *Ehdot* repeats the grade once with `+10` Credits and never soft-locks on a second failure; Grade 7 switches theme to *Yläkoulu* and adds the 5th subject.

---

### Phase 4 — Graduation Endings, *Urakirja*, Testing & Release Verification
**Goal:** Complete all 20 career endings, personalized graduation stories, persistent *Urakirja* gallery, automated test suites, and verified offline GitHub Pages production bundle.

- [ ] **4.1 20 Endings & Story Engine:** Populate `src/data/endings.json`, implement `src/engine/endingMatcher.ts` with token interpolation (`{{finalGPA}}`, `{{bestSubject}}`, `{{worstSubject}}`, `{{timesRepeated}}`, `{{timesCaughtCheating}}`, `{{energyDrinksConsumed}}`, `{{favoriteItem}}`), and author all 20 stories + cryptic hints in `fi.json` and `en.json`.
- [ ] **4.2 Graduation & *Urakirja* UI:** Build cumulative `Päättötodistus` mode in `DiplomaView.tsx`, `EndingView.tsx` (career reveal, interpolated story, Web Share / copy-summary card), and `CollectionView.tsx` (`X / 20` progress, unlock date, best GPA, locked hints).
- [ ] **4.3 Automated Test Suite (`Vitest`):**
  - `grading.test.ts`: Boundary tests for all 7 grade brackets (`0, 24, 25, 39, ..., 93, 100`), Behavior clamping & cheating override (`= 4`), Summer School triggers, and 1-repeat-per-grade cap.
  - `economy.test.ts`: Allowance math, Backpack `1.35×` rounding, Cheat Sheet `20%` vs `35%` thresholds, Calculator Gr 1–4 vs Gr 5–9 risk, and Sugar Crash state transitions.
  - `endingMatcher.test.ts`: Priority ordering tests, explicit fixture test reaching **every single one of the 20 endings**, 10,000-run Monte Carlo fuzz test confirming zero unmatched profiles, and token interpolation tests.
  - `i18nParity.test.ts`: Recursive key-equality check between `fi.json` and `en.json`, `{{token}}` placeholder parity, word-bank schema validation, and source-tree scan asserting zero hardcoded Finnish characters/strings in `src/**/*.{ts,tsx}`.
  - `assetsIntegrity.test.ts`: Verifies every `assetId` referenced across `shopItems.json`, `events.json`, `endings.json`, and subject tiers exists in `assets.json` and renders both `"emoji"` and `"image"` modes in `<AssetIcon />`.
  - `gameState.test.ts`: Full simulated Grade 1 → Grade 9 playthrough + `localStorage` serialize/deserialize round-trip verification.
- [ ] **4.4 Offline & Production Build Verification:** Run `npm test`, `npm run build`, serve `dist/` locally on a subpath to verify `base: './'`, confirm service worker precache manifest covers 100% of assets, and verify playthrough timing (`15–20 min`) with zero console errors.

---

## 8. Definition of Done (Acceptance Checklist)

- [ ] Full Grade 1 through Grade 9 playthrough completes cleanly in **15–20 minutes** with zero runtime or console errors.
- [ ] All **5 mini-games** operate smoothly via touch (mobile) and pointer (desktop) with `>= 44×44px` hit areas and clear difficulty progression from Grade 1 to Grade 9.
- [ ] Entering **Grade 7** visibly switches to the *Yläkoulu* theme palette and unlocks *Kotitalous / Kemia* as the 5th subject.
- [ ] All **8 shop items** modify gameplay and stats accurately as specified (including Calculator Gr 1–4 confiscation risk, Study Guide mistake shield, Backpack slot + hustle boost, Energy Drink boost + Sugar Crash, and Cheat Sheet catch consequences).
- [ ] **Summer School (*Ehdot*)** and **Held Back (*Jäit luokalle!*)** work without ever soft-locking a run (capped at 1 repeat per grade).
- [ ] **Graduation** evaluates all **20 career endings** in strict priority order, renders a personalized multi-paragraph story using run tokens, and persists unlocked endings to ***Urakirja*** (`ils_meta_v1`).
- [ ] Toggling language (`fi` ↔ `en`) updates 100% of UI text, events, items, endings, and Language mini-game word banks without code changes; zero hardcoded UI strings exist in `.ts`/`.tsx`.
- [ ] Zero external raster images or backend requests exist; every visual icon routes through `src/data/assets.json` via `<AssetIcon />`.
- [ ] Production build (`npm run build`) outputs relative paths (`base: './'`), passes all Vitest suites, installs cleanly as a mobile PWA on iOS Safari & Android Chrome, and runs **100% offline** after initial load.
