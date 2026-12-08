// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

let Blockly;
if (typeof window !== 'undefined') {
  Blockly = require('../node_modules/node-blockly/browser-raw.js');
} else {
  Blockly = require('../node_modules/node-blockly/_blockly.js');
}
const biBlocks = require('./lib/bi_blockly/blocks/bi_blockly.js')
biBlocks(Blockly);

const blocklyJS = require('node-blockly/lib/javascript_compressed');
blocklyJS(Blockly);

const biBlocksJS = require('./lib/bi_blockly/generators/javascript/bi_blockly.js')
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

console.log("Blockly")

module.exports = Blockly;