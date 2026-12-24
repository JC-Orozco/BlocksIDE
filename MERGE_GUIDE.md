# Merge Guide: Migration → master

This document is the operator runbook for landing the BlocksIDE modernization
(CRA → Vite → React 18 → Blockly v13 → library modernization → deploy hygiene,
see [MIGRATION.md](MIGRATION.md)) onto `master` and publishing it to GitHub Pages.

It assumes the local branch stack described below has passed browser QA and that
**nothing has been pushed yet**. Everything here is a maintainer action; no step
is automated on your behalf.

---

## 0. What you are merging (current state)

The work lives on a **linear branch stack** — each branch is a strict descendant of
the previous one, so merges resolve as fast-forwards:

```
master (2b2f0b8)
  └─ modernization_2026   (+12)   Phase 0–1  CRA→Vite, snapsvg/eve ESM shim
       └─ phase-2-blockly13 (+4)  Phase 2    Blockly v13, facade, editor caret fix
            └─ phase-3-libraries (+7) Phase 3 acorn 8, CodeMirror 6, deps
                 └─ phase-4-hygiene    Phase 4 CI/Pages/Dependabot + round-trip fixes
```

Verified relationships (re-run before merging to confirm):

```bash
git merge-base --is-ancestor master modernization_2026      # expect exit 0 (yes)
git merge-base --is-ancestor modernization_2026 phase-2-blockly13
git merge-base --is-ancestor phase-2-blockly13 phase-3-libraries
git merge-base --is-ancestor phase-3-libraries phase-4-hygiene
```

Because each tip contains all earlier commits, you can land the whole stack with a
single merge of `phase-4-hygiene`. The per-phase merges below are shown only if you
want each phase preserved as its own merge commit (recommended for history clarity).

**Known-good fallback tag:** `v0.3.23-known-good` marks the pre-migration state. If
anything goes wrong after push, the site can be restored from it.

---

## 1. Pre-merge checklist (do these FIRST)

### 1a. Full green gate on the final branch

```bash
git checkout phase-4-hygiene
pnpm install --frozen-lockfile
pnpm run build          # must succeed (~1.9 MB bundle is expected post-CM6)
pnpm vitest run         # expect all suites pass, 0 snapshot changes
```

Do **not** regenerate snapshots to make tests pass at this stage. Per
[test/README.md](test/README.md), golden/generator fixtures reproduce committed
output; drift is investigated, never papered over. (The two deliberate regenerations
during Phase 4 were audited whitespace-only diffs and are already committed.)

### 1b. Decide the GitHub Pages deploy model — REQUIRED before merge

Phase 4 stopped committing `build/` (it is now gitignored). Pages therefore can no
longer read the folder off the branch; it must come from the CI artifact workflow
([`.github/workflows/pages.yml`](.github/workflows/pages.yml)). Two consequences to
resolve now:

**Decision A — set the Pages source.** In GitHub repo UI:
`Settings → Pages → Build and deployment → Source = "GitHub Actions"`.
If you skip this, the site keeps serving the last published artifact / stale content.

**Decision B — reconcile the asset base path.** This is an open MIGRATION.md §8 item
(Q5). The current config uses:

```js
// vite.config.mjs
base: '/BlocksIDE/build/'
```

That was correct when `build/` was a committed folder served at
`.../BlocksIDE/build/index.html`. But the new workflow uploads the artifact with
`path: build`, and GitHub Pages serves an artifact's **contents at the site root**,
so a project page becomes `.../BlocksIDE/…` — the `/build/` segment disappears.
Pick ONE and verify before pushing:

- **Option 1 — keep the `/BlocksIDE/build/` URL layout (least user-visible change).**
  Do not rely on `deploy-pages`; instead publish the built folder back to a location
  where `/BlocksIDE/build/` resolves (e.g. still commit `build/`, or use a dedicated
  `gh-pages` branch). Simpler to reason about, but partially reintroduces the thing
  Phase 4 removed.

- **Option 2 — move Pages to the project root (`.../BlocksIDE/`) [matches the CI
  workflow as written].** Change the base so artifacts load correctly:
  ```js
  base: '/BlocksIDE/',
  ```
  Then rebuild and confirm `build/index.html` references `/BlocksIDE/assets/...`
  (not `/BlocksIDE/build/assets/...`). Any absolute URLs elsewhere (service worker,
  manifest href) must be updated the same way. Test locally:
  ```bash
  pnpm run build && pnpm exec vite preview
  # open http://localhost:4173/BlocksIDE/ and check console for 404s
  ```

Record which option you chose in the merge commit body and in CHANGELOG.md.

### 1c. Optional: extend CI branch watch

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) currently runs on pushes to
`master`, `phase-2-blockly13`, and `phase-3-libraries` — **not** `phase-4-hygiene`.
If you want CI on the final branch before merge, either add it to the trigger list
or open a PR so the `pull_request` trigger fires.

---

## 2. Merge the stack into master

You are working entirely locally until §4. From the repo root:

### Option M1 — single merge (fastest, one merge commit)

