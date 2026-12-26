Juan Carlos Orozco TODO list:

- Clear warning on pnpm build

- Delete the merged local branches (top-blocks-connected, fix-indirect-eval) once
  their work is confirmed on the remote.

- Post-merge cleanup (hold until you push and confirm the Pages site): trim
  MERGE_GUIDE.md and delete the old local phase branches (modernization_2026,
  phase-2-blockly13, phase-3-libraries, phase-4-hygiene, pr-25).

- ~~This code when pressing "SYNC: JS Editor <- JS Generated" button reverses the order of var statements~~ — fixed in phase-4-hygiene. Root cause: walk1 stamped consecutive top-level blocks only 10px apart while a rendered block is ~40-50px tall, so in a live WorkspaceSvg they overlapped and Blockly's collision re-layout flipped their position-sort order (headless bare Workspace applies x/y verbatim, which is why tests never caught it). Fix: top-level y stride widened to 200px (STMT_STRIDE) so tops can never overlap; order/content unchanged, all snapshots byte-identical. Pinned by test/order.test.js.
  (Original repro:)
var i = 10
var b = 20
for( let index = 0; (index < 5); index++ ){
  console1.log(index)
}

- Guide document to merge Migration into master — done: see [MERGE_GUIDE.md](MERGE_GUIDE.md).
  (Key manual gates it captures: set Pages source = "GitHub Actions" and reconcile the
  vite `base` asset path before pushing, since Phase 4 stopped committing build/.)

- Step by step to push all to github

Layout:
Fix layout to avoid overflowing the full page.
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

