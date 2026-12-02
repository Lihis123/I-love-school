# **Preliminary (not final) User Requirements Specification (URS): "I Love School"**

**Document Purpose:** Complete functional, design, and technical specification for an AI coding agent to implement v1 (MVP) of **I Love School**—a mobile-first, offline-capable Finnish school-life simulation and mini-game collection.**Target Release:** v1.0 (Feasibility & Gameplay MVP with low-budget placeholder assets)  
**Default Language:** Finnish (fi), architected for drop-in multi-language localization (i18n).

## **1\. Product Vision & Core Constraints**

**I Love School** is a satirical, replayable mobile web game following a student from **1st grade (*1\. luokka*)** through **9th grade (*9\. luokka*)** of Finnish comprehensive school (*peruskoulu*). Players balance subject mini-games, social survival, and a recess economy to earn diplomas, build reputations, and unlock humorous post-graduation career endings.

### **Non-Negotiable Constraints**

* **Platform & Distribution:** Built as an installable **Progressive Web App (PWA)** hosted on **GitHub Pages** from a public repository. Must work on **iOS Safari** and **Android Chrome** ("Add to Home Screen") and run **100% offline** after first load or local repo download.  
* **Zero Backend:** No servers, accounts, analytics, or external API calls. All run state and meta-progression persist locally via localStorage.  
* **Low-Budget Assets (v1):** Zero generated raster images or paid asset packs. All visuals use Unicode emojis, typography, and minimal CSS/SVG shapes routed through a central assets.json manifest so real artwork can be swapped in later without modifying game code.  
* **Strict Localization (i18n):** Zero hardcoded UI text in source code. Every visible string—including events, diploma remarks, career stories, and language mini-game word banks—must load from locales/\<lang\>.json.  
* **Target Session Length:** A full 1st–9th grade playthrough should take **15–20 minutes** (\~2 minutes per grade) to encourage repeated runs and ending discovery.  
* **Tone & Humor:** Grounded Finnish school nostalgia (*Wilma*\-style remarks, *yhdyssanat*, *Cooperin testi*, *pinaattiletut*) blended with escalating satirical comedy in events and career outcomes.

## **2\. Core Game Loop & State Machine**

Each playthrough progresses sequentially from **Grade 1** to **Grade 9**.

### **Per-Grade Flow**

> 1. **Grade Intro Banner:** Displays current grade (*1\. luokka* through *9\. luokka*), school phase (*Alakoulu* Gr 1–6 vs. *Yläkoulu* Gr 7–9), active gear effects, and current stats.  
> 2. **School Year Phase (Interleaved Mini-Games & Events):**  
   * Player plays each active **Subject Mini-Game** once per grade (4 subjects in Grades 1–6; 5 subjects in Grades 7–9).  
   * **2 to 3 Narrative School Events** trigger between mini-games (push-pull reputation and behavior choices).  
   * Optional **Recess Side-Hustle** prompt (available once per grade if Class Reputation meets unlock threshold).  
> 3. **End-of-Grade Diploma (*Todistus*):**  
   * Calculates and displays numeric grades (**4–10**) for each subject and **Behavior (*Käyttäytyminen*)**, overall **GPA (*Keskiarvo*)**, and a dynamic teacher remark.  
   * Awards **Credits (*Viikkoraha*)** based on GPA and Teacher Reputation.  
   * *Summer School / Repeat Check:* Triggered only if failing criteria are met (see Section 3.3).  
> 4. **Between-Grade Shop (*Koulukauppa*):**  
   * Player spends Credits on permanent **Gear** or single-grade **Consumables/Events** (skipped after Grade 9).  
> 5. **Graduation Finale (After Grade 9 Only):**  
   * Displays the **Graduating Diploma (*Päättötodistus*)** with cumulative highlights.  
   * Evaluates full-run statistics to reveal the player's **Career Title**, **Humorous Life Story**, and unlocks the career in the persistent **Ending Collection (*Urakirja*)**.

## **3\. Core Game Mechanics**

### **3.1 Player Statistics**

