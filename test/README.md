# test/ — round-trip fixtures and suites

The `code_*.js` files here (plus `fix/`) are **input programs** for BlocksIDE's
JS-editor → Blockly-blocks path: `src/lib/js2blocks.js` parses them (acorn) and
converts the AST to Blockly workspace XML.

They are the **golden-test corpus for the Phase-2 Blockly v13 port**
(see `MIGRATION.md` §5): `golden.test.js` runs each fixture through
`parseCode` + `Blockly.JavaScript.workspaceToCode` on the *old* stack and
commits the whitespace-normalized output as a Vitest snapshot
(`__snapshots__/golden.test.js.snap`). After the port, the same suite must
reproduce those outputs.

- `golden.test.js` — end-to-end: JS source → blocks → generated JS, per
  fixture. `fix/fix1.js` is a **known failure** of the Phase-1 stack
  (parseCode throws out of its own error path); it is characterized, not
  snapshotted — if the port changes that behavior, the test fails on purpose.
- `generators.test.js` — one small case per custom block family, asserting the
  generated JS snippet from hand-built Blockly XML (no parseCode involved).
- `helpers/blockly-stack.js` — the headless Blockly stack both suites share;
  it is the single seam to retarget in Phase 2 (MIGRATION.md §5).

Run: `pnpm test`. Regenerate snapshots deliberately: `pnpm vitest run -u
test/golden.test.js` — review the diff line by line; in CI, new or changed
snapshots fail instead of being written.

Do not "fix" these files to match new generator output — drift between old and
new output is the signal the port must investigate.