```bash
git checkout master
git pull --ff-only origin master           # ensure master is current
git merge --no-ff phase-4-hygiene \
  -m "Merge migration phases 0-4 into master (BlocksIDE v0.4.0)"
```

`--no-ff` forces a merge commit even though it would fast-forward, preserving the
"this is the migration merge" boundary.

### Option M2 — per-phase merges (clearer history, four merge commits)

Merge oldest-first. Each is technically a fast-forward, but `--no-ff` records the
phase boundary:

```bash
git checkout master
git pull --ff-only origin master

git merge --no-ff modernization_2026 \
  -m "Merge phase 0-1: CRA -> Vite, ESM-safe snapsvg/eve"
git merge --no-ff phase-2-blockly13 \
  -m "Merge phase 2: Blockly v13 facade + editor caret fix"
git merge --no-ff phase-3-libraries \
  -m "Merge phase 3: acorn 8, CodeMirror 6, dependency updates"
git merge --no-ff phase-4-hygiene \
  -m "Merge phase 4: CI, Pages artifact deploy, round-trip order/space fixes"
```

After M2, `git log --oneline master` shows the four merge commits stacked on top of
the linear history. Confirm no unexpected conflicts (there should be none, since the
stack is linear and master hasn't moved).

### Sanity-check the merged result

```bash
pnpm install --frozen-lockfile
pnpm run build && pnpm vitest run     # green on master exactly as on the branch
```

---

## 3. Tag the release

MIGRATION.md ground rule: tag the merge commit. A `## [0.4.0]` heading already exists
in CHANGELOG.md from Phase 4; move any remaining `[Unreleased]` bullets into it (and set
the release date) so the version section is complete, then:

```bash
# Update CHANGELOG.md: [Unreleased] -> [0.4.0] with today's date, then:
git add CHANGELOG.md
git commit -m "docs: release notes for v0.4.0"

git tag -a v0.4.0 -m "BlocksIDE v0.4.0: Vite + React 18 + Blockly v13, modernized libs, CI/Pages hygiene"
```

Keep the existing `v0.3.23-known-good` tag untouched as the rollback anchor.

---

## 4. Push (only when ready) — this publishes the site

Pushing `master` triggers `pages.yml` (`on: push: branches: [master]`) and deploys to
Pages. Nothing is live until this step.

```bash
git push origin master
git push origin v0.4.0
# optionally push the phase branches for reference / PR trails:
git push origin modernization_2026 phase-2-blockly13 phase-3-libraries phase-4-hygiene
```

Watch the deployment: repository → **Actions** → "Deploy GitHub Pages". On success it
prints the page URL. Verify in a browser:

- Open the Pages URL and confirm assets load (no `/assets/... 404`). If you chose
  Option 2 (§1b) and see 404s on `/BlocksIDE/build/assets/...`, the base path is
  still wrong — fix `vite.config.mjs`, rebuild, re-push.
- Exercise the app end-to-end against the deployed site (type code → blocks → SYNC →
  Run; drag from toolbox; save/open a file; comments inside loops stay stable).

---

## 5. Post-merge cleanup

```bash
# Local topic branches are redundant once merged:
git branch -d modernization_2026 phase-2-blockly13 phase-3-libraries phase-4-hygiene
# Remote topic branches (if pushed) can be deleted from the GitHub UI or:
git push origin --delete modernization_2026 phase-2-blockly13 phase-3-libraries phase-4-hygiene
```

Update TODO.md: mark "Guide document to merge Migration into master" done. Remaining
open MIGRATION.md §8 questions to decide later: Q2 PWA/offline?, Q3 saved-XML users
exist?, Q4 TypeScript?, Q5 URL layout (resolved by §1b Decision B above).

---

## 6. Rollback

If the deployed site regresses:

```bash
git reset --hard <previous-master-commit-before-merge>   # local
git push --force-with-lease origin master                # republish old master
```

Or restore the known-good bundle by checking out the tagged state:

```bash
git checkout v0.3.23-known-good
```

Rollback via force-push redeploys Pages automatically (push to master triggers the
workflow). Prefer reverting the merge commit (`git revert -m 1 <merge-sha>`) over
force-push if others may have pulled.

---

## Appendix: quick command sequence (happy path, Option M1 + Pages Option 2)

```bash
# 1. gate
git checkout phase-4-hygiene && pnpm install --frozen-lockfile
pnpm run build && pnpm vitest run

# 2. decide base path (edit vite.config.mjs base -> '/BlocksIDE/'), rebuild, preview-check

# 3. merge
git checkout master && git pull --ff-only origin master
git merge --no-ff phase-4-hygiene -m "Merge migration phases 0-4 into master (BlocksIDE v0.4.0)"

# 4. changelog + tag
#    CHANGELOG.md: move any leftover [Unreleased] bullets into the existing [0.4.0] section
git add CHANGELOG.md && git commit -m "docs: release notes for v0.4.0"
git tag -a v0.4.0 -m "BlocksIDE v0.4.0"

# 5. set repo Settings -> Pages -> Source = GitHub Actions, THEN push
git push origin master && git push origin v0.4.0
```
