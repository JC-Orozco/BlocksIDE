// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6 item 1): the IDE instance.
//
// One object replaces the old window._BIDE bootstrap. It keeps the legacy
// shape verbatim (b2c_error, code, blockly_code, code_prev, resize, console1,
// editor1, editor2, updateWorkspace) so existing callers — and window._BIDE
// itself, which installWindowShims() points at this object — keep working,
// and adds the structured API:
//
//   ide.bus          event bus (see ./bus.js for the event list)
//   ide.registries   toolbox / generators / converters / files / panes
//   ide.console      { log, clear } console API (window.console1 shims this)
//   ide.setCode()    set ide.code + emit 'code:changed'
//   ide.parseCode()  delegate to the active converter (js2blocks is an
//                    optional feature: no converter registered -> no-op)
//   ide.language     the active target's language ('javascript', ...)
//
// The instance is created before React mounts (index.jsx) and provided to the
// component tree through React context (see ./context.jsx).

import { createBus } from './bus.js';
import { createRegistries } from './registries.js';

/**
 * Create a bare IDE instance (engine only: no target, no window shims).
 */
export function createIDE() {
  const ide = {
    // --- legacy window._BIDE shape (kept verbatim for backward compat) ---
    b2c_error: false,
    code: 'var i=10',
    blockly_code: '',
    code_prev: '',
    console1: null, // legacy: console pane DOM node (was window._BIDE.console1)
    editor1: null,  // legacy: CodeMirror adapter for the JS editor
    editor2: null,  // legacy: CodeMirror adapter for the generated-code editor
    pane1: null,    // legacy: output pane DOM node (was window.pane1)
    svg1: null,     // legacy: output SVG node (was window.svg1)

    // --- structured API ---
    bus: createBus(),
    registries: createRegistries(),
    language: null,

    // Console API. window.console1 shims this object; the DOM node it writes
    // to is ide.console1 (set by the console pane on mount).
    console: {
      log(msg) {
        if (ide.console1) {
          // Append a text node, not innerHTML: logged text must render
          // literally so XML/HTML-looking messages keep their < > & instead
          // of being parsed as markup. #console1 uses white-space: pre-wrap
          // so embedded newlines and indentation survive, like the browser
          // console.
          ide.console1.appendChild(document.createTextNode(String(msg) + '\n'));
        }
      },
      clear() {
        if (ide.console1) {
          ide.console1.innerHTML = ''; // value = ''
        }
      },
    },

    // Resize callback list (legacy window._BIDE.resize).
    resize: {
      callbackList: [],
      addCallback(callback) {
        ide.resize.callbackList.push(callback);
      },
      resize() {
        ide.bus.emit('resize');
        ide.resize.callbackList.forEach(function (cb) {
          cb();
        });
      },
    },

    // Blockly workspace -> generated code (legacy window._BIDE.updateWorkspace,
    // wired as the workspace change listener in components/Blockly1.jsx).
    // The active generator's `namespace` names the Blockly slot that emits
    // code ('JavaScript' by default; a python target would name 'Python').
    // A bare IDE with no target registered falls back to 'JavaScript' too.
    updateWorkspace() {
      const Blockly = window.Blockly;
      const entry = ide.registries.generators.active;
      const namespace =
        entry && entry.namespace ? entry.namespace : 'JavaScript';
      const generator = Blockly[namespace];
      const blockly_code = generator.workspaceToCode(
        Blockly.getMainWorkspace()
      );
      ide.blockly_code = blockly_code;
      ide.bus.emit('blocks:changed', { code: blockly_code });
      try {
        ide.editor2.setValue(blockly_code);
      } catch (e) {
        // editor2 not opened yet.
      }
    },

    /** Set the editor code and announce it. */
    setCode(code) {
      ide.code = code;
      ide.bus.emit('code:changed', { code });
    },

    /**
     * Run the active source -> blocks converter (js2blocks for javascript).
     * Returns false when no converter is registered: the round trip is an
     * optional feature owned by the target, not the core.
     */
    parseCode(code) {
      const converter = ide.registries.converters.active;
      if (!converter) {
        return false;
      }
      return converter.parse(code);
    },
  };

  return ide;
}

/**
 * Register a language target with an IDE instance. A target bundles the four
 * things a language needs (MODULARIZATION.md §2):
 *
 *   { id, language,
 *     toolbox?,    // { id, order, xml } toolbox fragment
 *     generator?,  // { id, label, generator, install? }
 *     converter?,  // { id, language, parse } js2blocks-style source -> blocks
 *     files? }     // { id, extensions, accept, save, saveGenerated?, open }
 *
 * The javascript target is the reference implementation (targets/javascript.js);
 * a python target would mirror it with a python generator + python2blocks.
 */
export function registerTarget(ide, target) {
  const registries = ide.registries;
  if (target.toolbox) registries.toolbox.register(target.toolbox);
  if (target.generator) {
    registries.generators.register(target.generator);
    registries.generators.setActive(target.generator.id);
  }
  if (target.converter) {
    registries.converters.register(target.converter);
    registries.converters.setActive(target.converter.id);
  }
  if (target.files) {
    registries.files.register(target.files);
    registries.files.setActive(target.files.id);
  }
  ide.language = target.language || target.id || null;
  return ide;
}

/**
 * Point the legacy window globals at the IDE instance (MODULARIZATION.md §6
 * item 1: keep the shims during the transition). window.Blockly is assigned
 * by src/blockly.js (engine assembly) and re-asserted by App.jsx.
 */
export function installWindowShims(ide) {
  window._BIDE = ide;
  window.console1 = ide.console;
  return ide;
}