# Project Rules (`Lihis123/I-love-school`)

## Always Push Updates
Whenever any code, data, or configuration change is completed on this project:
1. For user-facing updates, bump `"version"` in `package.json` and prepend a matching bilingual (`en` + `fi`) release entry in `src/data/patchNotes.json`.
2. Run `npm test` and `npm run build` (`tsc --noEmit && vite build`) and ensure both pass cleanly.
3. Always commit all changes and run `git push origin main` before finishing the task so CI/CD (`.github/workflows/deploy.yml`) deploys the update to GitHub Pages.