| Stat | Range | Starting Value | Role |
| :---- | :---- | :---- | :---- |
| **Grade Level** | 1–9 | 1 | Controls mini-game difficulty, icons, events, and *Yläkoulu* unlock at Grade 7\. |
| **Credits (*Viikkoraha*)** | 0–∞ | 10 | Currency spent in the School Shop. |
| **Teacher Reputation (*Opettajan suosio*)** | 0–100 | 50 | Influences Behavior grade, diploma allowance bonus, cheat-detection odds, and endings. |
| **Class Reputation (*Luokan suosio*)** | 0–100 | 50 | Unlocks Recess Side-Hustles, affects social events, and influences endings. |
| **Behavior Score (*Käyttäytyminen*)** | 4–10 | Calculated per grade | Derived from Teacher Rep, event choices, and caught-cheating penalties. |

### **3.2 Grading System (*Todistus*)**

* Uses the classic Finnish **4–10 integer grading scale** (4 \= Fail / *Hylätty*, 5 \= Passable, 7 \= Satisfactory, 8 \= Good, 9 \= Very Good, 10 \= Excellent).  
* **Visual Flavor by Phase:**  
  * **Grades 1–3 (*Alakoulu* early):** Displays the 4–10 number paired with encouraging sticker emojis (e.g., star, smiley, owl).  
  * **Grades 4–6 (*Alakoulu* upper):** Clean report card layout.  
  * **Grades 7–9 (*Yläkoulu*):** Formal, slightly stark report card styling with stricter teacher comments.  
* **Mini-Game Score to Grade Mapping:** Every mini-game outputs a normalized 0–100 performance score mapped to 4–10:  
  * 0–24 → **4** \| 25–39 → **5** \| 40–54 → **6** \| 55–69 → **7** \| 70–82 → **8** \| 83–92 → **9** \| 93–100 → **10**  
* **Behavior Grade Calculation:** Base value mapped from current Teacher Reputation (0–100 scaled to 5–10), modified by grade-specific event penalties/bonuses and forced to **4** if caught cheating in that grade.

### **3.3 Failure Handling (*Ehdot* / Held Back)**

Players are never permanently soft-locked or given a run-deleting Game Over.

* **Trigger:** At the end of a grade, if the player receives **3 or more 4s** OR (Behavior \== 4 AND GPA below 5.0), they enter **Summer School (*Ehdot*)**.  
* **Resolution:** Player gets one fast 15-second makeup challenge (random mini-game from their failed subjects):  
  * **Pass:** Failed grade(s) bumped to **5**; player advances normally.  
  * **Fail:** Player receives a humorous **"Jäit luokalle\!" (Held Back)** notice, increments timesRepeated counter (capped at 1 repeat per grade so runs always progress), and replays that grade with \+10 bonus Credits. Repeating a grade unlocks special humorous lines and hidden career endings.

### **3.4 Economy (Anti-Snowball Design)**

Credits are earned via two competing paths so low-GPA or rebellious builds remain viable and fun:

> 1. **Diploma Allowance (*Todistuspalkkio*):** Paid every grade. Formula: Base (15) \+ Math.round((GPA \- 4\) \* 5\) \+ TeacherRepBonus (0 to 10).  
> 2. **Recess Side-Hustles (*Välituntibisnes*):** Available once per grade when Class Reputation is at least 55\. Examples:  
   * *Sell Candy at Recess* (Safe: \+15 Credits, \-5 Teacher Rep).  
   * *Sell Homework Answers* (Medium risk: \+25 Credits, \+5 Class Rep, 25% chance of \-15 Teacher Rep).  
   * *Run an Underground Sticker Trade* (High Class Rep at least 75: \+35 Credits, \+10 Class Rep, 30% chance of Behavior penalty).

### **3.5 Push-Pull School Events**

* **Frequency:** 2–3 unique events per grade drawn from a grade-tiered pool (minimum **35 distinct events** in v1, no repeats within a single playthrough).  
* **Design Rule:** Every event presents **2–3 choices** where improving one reputation or resource creates tension with another.  
* *Example Event:* "The teacher forgot to collect the homework."  
  * *Remind the teacher:* \+15 Teacher Rep, \-20 Class Rep, \+1 Behavior modifier.  
  * *Stay completely silent:* \+5 Class Rep, no penalty.  
  * *Crack a loud joke to change the subject:* \+15 Class Rep, \-15 Teacher Rep, \-1 Behavior modifier.

