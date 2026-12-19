// Phase 1 Snap.svg global shim (MIGRATION.md §4 step 6).
//
// The 2017 node-blockly bundle reads Snap from the global scope (window.Snap).
// The old webpack build supplied it through an inline loader request:
//   require('imports-loader?this=>window,fix=>module.exports=0!snapsvg/dist/snap.svg.js')
// That request string is webpack-only and cannot run under Vite. Importing the
// UMD bundle directly and assigning the global reproduces the old behavior.
// snapsvg (and imports-loader) are deleted again in Phase 2, when modern
// Blockly no longer needs Snap.svg at all.
import Snap from 'snapsvg/dist/snap.svg.js';

window.Snap = window.Snap || Snap;

export default window.Snap;