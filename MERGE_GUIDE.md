Your manual steps now
1. ⚠️ Decision A changed by your Option 1 choice: in Settings → Pages → Source, make sure it is "Deploy from a branch" → master / root — do not switch it to "GitHub Actions" (the workflow that needed it is gone).
2. git push origin master
3. git push origin v0.4.0
4. Optional: git push origin modernization_2026 phase-2-blockly13 phase-3-libraries phase-4-hygiene
5. Verify https://jc-orozco.github.io/BlocksIDE/build/ after the push — the URL layout is unchanged, so existing bookmarks keep working. Note the push now triggers ci.yml (not the removed Pages workflow).

---

## Manual step 1 in detail: Settings → Pages → Source

Where: the repo on github.com → **Settings** tab (far right of the tab row;
requires admin rights on the repo) → left sidebar → **Pages** (under the
"General" section) → the **Build and deployment** section → the **Source**
dropdown.

The Source dropdown offers exactly two choices:

| Source option | What it does |
|---|---|
| **Deploy from a branch** | GitHub serves the raw files of the selected branch/folder as-is, rebuilding automatically on every push to that branch. |
| **GitHub Actions** | GitHub serves only what a workflow publishes via `actions/deploy-pages` (artifact contents at the site root). Nothing else is served. |

### Required values for the Option 1 path

- **Source:** `Deploy from a branch`
- **Branch:** `master`
- **Folder:** `/ (root)`

The site is almost certainly already configured this way (the pre-merge site
uses this exact flow), so this step is usually just **verify, don't change** —
if the three values match, no Save is needed.

Why this combination: with `master` + `/ (root)`, GitHub publishes the
repository's file tree verbatim. The app lives in the committed `build/`
folder, so it stays reachable at `.../BlocksIDE/build/index.html` — the same
URL as before the migration, now serving the modernized bundle.

### Do NOT set Source = "GitHub Actions"

- The workflow that could publish via Actions (`pages.yml`) was removed in the
  merge (commit `b464e2d`), so nothing would ever publish. The site would keep
  serving the last Actions artifact (stale content) or go stale permanently.
- Even if such a workflow existed, GitHub Actions serves artifact contents at
  the **site root** (`.../BlocksIDE/…`), while the bundle references
  `/BlocksIDE/build/assets/...` → every asset would 404. This URL-layout
  mismatch is exactly why the Option 1 path exists.

If you ever see Source = "GitHub Actions" in that screen, switch it back to
"Deploy from a branch" (master, `/ (root)`) and Save.

### What to expect after the push

- There is **no "Deploy GitHub Pages" Actions run to watch** anymore — that
  was the artifact flow. With branch-based source, Pages rebuilds
  automatically on the push to `master`, typically within a minute. The push
  triggers `ci.yml` (CI only); it does not affect Pages.
- Verify `https://jc-orozco.github.io/BlocksIDE/build/` with a hard refresh
  (Ctrl+F5) to bypass cached assets: the modernized app should load, and the
  browser console should show no 404s on `/BlocksIDE/build/assets/...`.
- The Settings → Pages banner should read "Your site is live at
  `https://jc-orozco.github.io/BlocksIDE/`" (the **site** root — the app is
  one folder deeper at `/build/`). If it shows a different URL, stop and
  investigate before trusting the deploy.
- Rollback anchor: the `v0.3.23-known-good` tag is untouched, so the
  pre-migration state remains recoverable.

> Note: the full operator runbook (pre-merge checklist, merge options,
> rollback procedures) was replaced by this manual-steps list in the working
> tree; it remains recoverable from git history, e.g.
> `git show 3b5e818:MERGE_GUIDE.md`.