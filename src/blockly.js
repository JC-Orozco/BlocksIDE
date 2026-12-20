// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 2 (MIGRATION.md §3): Replace node-blockly (forked Blockly v8-era bundle)
// with official blockly@^13 (RaspberryPiFoundation/blockly v13.5.1).
//
// The old `node-blockly` was a patched fork containing ~30 custom methods
// (appendAddSub*, FieldClickImage, etc.) that don't exist in vanilla Blockly.
// This module imports the v13 core + blocks + javascript generator + English
// locale, then installs the AddSub compatibility machinery (see ./lib/addsub.js).
//
// Key changes from Phase 1:
// - Modular imports instead of CJS bundle
// - Blockly namespace assembled from v13 named exports (ESM) or CJS default
// - Blockly.Msg populated from blockly/msg/en
// - Blockly.JavaScript set from javascriptGenerator
// - AddSub machinery installed via ./lib/addsub.js
// - No addSelect patch (v13 handles flyout rendering correctly)

import * as core from 'blockly/core';
import 'blockly/blocks';
import { javascriptGenerator } from 'blockly/javascript';
import * as enMessages from 'blockly/msg/en';
import { installAddSub } from './lib/addsub.js';
import { installGeneratorCompat } from './lib/generator-compat.js';
import biBlocks from './lib/bi_blockly/blocks/bi_blockly.js';
import biBlocksJS from './lib/bi_blockly/generators/javascript/bi_blockly.js';
import { installForkBlocks } from './lib/fork-blocks.js';

// Assemble the classic mutable Blockly namespace.
// Vitest/Node resolve blockly/core -> core-node.js (CJS): namespace has `default`.
// Vite browser build resolves -> blockly.mjs (ESM): named exports, no default.
//
// In BOTH cases the facade must BE the engine's live object: v13 internals
// reach back through globalThis.Blockly (e.g. svgResize() falls back to
// getMainWorkspace(), whose workspace registry lives on the real namespace),
// so a detached {...core} copy crashes in the browser with
// "Cannot read properties of undefined (reading 'options')". Reuse/seed
// globalThis.Blockly instead of copying; blockly/blocks and blockly/msg/en
// register on the same object.
const Blockly = globalThis.Blockly || (globalThis.Blockly = { ...core });

// Set up Blockly.JavaScript from the javascript generator
Blockly.JavaScript = javascriptGenerator;

// Populate Blockly.Msg with English messages
Object.assign(Blockly.Msg, enMessages);

// Set up Blockly namespace for global access
window.Blockly = Blockly;

// Install AddSub compatibility machinery
installAddSub(Blockly);

// Install generator compatibility shims (verbatim comment emission)
installGeneratorCompat(Blockly);

// Register custom blocks
biBlocks(Blockly);
biBlocksJS(Blockly);

// Register the fork's custom "standard" blocks: the AddSub lists_create_with
// (overrides v13's standard block) and the Maps family (see ./lib/fork-blocks.js)
installForkBlocks(Blockly);

export default Blockly;