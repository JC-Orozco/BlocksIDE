// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 1 (MIGRATION.md §4 step 7): src/ is native ESM under Vite, so the old
// CommonJS require()/module.exports graph becomes static ESM imports.
// `node-blockly` ships CJS; Vite's dep-optimizer pre-bundles it and exposes
// module.exports as the default export.
//
// The old `typeof window !== 'undefined'` branch picked the Node-only build
// (_blockly.js) when no DOM existed. Nothing in this repo loads blockly.js
// outside a browser/jsdom (the Vitest suite mocks './blockly'), and Phase 2
// replaces node-blockly with modern blockly (MIGRATION.md §5), so the browser
// build is imported directly here.
import Blockly from 'node-blockly/browser-raw.js';
import biBlocks from './lib/bi_blockly/blocks/bi_blockly.js';
import blocklyJS from 'node-blockly/lib/javascript_compressed';
import biBlocksJS from './lib/bi_blockly/generators/javascript/bi_blockly.js';

biBlocks(Blockly);
blocklyJS(Blockly);
biBlocksJS(Blockly);

// Blocks in the toolbox flyout call addSelect on mouseover, and addSelect
// re-appends the block's SVG group to move it to the front. Current Chrome
// versions then send the following mousedown to the parent group instead of
// the block, so no block could be dragged out of the toolbox (issue #24).
// Flyout blocks never overlap, so there only the highlight class is needed.
if (Blockly.BlockSvg) {
  const addSelect = Blockly.BlockSvg.prototype.addSelect;
  Blockly.BlockSvg.prototype.addSelect = function() {
    if (this.isInFlyout) {
      Blockly.addClass_(this.svgGroup_, 'blocklySelected');
      return;
    }
    addSelect.call(this);
  };
}

export default Blockly;