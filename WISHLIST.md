Juan Carlos Orozco WISHLIST:

- Add a clear button to the Pane1 tab

- Detect coding patterns and use simplest block. Ex. repeat vs for. Make this configurable.

OK - Add undo - redo list. Integrate JS Editor with JS Generated. Sync blocks when we select back the Blocks pane.

OK - Add dark - light mode toggle.

Maybe move console1 as another tab after pane1. Place an AI assistant on console1 place.

Add collapse open small tabs to the console1 and pane1 panes? Recommendation

Add a block that prints (logs) to console1 (console1.log("Hello")) "Hello" is a shadow block, on Text section below print block or maybe replace print block and add an alert block.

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

Review: (Done) Use a safe eval() with debug options. 

Slow code editor response on large js code:
Maybe avoid translating on each character input when a js file is larger than a certain threshold, or use some heuristics to change the code to blocks translation on large code files.
Maybe we could use a timeout to avoid translating on each character.


---
Related to github dependabot:
Close #33: react-split-pane 0.1.92 -> 3.3.0 (major, CI red; package is unmaintained — adopting 3.x is a migration project, not a bump)