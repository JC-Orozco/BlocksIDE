BlocksIDE is a project to create a complete js Blocks Development Platform

Copyright 2016 Juan Carlos Orozco

BlocksIDE was written by Juan Carlos Orozco and released under an Apache version 2 license.

Git repositories for BlocksIDE are available at

 https://github.com/JC-Orozco/BlocksIDE
 
Try me:
https://jc-orozco.github.io/BlocksIDE/
Upgraded to use current versions of libraries including Blockly.
With this upgrade the live demo works OK on Chrome, Firefox and Safari.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

 http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

Uses other open source components like Blockly and acornjs

## Dependencies

Dependabot manages updates (`.github/dependabot.yml`): monthly checks pinned
to 09:00 America/Mexico_City, a 3-day cooldown, and grouped PRs (dev tools,
react, codemirror, GitHub Actions); blockly and friends stay ungrouped so a
risky major is never hidden inside a bundle. Security updates open immediately
and are never grouped or delayed. Merging is manual triage, never without
green CI: security updates first, patches fast, minors checked against release
notes, majors read for breaking changes — a Blockly major also needs the
export/namespace hacks in vite.config.mjs re-verified and the golden snapshots
checked for drift (investigate drift; never regenerate snapshots to make tests
pass). For a temporarily broken version, close the PR or ignore just that
range; avoid permanent `ignore` blocks. `@dependabot rebase` and
`@dependabot recreate` refresh a stale PR. Repo-specific risk notes live as
comments in `.github/dependabot.yml`.
