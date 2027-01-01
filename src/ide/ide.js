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
// Phase 1 (code pane integration) adds the code -> blocks propagation
// controls: ide.syncMode, ide.scheduleSync() and ide.syncBlocks().
//
// The instance is created before React mounts (index.jsx) and provided to
// the component tree through React context (see ./context.jsx).

import { createBus } from './bus.js';
import { createRegistries } from './registries.js';

// Phase 1: debounce for the 'live' code -> blocks propagation. Exported so
// the tests can advance the exact window.
export const SYNC_DEBOUNCE_MS = 300;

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

    // --- Dark/light theme (WISHLIST) ---
    // 'light' (default) or 'dark'. ide.setTheme() flips it: it stamps the
    // data-theme attribute on <html> (CSS variables react), persists the
    // choice, and emits 'theme:changed' so the editor (CodeMirror theme) and
    // the Blockly workspace (Blockly theme) re-theme themselves.
    theme: 'light',

    // --- Phase 1 (code pane integration): code -> blocks propagation ---
    // syncMode decides when typed code is pushed into blocks:
    //   'live'             schedule a parse+regenerate shortly after each
    //                      code change (debounced, SYNC_DEBOUNCE_MS);
    //   'on-blocks-select' ignore typing; the Blocks pane (Blockly1) calls
    //                      syncBlocks() when it gets focus or a click.
    // The reverse direction (blocks -> code) is always live: the workspace
    // change listener runs updateWorkspace() in both modes.
    syncMode: 'live',
    _syncTimer: null,
    // Set while loadCode() runs: the workspace change events the parse
    // triggers must not rewrite the merged code pane (the user's document
    // IS the source; only genuine block edits regenerate it).
    _parsing: false,
    // Listener-seal state (see loadCode). Blockly QUEUES workspace events
    // and flushes them on a later tick (requestAnimationFrame / setTimeout),
    // so the synchronous _parsing window above can miss the flush: the
    // deferred events reach updateWorkspace after _parsing is false and
    // stomp the document being typed. The seal removes the document-writing
    // change listener for the whole load and re-adds it once the flush
    // window has passed, so a parse can never rebuild the code pane.
    _listenerSealed: false,
    _readdPending: false,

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

    /**
     * Debounced code -> blocks propagation. No-op outside 'live' mode; the
     * mode is re-checked when the debounce fires, so switching modes while a
     * sync is pending cancels it.
     */
    scheduleSync() {
      if (ide.syncMode !== 'live') return;
      if (ide._syncTimer) clearTimeout(ide._syncTimer);
      ide._syncTimer = setTimeout(function () {
        ide._syncTimer = null;
        if (ide.syncMode === 'live') ide.syncBlocks();
      }, SYNC_DEBOUNCE_MS);
    },

    /**
     * Load `code` into the workspace and regenerate blockly_code WITHOUT
     * ever touching the code pane document — the only way source text
     * enters blocks. This is the round-trip breaker: the parse fires
     * workspace change events that Blockly delivers on a later tick, and
     * those must not run the document-writing path (updateWorkspace ->
     * editor2.setValue). So the change listener is removed for the load
     * and re-added after the deferred flush settles; _parsing guards the
     * synchronous calls inside the load. Idempotent; returns blockly_code.
     */
    loadCode(code) {
      const workspace = window.Blockly.getMainWorkspace();
      // Headless stacks (bare Workspace / test stubs) have no change-listener
      // API: fall back to the _parsing guard alone.
      const canSeal =
        typeof workspace.removeChangeListener === 'function' &&
        typeof workspace.addChangeListener === 'function';
      if (canSeal && !ide._listenerSealed) {
        workspace.removeChangeListener(ide.updateWorkspace);
        ide._listenerSealed = true;
      }
      // Undo-stack guard (Phase 2): the parse below mutates the workspace,
      // and Blockly records every mutation as an undoable event. Undoing
      // after a sync would then rewind the parse and corrupt the workspace,
      // so a load must not land on the undo stack. Events capture the
      // recordUndo flag at construction (synchronously, inside parseCode),
      // so toggling it around the parse is enough: the deferred flush only
      // dispatches events already marked non-undoable, and the user's
      // genuine undo/redo history is left untouched. Headless stacks without
      // the Events API skip the guard.
      const Events = window.Blockly.Events;
      const canGuardUndo =
        !!Events && typeof Events.setRecordUndo === 'function';
      const prevRecordUndo =
        canGuardUndo && typeof Events.getRecordUndo === 'function'
          ? Events.getRecordUndo()
          : true;
      if (canGuardUndo) Events.setRecordUndo(false);
      ide._parsing = true;
      try {
        ide.parseCode(code);
        ide.updateWorkspace();
      } finally {
        ide._parsing = false;
        if (canGuardUndo) Events.setRecordUndo(prevRecordUndo);
      }
      if (canSeal && !ide._readdPending) {
        ide._readdPending = true;
        const readd = function () {
          ide._readdPending = false;
          workspace.addChangeListener(ide.updateWorkspace);
          ide._listenerSealed = false;
        };
        // rAF covers rAF-scheduled flushes; the trailing setTimeout covers
        // setTimeout-scheduled ones. Both run after the load's events are
        // queued, and the listener stays removed until then. Loads that
        // overlap share the single pending re-add (the flags), so the
        // listener is never duplicated.
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(function () {
            setTimeout(readd, 0);
          });
        } else {
          setTimeout(readd, 0);
        }
      }
      return ide.blockly_code;
    },

    /**
     * Push the current code into blocks and regenerate (idempotent): the
     * 'on-blocks-select' path (Blockly1) and the 'live' debounce both end
     * here. Delegates to loadCode, which seals the document-writing path so
     * the round trip never rebuilds the code pane. Returns blockly_code.
     */
    syncBlocks() {
      return ide.loadCode(ide.code);
    },

    /**
     * Copy the generated buffer (blockly_code) into the JS Editor: the editor
     * shows what the blocks produce and ide.code is kept in step, so the next
     * edit builds on it. Called by blocksPaneSelected() in 'on-blocks-select'
     * mode. The buffer must be current before this runs — syncBlocks() runs
     * first, or the copy would stomp typed text with a stale regeneration.
     */
    applyGeneratedToEditor() {
      const generated = ide.blockly_code;
      ide.setCode(generated);
      if (ide.editor1) {
        try {
          ide.editor1.setValue(generated);
        } catch (e) {
          // editor not mounted yet.
        }
      }
    },

    /**
     * The user selected/focused the Blocks pane (pointerdown or focusin on
     * its container — the toolbox counts). 'on-blocks-select': push the
     * typed code into blocks first, then show what the blocks produce (the
     * chosen semantics of the mode). 'live': the debounced sync already
     * keeps editor and blocks in step, so copying the generated buffer here
     * would only stomp freshly typed (not yet parsed) code — do nothing.
     */
    blocksPaneSelected() {
      if (ide.syncMode !== 'on-blocks-select') return;
      ide.syncBlocks();
      ide.applyGeneratedToEditor();
    },

    /**
     * New program: blank the document AND the blocks. loadCode('') empties
     * the workspace through the sealed, undo-guarded path (the parse runs
     * workspace.clear() and rebuilds from empty code; the listener seal
     * keeps the deferred flush from rewriting the document), then the
     * document itself is blanked. code_prev follows, like file open.
     */
    newProgram() {
      ide.loadCode('');
      ide.setCode('');
      if (ide.editor1) {
        try {
          ide.editor1.setValue('');
        } catch (e) {
          // editor not mounted yet.
        }
      }
      ide.code_prev = '';
      ide.bus.emit('file:new');
    },

    // Blockly workspace -> generated code (legacy window._BIDE.updateWorkspace,
    // wired as the workspace change listener in components/Blockly1.jsx).
    // The active generator's `namespace` names the Blockly slot that emits
    // code ('JavaScript' by default; a python target would name 'Python').
    // A bare IDE with no target registered falls back to 'JavaScript' too.
    updateWorkspace(event) {
      // Blockly delivers UI events (theme changes, clicks, selections,
      // viewport moves) to change listeners too — queued and flushed on a
      // later tick. They are not model changes: regenerating for them would
      // rewrite the merged code pane with the round-tripped output (a theme
      // toggle used to stomp the user's document with the generated code).
      // Skip them; the legacy no-arg call still regenerates.
      if (event && event.isUiEvent) return;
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
      // Phase 1: skip the pane rewrite when the regeneration came from our
      // own parse (syncBlocks): the merged code pane must not be stomped
      // with round-tripped output while the user's document is the source.
      // Genuine block edits (drags) still regenerate it live.
      if (ide._parsing) return;
      try {
        ide.editor2.setValue(blockly_code);
        // The echo IS the editor's document now: keep ide.code (file save,
        // the RUN fallback) in step with it, or the two diverge after a
        // block edit. No scheduleSync here: blocks already match the
        // generated code by construction.
        ide.code = blockly_code;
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
     * Switch the UI theme ('light' | 'dark'; anything else normalises to
     * 'light'). Stamps data-theme on <html> so the CSS variables flip, keeps
     * the choice across reloads, and emits 'theme:changed' for the editor and
     * workspace listeners. Returns the applied theme.
     */
    setTheme(next) {
      const theme = next === 'dark' ? 'dark' : 'light';
      ide.theme = theme;
      if (typeof document !== 'undefined' && document.documentElement) {
        document.documentElement.dataset.theme = theme;
      }
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('bide-theme', theme);
        }
      } catch (e) {
        // Storage unavailable (private mode / sandbox): the theme still
        // applies for this session.
      }
      ide.bus.emit('theme:changed', { theme });
      return theme;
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