## **4\. Subjects & Mini-Games**

All mini-games must be **portrait-oriented, touch-first** (large tap/swipe targets, minimum 44x44px), last **20–30 seconds**, and reuse the same core mechanic across Grades 1–9 while scaling difficulty via speed, complexity, distractors, and tier-specific icons.

| Subject (FI / EN) | Active Grades | Core Touch Mechanic | Difficulty Scaling (Gr 1 → Gr 9\) | Visual Icon Evolution (assets.json) |
| :---- | :---- | :---- | :---- | :---- |
| **Matematiikka** (Math) | 1–9 | Rapid-fire equation \+ 4 answer buttons. | Gr 1–2: single-digit \+/- (generous timer). Gr 3–5: multiplication/division. Gr 6–7: negatives & simple percentages. Gr 8–9: simple linear equations (2x \+ 4 \= 12\) & fast timer. | Apples/blocks → Pencils/rulers → Graphs/calculators |
| **Äidinkieli** (Language) | 1–9 | Tap/swipe whether a displayed word/phrase is spelled **Correct** or **Wrong** (or pick correct spelling from 2 cards). | Gr 1–3: basic vocabulary & obvious typos. Gr 4–6: double vowels/consonants (*kuka/kukka*). Gr 7–9: Finnish compound words (*yhdyssanat*) & tricky grammar. Pulls word banks from locales/\<lang\>.json. | ABC blocks → Notebooks → Books & red pens |
| **Liikunta** (PE) | 1–9 | Moving indicator on a horizontal rhythm/timing bar; tap when inside the target zone. | Gr 1–3: wide zone, steady speed (Hopscotch/Tag). Gr 4–6: medium zone, faster pace (Dodgeball / *Polttopallo*). Gr 7–9: narrow zone, speed shifts & fake-outs (*Cooperin testi*). | Sneakers/ball → Dodgeball → Stopwatch/trophy |
| **Ympäristöoppi / Kuvis** (Science & Art) | 1–9 | Pattern & sequence memory (watch icons light up on a grid, repeat in exact order). | Gr 1–3: 2x2 grid, 3–4 steps. Gr 4–6: 3x3 grid, 4–5 steps, faster flash. Gr 7–9: 3x3 grid, 5–7 steps with brief distractor flash. | Leaves/crayons → Planets/brushes → Atoms/microscopes |
| **Kotitalous / Kemia** (Home Ec / Chem) | **7–9 Only** (*Yläkoulu* Twist) | Fast binary sorting: swipe/tap incoming items into Left or Right bin before timer runs out (e.g., *Safe vs. Explodes* or *Baking vs. Lab*). | Gr 7: moderate spawn speed, clear icons. Gr 8: faster stream \+ occasional tricky combo items. Gr 9: high-speed multi-item stream with stricter combo multipliers. | Apron/beaker → Flask/oven → Biohazard/chef hat |

## **5\. Shop System (Gear & Consumables)**

Between grades, the shop displays **4–6 available items** (permanent gear stays owned once bought; consumables can be repurchased and activated before a mini-game or grade).

