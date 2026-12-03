# Project Rules (`Lihis123/I-love-school`)

## Always Raise Version & Push Updates
Whenever any code, data, or configuration change is completed on this project:
1. **Raise the version**: Bump `"version"` in `package.json` (and `package-lock.json`) and prepend a matching bilingual (`en` + `fi`) release entry at the top of `src/data/patchNotes.json` (`APP_VERSION` reads `PATCH_NOTES[0].version`).
2. **Verify**: Run `npm test` and `npm run build` (`tsc --noEmit && vite build`) and ensure both pass cleanly.
3. **Commit and push**: Always commit all changes (`Release vX.Y.Z: ...`) and run `git push origin main` before finishing the task so CI/CD (`.github/workflows/deploy.yml`) deploys the update to GitHub Pages.
