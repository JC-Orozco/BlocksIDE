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

// Assemble the classic mutable Blockly namespace.
//
// Phase-2 browser QA: with plain ESM imports, Vite resolves blockly/core to
// blockly.mjs, which re-exports only a curated list from the live UMD
// namespace; `{...core}` copies or globalThis.Blockly (which v13 pre-seeds as
// just {Msg}) detach from the object v13 internals use — svgResize then
// crashes ("undefined.options") and class extends fail (missing FieldImage).
// vite.config.mjs sets resolve.conditions=['require',...] so these imports get
// the CJS entrypoints whose module.exports IS the single mutable namespace.
import * as core from 'blockly/core';
import 'blockly/blocks';
import { javascriptGenerator } from 'blockly/javascript';
import * as enMessages from 'blockly/msg/en';
import { installAddSub } from './lib/addsub.js';
import { installGeneratorCompat } from './lib/generator-compat.js';
import biBlocks from './lib/bi_blockly/blocks/bi_blockly.js';
import biBlocksJS from './lib/bi_blockly/generators/javascript/bi_blockly.js';
import { installForkBlocks } from './lib/fork-blocks.js';

// With the require-first resolve conditions this is always the UMD module
// export; the {...core} fallback stays only as a safety net if resolution ever
// regresses to blockly.mjs.
const Blockly = core.default || { ...core };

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