Juan Carlos Orozco TODO list:

Manual steps for the GitHub Pages artifact-deploy switch (do these AFTER you push):
- [ ] Flip the Pages source: repo Settings -> Pages -> Source -> "GitHub Actions"
      (or: gh api -X PUT repos/JC-Orozco/BlocksIDE/pages -f build_type=workflow)
- [ ] Push master, then watch the "Deploy GitHub Pages" Actions run
- [ ] Confirm the site loads at https://jc-orozco.github.io/BlocksIDE/
      (assets resolve, no 404s; the old /BlocksIDE/build/ path is gone by design)
- [ ] Optional: push the rollback tag so it exists on origin:
      git push origin pre-artifact-deploy

- CI on github fails on every push?

- ~~Clear warning on pnpm build~~ — done: the IMPORT_IS_UNDEFINED warning was a
  static-analysis false positive (blockly/core resolves to the CJS entry at
  runtime, where core.default is the live namespace); suppressed via onwarn in
  vite.config.mjs. Bundle unchanged, tests 59/59.
- Chunk-size build warning (~1.8 MB bundle, mostly Blockly): expected and
  cosmetic, not a defect. Possible fix if it becomes noise: raise
  `build.chunkSizeWarningLimit` in vite.config.mjs. (Code-splitting Blockly is
  deliberately avoided — it must stay a single mutable namespace.)

Layout:
Fix layout to avoid overflowing the full page
Add scrollbar to console1 pane

- Support comments.

- Add Load and Save

- Save last valid code before generating new blocks (maybe even several copies using diff)

Fix: Use blocks with AddSub for function calls and function definition. The same for methods.
Fix: AddSub show block name in the 0 field.
Fix: AddSub itemCount to represent the actual number of items

Is it possible to put inputs inline on a AddSub block?

Blocks pending:
comments
await (This is ES7 so not a priority for now)

bi_assignment operator change to dropdown selector

- Setup module option in acorn:
Some progress -> named export done, some other export cases are not yet handled
Done -> Import

Parenthesis (Seems to work without implementing the parenthesis block in a simple math example with + and * precedence altered)
Done -> Maps
Done -> Try-Catch
Done -> Catch
Done -> While (Until)
Done -> Switch
Done -> Arrow functions (Gets converted to anonymous function)
Done -> throw
Done -> spread ...
Done -> yield, yield*, function*
Done -> true, false
Done -> Class get, set, etc. Use named classes for constructor, and special blocks for get, set, etc.
Done -> Class extends, super, static
Done -> prototype (it is treated as a normal field maybe that is enough)
Done -> let, const. Use var block with dropdown selector
Done -> multiple variable declaration. Ex. var a=2, b, c
Done -> computed true: a[1], f1()[1]

Done -> function and generator using dropdown selector