| Item ID | Finnish Name (EN) | Type | Cost | Gameplay Effect & Trade-Off |
| :---- | :---- | :---- | :---- | :---- |
| item\_calculator | *Laskin* (Calculator) | Permanent Gear | 30 | Slows Math timer by 30%. **Risk:** Using it in Grades 1–4 triggers a 25% chance the teacher catches you (-15 Teacher Rep, \-1 Behavior). Legal and risk-free from Grade 5 onward. |
| item\_sneakers | *Merkkilenkkarit* (Hype Sneakers) | Permanent Gear | 35 | Permanently widens PE target zone by 15% and grants \+15 Class Rep on purchase. |
| item\_study\_guide | *Valmennuskirja* (Study Guide) | Permanent Gear | 40 | Grants 1 "mistake shield" (forgives first wrong tap) per round in Math and Language. Costs \-5 Class Rep on purchase ("nerd" tease). |
| item\_backpack | *Katu-uskottava reppu* (Cool Backpack) | Permanent Gear | 35 | Increases Recess Side-Hustle payouts by 35% and unlocks 1 extra consumable slot. |
| item\_energy\_drink | *ES-Energiajuoma* (Energy Drink) | Consumable | 15 | Slows timer / widens timing window by 25% for the **next** mini-game, followed by a "sugar crash" (-15% timer on the subsequent mini-game and \-1 Behavior modifier). |
| item\_cheat\_sheet | *Lunttilappu* (Cheat Sheet) | Consumable | 20 | Lets player skip 1 hard question/wave for automatic credit. **Risk:** 20% chance of getting caught (increased to 35% if Teacher Rep is below 30\) → instant Behavior **4** for that grade and \-25 Teacher Rep. |
| item\_apple | *Omena opettajalle* (Teacher's Apple) | Consumable | 15 | Instant \+15 Teacher Rep, \-10 Class Rep. |
| item\_candy | *Karkkipussi* (Bag of Candy) | Consumable | 15 | Instant \+15 Class Rep; 20% chance teacher confiscates it (-5 Teacher Rep). |

## **6\. Graduation Endings & Collection (*Urakirja*)**

At the end of Grade 9, the game evaluates full-run statistics (finalGPA, avgSubjectGrades, finalTeacherRep, finalClassRep, avgBehavior, timesCaughtCheating, energyDrinksConsumed, timesRepeated, totalCreditsEarned) against an ordered rule list to assign **1 of 20 Career Endings**.

### **Ending Evaluation Priority**

> 1. **Secret / Extreme Combos (Checked First):** Rewards specific weird builds.  
   * *Local Skatepark Legend:* PE avg at least 8.5, Math avg below 5.5, Class Rep at least 80, Teacher Rep below 25\.  
   * *Viral Energy Drink Reviewer:* energyDrinksConsumed at least 4, Behavior avg below 6.0.  
   * *Professional Con Artist / Lobbyist:* timesCaughtCheating \== 0 AND cheatSheetsUsed at least 3, Class Rep at least 70\.  
   * *Eternal Student / 9th Grade Veteran:* timesRepeated at least 2\.  
   * *Teacher's Pet Turned School Principal:* Teacher Rep at least 90, Class Rep below 30, finalGPA at least 8.5.  
   * *Recess Crypto Bro / Startup Hustler:* totalCreditsEarned at least 350, Math avg at least 6.5, Class Rep at least 75\.  
> 2. **Subject Specialist Endings (Checked Second):** Triggered when one subject dominates (avg at least 8.5) alongside specific social traits (e.g., *Nuclear Physicist*, *Bestselling Grammar Pedant*, *Olympic Benchwarmer / Pro Athlete*, *Abstract Artist Nobody Understands*, *Michelin-Starred Chaos Chef*).  
> 3. **General GPA & Reputation Archetypes (Fallback):** Ensures every possible stat combination maps to a funny, specific outcome (e.g., *Overworked CEO*, *Chill Municipal Office Worker*, *Beloved Local Café Owner*, *Professional Reality TV Contestant*, *Surprise Lottery Winner*).

### **Dynamic Life Story Generator**

Each ending defines a localized template in locales/\<lang\>.json supporting interpolation tokens so the 2–3 paragraph story references the player's actual run:

* Supported tokens: {{finalGPA}}, {{bestSubject}}, {{worstSubject}}, {{timesRepeated}}, {{timesCaughtCheating}}, {{energyDrinksConsumed}}, {{favoriteItem}}.  
* **Ending Collection (*Urakirja*):** Accessible from the Main Menu. Persists unlocked ending IDs in localStorage, shows progress (X / 20), displays unlock date and best GPA for unlocked endings, and shows cheeky cryptic hints for locked endings.

## **7\. Technical Architecture**

### **7.1 Recommended Tech Stack**

* **Framework:** React 18+ with TypeScript (strict mode) and Vite.  
* **Styling:** Mobile-first CSS (Tailwind CSS or CSS Modules) using CSS custom properties for school-phase themes (*Alakoulu* warm notebook palette vs. *Yläkoulu* muted/cool binder palette).  
* **PWA & Offline:** vite-plugin-pwa configured with registerType: 'autoUpdate' and Workbox precaching of all JS, CSS, HTML, and JSON files.  
* **GitHub Pages Compatibility:** vite.config.ts must set base: './' (relative asset paths) so the built dist/ folder works seamlessly on GitHub Pages subpaths *and* local static servers.  
* **Testing:** Vitest unit tests for grading formulas, economy math, ending matcher priority, and localization key parity.

### **7.2 Project Directory Structure**

Plaintext  
i-love-school/  
├── public/  
│   ├── manifest.webmanifest  
│   └── icons/                 \# Simple SVG/PNG PWA app icons (192x192, 512x512)  
├── src/  
│   ├── data/  
│   │   ├── assets.json        \# Central emoji/image asset manifest  
│   │   ├── shopItems.json     \# Item IDs, costs, mechanical modifiers  
│   │   ├── events.json        \# Event IDs, grade ranges, stat deltas  
│   │   └── endings.json       \# 20 ending IDs, priority order, stat rules  
│   ├── locales/  
│   │   ├── fi.json            \# Full Finnish UI, events, endings, & Äidinkieli word banks  
│   │   └── en.json            \# Structural English template (or full EN translation)  
│   ├── engine/  
│   │   ├── gameState.ts       \# State types, reducer, localStorage save/load  
│   │   ├── grading.ts         \# Score-to-grade (4-10), GPA, Behavior, Summer School logic  
│   │   ├── economy.ts         \# Allowance, side-hustles, shop purchases, risk rolls  
│   │   ├── endingMatcher.ts   \# Priority-ordered career evaluation & story interpolation  
│   │   └── i18n.ts            \# Lightweight translation helper t(key, vars)  
│   ├── components/  
│   │   ├── AssetIcon.tsx      \# Renders emoji or \<img\> seamlessly from assets.json  
│   │   ├── TopHud.tsx         \# Grade, Credits, Teacher Rep, Class Rep bars  
│   │   ├── DiplomaView.tsx    \# End-of-grade & graduation report card UI  
│   │   ├── EventModal.tsx     \# Push-pull choice cards  
│   │   ├── ShopView.tsx       \# Gear & consumable store  
│   │   ├── EndingView.tsx     \# Graduation job reveal, story, shareable card  
│   │   └── CollectionView.tsx \# Urakirja (unlocked/locked endings gallery)  
│   ├── minigames/  
│   │   ├── MiniGameHost.tsx   \# Shared timer, pause, active item boosts, result handoff  
│   │   ├── MathGame.tsx  
│   │   ├── LanguageGame.tsx  
│   │   ├── PeGame.tsx  
│   │   ├── MemoryGame.tsx  
│   │   └── HomeEcChemGame.tsx  
│   ├── App.tsx  
│   └── main.tsx  
├── vite.config.ts  
└── package.json

### **7.3 Low-Budget Asset Manifest Schema (src/data/assets.json)**

Every icon in the UI must be rendered through \<AssetIcon id="..."/\> reading this schema:

JSON  
{  
  "subject\_math\_t1": { "type": "emoji", "value": "🍎", "bg": "\#FFE5E5" },  
  "subject\_math\_t2": { "type": "emoji", "value": "📏", "bg": "\#E5F0FF" },  
  "subject\_math\_t3": { "type": "emoji", "value": "🧮", "bg": "\#E8E5FF" },  
  "item\_calculator": { "type": "emoji", "value": "🖩", "bg": "\#F0F4F8" },  
  "item\_energy\_drink": { "type": "emoji", "value": "⚡", "bg": "\#E6FFFA" }  
}

*Upgrade Rule:* Changing "type": "emoji" to "type": "image" and "value": "./assets/calc.png" must render an \<img\> element automatically with zero component changes.

### **7.4 Localization Schema (src/locales/fi.json)**

JSON  
{  
  "meta": { "code": "fi", "name": "Suomi" },  
  "ui": {  
    "appTitle": "I Love School",  
    "startNewGame": "Aloita 1\. luokka",  
    "continueGame": "Jatka koulua",  
    "collection": "Urakirja",  
    "credits": "Viikkoraha",  
    "teacherRep": "Opettajan suosio",  
    "classRep": "Luokan suosio"  
  },  
  "minigames": {  
    "language": {  
      "tier1": \[  
        { "word": "kissa", "isCorrect": true },  
        { "word": "kisssa", "isCorrect": false }  
      \],  
      "tier3": \[  
        { "word": "jääkaappi", "isCorrect": true },  
        { "word": "jää kaappi", "isCorrect": false }  
      \]  
    }  
  },  
  "events": {},  
  "items": {},  
  "endings": {}  
}

### **7.5 Persistence (localStorage)**

Maintain two separate versioned keys:

> 1. ils\_current\_run\_v1: Auto-saved after every mini-game, event, diploma, and shop action so closing the browser mid-grade loses zero progress.  
> 2. ils\_meta\_v1: Stores unlockedEndings\[\], totalRunsCompleted, language, and soundEnabled (optional Web Audio API synth beeps—no audio files required).

## **8\. UX & Mobile Requirements**

* **Viewport:** Designed primarily for **375x667 to 430x932 portrait mobile screens**, centered in a clean mobile-width container (max-width 480px) on desktop browsers.  
* **Touch Ergonomics:** All interactive buttons and mini-game hit areas at least 44x44px. Disable double-tap zoom (touch-action: manipulation) and accidental text selection during mini-games.  
* **iOS PWA Polish:** Include \<meta name="apple-mobile-web-app-capable" content="yes"\>, viewport-fit=cover, and CSS env(safe-area-inset-top/bottom) padding.  
* **Accessibility:** High-contrast text, color-blind-safe indicators (icons \+ labels, never color alone), and a language toggle in Settings.

## **9\. AI Implementation Plan & Acceptance Criteria**

When handing this URS to an AI developer, instruct it to build in **4 verifiable phases**:

> 1. **Phase 1 — Foundation & Shell:** Set up Vite \+ React \+ TypeScript \+ vite-plugin-pwa, i18n loader, AssetIcon manifest component, and localStorage state machine with Main Menu, HUD, and Settings.  
> 2. **Phase 2 — Mini-Games & Scaling:** Implement MiniGameHost and all 5 touch-friendly mini-games with verified Grade 1–9 difficulty scaling curves and Grade 7 unlock for *Kotitalous/Kemia*.  
> 3. **Phase 3 — Loop, Events, Economy & Shop:** Wire diplomas (4–10 grading, Behavior, Summer School/Repeat), at least 35 Finnish push-pull events, Recess Side-Hustles, and all 8 shop items with their risk/reward mechanics.  
> 4. **Phase 4 — Endings, Collection & Verification:** Implement all 20 career endings with dynamic story interpolation, the persistent *Urakirja* gallery, unit tests for core engines, and a clean production build (npm run build) verified for GitHub Pages and offline PWA caching.

### **Definition of Done (Acceptance Checklist)**

* \[ \] Full Grade 1 through Grade 9 playthrough completes cleanly in 15–20 minutes with zero console errors.  
* \[ \] All 5 mini-games work via touch on mobile and click/tap on desktop, scaling noticeably from Grade 1 to Grade 9\.  
* \[ \] Grade 7 visibly transitions to *Yläkoulu* styling and unlocks the 5th subject.  
* \[ \] Buying and using every shop item alters gameplay/stats as specified (including cheat detection and energy drink crash).  
* \[ \] Graduation displays a stat-driven career \+ personalized Finnish story and saves the unlocked ending to *Urakirja*.  
* \[ \] Switching language (e.g., fi to en) updates UI strings without code edits; zero hardcoded Finnish strings remain in .ts/.tsx files.  
* \[ \] App builds cleanly for GitHub Pages (base: './'), installs as a PWA, and plays completely offline after first load.  
* \[ \] Zero external image files are required for gameplay; every icon routes through assets.json.