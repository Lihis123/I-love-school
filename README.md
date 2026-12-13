# I Love School (v1.0 MVP)

A mobile-first, 100% offline-capable Finnish *peruskoulu* (Grades 1–9) life simulation and mini-game PWA built with React, TypeScript, and Vite.

## Quick Start

```bash
npm install
npm run dev      # Local development server
npm test         # Run Vitest unit & data-integrity suites
npm run build    # Type-check + build offline PWA bundle (dist/)
```

### Arcade QA gallery (development only)

All nine subject minigames can be played directly from a hidden gallery while the
dev server is running:

```
http://localhost:5173/?arcade=1
```

Use the subject and grade buttons to jump between every year variant. The gallery
is dev-only and is not included in the production bundle.

---

## Content Expansion Guide (Zero-Code Extensions)

The game engine is architected to be **data-driven**, so adding new content rarely requires touching TypeScript or React code. Automated tests in `src/__tests__/` verify schema, asset, and localization parity automatically.

### 1. Adding a New Language (Zero Code Changes)
1. Copy `src/locales/en.json` to `src/locales/<lang>.json` (e.g. `src/locales/sv.json`).
2. Update `meta` at the top of the file:
   ```json
   "meta": {
     "code": "sv",
     "name": "Svenska",
     "decimalSeparator": ","
   }
   ```
3. Translate all strings and the `minigames.language.tier1/tier2/tier3` word banks.
4. Done! `src/engine/i18n.ts` auto-discovers every `src/locales/*.json` file, and `SettingsModal` displays it automatically. Run `npm test` to verify 100% key parity.

### 2. Adding a New Shop Item (Zero Code Changes)
1. Add an entry to `src/data/shopItems.json` using declarative modifiers (`onPurchase`, `onUse`, `passive`, `instantUse`, or `inGameAction`).
2. Add its icon entry to `src/data/assets.json` (`type: "emoji"` or `type: "image"`).
3. Add `items.<id>.name` and `items.<id>.desc` to every `src/locales/*.json` file.

### 3. Adding a New School Event (Zero Code Changes)
1. Append an event object to `src/data/events.json` with `id`, `minGrade`, `maxGrade`, `assetId`, and `choices[]` deltas.
2. Add `events.<id>.title`, `events.<id>.desc`, and matching `events.<id>.choices[]` to every `src/locales/*.json` file.

### 4. Adding a New Recess Side-Hustle (Zero Code Changes)
1. Append an entry to `src/data/hustles.json` with `minClassRep`, `baseCredits`, stat deltas, and `riskChance`.
2. Add `hustles.<id>.title`, `desc`, and `lockedDesc` to every `src/locales/*.json` file.

### 5. Adding a New Graduation Ending (Zero Code Changes)
1. Insert an ending rule into `src/data/endings.json` at the desired priority position (keeping the unconditional fallback last).
2. Add its icon to `src/data/assets.json` and `endings.<id>.{title, hint, story}` to every `src/locales/*.json` file.

### 6. Swapping Placeholder Emojis for Custom Artwork (Zero Code Changes)
Edit `src/data/assets.json` and change any entry from:
```json
"item_calculator": { "type": "emoji", "value": "🖩", "bg": "#F0F4F8" }
```
to:
```json
"item_calculator": { "type": "image", "value": "./assets/calculator.png", "bg": "#F0F4F8" }
```
`<AssetIcon />` renders an `<img>` automatically everywhere that asset ID is used.

### 7. Adding Yearly Dares, Lesson Mutators, or Seating Options (Zero Code Changes)
- **Yearly Dares:** Add an entry to `src/data/dares.json` (`condition` + `reward`) and `dares.<id>` in every `src/locales/*.json`.
- **Lesson Mutators:** Add an entry to `src/data/mutators.json` (`minGrade`, multipliers, optional bonuses) and `mutators.<id>.{title, desc}` in every `src/locales/*.json`.
- **Seating Rows:** Add or tune entries in `src/data/seating.json` and `ui.seating.<id>.{name, desc}` in every `src/locales/*.json`.

