# I Love School — Game Asset Pack

Simple 1:1 graphic assets for the 135 game ideas in `../i-love-school-135-pelikatalogi.md`.

## Art direction

Match the existing game: flat 2D vector, thick dark navy outlines (`#1E293B`), soft pastel fills, rounded shapes, no gradients, no 3D, no photorealism. Icons should feel like friendly Finnish school stickers — cute, slightly silly, and readable at 56–96 px.

**Do not include:** text, letters, numbers, logos, watermarks, UI chrome, or drop shadows.

## Format

- Square 1:1, `viewBox="0 0 512 512"`
- SVG (hand-built vector, scalable to any size)
- Centered composition with breathing room
- One clear subject per icon

> The org's image-generation spend limit was exhausted, so the first batch is hand-built SVG instead of raster AI art. SVG is also closer to the game's existing `FunnyScene` / `EnvironmentStage` artwork and is easier to edit.

## Subject palettes

| Subject | Background | Accent colours |
| --- | --- | --- |
| Matematiikka | `#FFE5E5` peach | `#2563EB`, `#F59E0B`, `#15803D` |
| Äidinkieli | `#FEF3C7` butter | `#2563EB`, `#B91C1C`, `#7C3AED` |
| Liikunta | `#DCFCE7` mint | `#F97316`, `#2563EB`, `#15803D` |
| Ympäristöoppi/Kuvis | `#E0F2FE` sky | `#15803D`, `#7C3AED`, `#F59E0B` |
| Kotitalous/Kemia | `#FCE7F3` pink | `#DB2777`, `#0D9488`, `#F59E0B` |

For grades 7–9, shift the background one step cooler (`#E2E8F0`, `#DBEAFE`) while keeping the same subject accents.

## File naming

`games/<catalog number>-<slug>.svg`

Examples:

- `games/001-karkkikouru.svg`
- `games/007-hyppyhalo.svg`
- `games/135-itsenainen-koti.svg`

Subject covers live in `subjects/<subject>.svg`.

Open `index.html` to preview the current batch as a contact sheet.

## Batch status

- [x] Folder structure and style guide
- [x] Grade 1 game icons (15 / 15)
- [ ] Subject covers (0 / 5)
- [ ] Grades 2–9 (0 / 120)

## Using an asset in the game

In `src/data/assets.json`, switch the entry from emoji to image:

```json
"game_karkkikouru": { "type": "image", "value": "./assets/games/001-karkkikouru.svg", "bg": "#FFE5E5" }
```

Then copy the SVG into `public/assets/games/` (or point `value` at the final public path).
