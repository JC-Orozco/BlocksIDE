Juan Carlos Orozco TODO list:

Manual steps for the open Dependabot PRs (triaged 2026-12-28):
- [ ] Merge #30: @uiw/react-codemirror 4.25.14 -> 4.25.15 (patch, CI green)
- [ ] Merge #36: dev-tools group, @vitejs/plugin-react 6.3.1 -> 6.4.0 and
      vite 8.4.4 -> 8.4.5 (minor+patch, CI green; the green build proves
      the vite config keys we rely on still exist)
- [ ] Merge #34: react + react-dom 18.3.1 -> 19.3.1 (major; browser QA
      passed: app mounts, workspace + 2 blocks, zero console errors or
      exceptions in a headless-Chrome production-build run)
- [ ] Merge #35: actions group, 6 updates (CI green), then watch the first
      Pages deploy run — those actions only execute on push to master;
      rollback is a revert
- [ ] Close #33: react-split-pane 0.1.92 -> 3.3.0 (major, CI red; package
      is unmaintained — adopting 3.x is a migration project, not a bump)
- [ ] Merge the npm PRs sequentially (#30 -> #36 -> #34); comment
      `@dependabot rebase` on whichever goes stale after each merge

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

