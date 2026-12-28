# Working on sijo.work

- **Publish every change automatically.** After a change: bump the version (`?v=N` in index.html + version.json), run site-qa and copy-check (HANDOVER.md §20), commit, then `git push origin main` without asking. Only stop to ask if a check fails.
- After pushing, confirm with `git ls-remote origin main` that GitHub has the new commit before saying it is live.
- Ordinary pushes only. Never force-push or rewrite history without Sijo's explicit go-ahead for that specific change.
- HANDOVER.md is the full project reference.
- Version bump also covers the `?v=N` in `styles.css` and `assistant.js` (mascot pictures) and `work/fairshare/`.
- **Build step (v250):** the page loads `desk.min.js`, `site.min.js` and `styles.min.css`. Edit the normal files (`main.js`, `os.js`, `styles.css` and so on), then run `tools/build.sh` after the version bump and before the commit. Commit the built files too.
- `sw.js` keeps every `?v=N` file on the visitor's device, so a changed file without a version bump will not reach returning visitors.
