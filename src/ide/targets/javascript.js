// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §2/§6): the JavaScript target.
//
// A target bundles everything one language needs; this is the reference
// implementation and the default. A future python target would mirror the
// shape with a python generator, a python2blocks converter and .py file
// handling — the core never imports any of it.
//
// Note on the generator: src/blockly.js assigns Blockly.JavaScript =
// javascriptGenerator during engine assembly (the bi_ generators and
// generator-compat need it in place before they run). The registry entry
// therefore only names the namespace slot ('JavaScript') that emits code;
// a non-default generator (e.g. Python) would ship an install() hook that
// puts it on its own slot (see registries.js).

import { saveAs } from 'file-saver';
import { parseCode } from '../../lib/js2blocks.js';
import { JAVASCRIPT_TOOLBOX_XML } from './javascript-toolbox.js';

export const javascriptTarget = {
  id: 'javascript',
  language: 'javascript',

  // Toolbox fragment: the core categories (Logic, Loops, Math, ... Advanced
  // js, Library). Packs register further fragments with a higher order.
  toolbox: {
    id: 'javascript-core',
    order: 0,
    xml: JAVASCRIPT_TOOLBOX_XML,
  },

  // Code generator: blocks -> JS. The generator object itself lives on
  // Blockly.JavaScript (assigned by src/blockly.js); the entry names the
  // namespace slot the IDE emits through.
  generator: {
    id: 'javascript',
    label: 'JavaScript',
    namespace: 'JavaScript',
  },

  // Source -> blocks converter: the acorn-based js2blocks round trip.
  // Optional feature: the core does not import it; this target does.
  converter: {
    id: 'javascript',
    language: 'javascript',
    parse: parseCode,
  },

  // File adapter: open/save (was hardcoded .js in Header.jsx).
  files: {
    id: 'javascript',
    extensions: ['.js'],
    accept: '.js',
    saveName: 'script1.js',
    save(ide) {
      var blob = new Blob([ide.code], {
        type: 'text/plain',
      });
      saveAs(blob, 'script1.js');
      ide.bus.emit('file:saved', { name: 'script1.js', kind: 'code' });
    },
    saveGenerated(ide) {
      var blob = new Blob([ide.blockly_code], {
        type: 'text/plain',
      });
      saveAs(blob, 'script1.js');
      ide.bus.emit('file:saved', { name: 'script1.js', kind: 'generated' });
    },
    open(ide, text, file) {
      ide.setCode(text);
      if (ide.editor1) ide.editor1.setValue(text);
      // loadCode builds blocks from the opened file without rebuilding the
      // document (the round trip would stomp the text just loaded).
      ide.loadCode(text);
      ide.code_prev = ide.code;
      ide.bus.emit('file:opened', { name: file ? file.name : null });
    },
  },
};