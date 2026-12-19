# test/ — round-trip fixtures

The `code_*.js` files here (plus `fix/`) are **input programs** for BlocksIDE's
JS-editor → Blockly-blocks path: `src/lib/js2blocks.js` parses them (acorn) and
converts the AST to Blockly workspace XML.

They are kept as the **golden-test corpus for the Phase-2 Blockly v13 port**
(see `MIGRATION.md` §5): before any Blockly changes, each fixture is run through
`parseCode` + `Blockly.JavaScript.workspaceToCode` on the *old* stack and the
whitespace-normalized output is committed as the expected result. After the port,
the same suite must reproduce those outputs.

Do not "fix" these files to match new generator output — drift between old and new
output is the signal the port must investigate.