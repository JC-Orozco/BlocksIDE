Juan Carlos Orozco WISHLIST:

- Top blocks should appear connected:
One note: your WISHLIST entry "Top blocks should appear connected" relates directly to the reorder fix I just made — I solved that by spacing blocks instead of chaining them, because structural stacking changed generated code's blank-line separators and would have rewritten many golden snapshots. If you'd like me to explore making top blocks actually connect into one stack while preserving output, say the word and I'll investigate it as its own task.

- Use a special comment to mark that the following code should be disconnected
  (otherwise top blocks are connected by default). This is the opt-out for the
  "Top blocks should appear connected" item above.

Create helper functions for readability. Ex:
function repeat(times){...}. This requires repeat(times, function(){}). Maybe change this function call so that the anonymous function gets converted to a statment input list.
Generate this call when adding a repeat block (instead of the for block)

Support modules
Support extensions

When one selects a block -> code line is selected
When one selects a part of code -> corresponding block is selected

Use a safe eval() with debug options. 

---

## Future improvement: GitHub Pages deploy strategy (note added 2026-12-24)

Current strategy (decided at the v0.4.0 merge — MIGRATION.md §8 Q5,
MERGE_GUIDE.md §1b Decision B): the built bundle is committed to `master`
as `build/`, and GitHub Pages serves it straight from the branch
("Deploy from a branch" → master → / (root)), which keeps the site at the
existing `https://jc-orozco.github.io/BlocksIDE/build/` URL.

Honest assessment: this is NOT the modern GitHub best practice. The current
recommended approach is CI artifact deploy — a GitHub Actions workflow builds
from source and publishes via `actions/deploy-pages` (Pages source =
"GitHub Actions"), with no build output committed to git. That is exactly what
the Phase-4 `pages.yml` workflow implemented before it was removed at merge
time. The branch-based flow we use is legacy, but still fully supported.

Why it is still a reasonable choice here:
- URL stability: the artifact flow serves the site at the /BlocksIDE/ root,
  which would break every existing /BlocksIDE/build/ bookmark and link.
- Zero moving parts: the site exists as long as the repo does, independent of
  CI health; rollback is just `git revert` or the `v0.3.23-known-good` tag.

What it costs:
- Repo growth: every rebuild commits a fresh ~1.9 MB hashed bundle (new
  filenames each time) and the old ones stay in history forever.
- Stale-bundle drift: if source changes without a rebuild, the site silently
  serves old code — nothing currently catches that.
- Provenance: the deployed bundle is whatever was built locally, not a
  clean-room CI build.

Future improvement options (two tiers):
1. Cheap — keep the current model: add a CI drift check that rebuilds and
   runs `git diff --exit-code build/`, failing the build when the committed
   bundle does not match source. Kills the main risk (stale bundle) without
   touching the URL or the deploy model.
2. Modern standard — move to Actions artifact deploy: restore a pages.yml-style
   workflow, flip Pages source to "GitHub Actions", re-add build/ to
   .gitignore. Requires deciding the URL layout at that time (likely moving to
   the /BlocksIDE/ root) and updating the vite `base` accordingly.

Tier-2 costs to weigh before switching (checked against GitHub docs, Dec 2026):
- Money: $0 for a public repo — standard runners and Pages builds are free and
  unlimited there. Quotas (~$12/mo compute on Free, then ~$0.006 per Linux
  minute) and the paid-plan requirement for Pages only apply if the repo is
  ever made private.
- The URL change is the real cost: artifact contents serve at the site root,
  so existing /BlocksIDE/build/ bookmarks break unless the old path is
  preserved (clumsy — it would serve the whole repo tree).
- More moving parts: the workflow file, its action versions (Dependabot helps),
  and the Pages source setting must all stay right; if one breaks, deploys
  stop silently — the site keeps serving the last successful deploy.
- Plus ~1–3 min deploy latency per push, log-reading when something fails, and
  dependence on Actions availability (the site itself stays up either way).
What you gain in return: no repo bloat, stale-bundle drift becomes
structurally impossible (CI builds from source), clean-room build provenance.
Net: Tier 1 is the smart first move — it buys the main safety win for free;
Tier 2 only pays off once repo bloat actually hurts.

Revisit triggers: if the repo visibly bloats from repeated bundle commits, or
if a stale-bundle incident ever happens.

Cross-references: MIGRATION.md §8 Q5 (the original question), MERGE_GUIDE.md
(manual steps + Pages source explanation; the full runbook lives in git
history), CHANGELOG.md [0.4.0] "Pages hosting" bullet, and the .gitignore
note about build/ being intentionally committed.