// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6 item 1): minimal event bus for the IDE
// instance. Components and packs subscribe instead of reaching for globals;
// a future MakerSCAD 3D view, for example, can react to editor activity.
//
// Events emitted by the IDE (payloads are plain objects):
//   'code:changed'   { code }        — ide.setCode() ran (editor/file load)
//   'blocks:changed' { code }        — workspace -> generated code ran
//   'resize'         undefined       — ide.resize.resize() ran
//   'file:opened'    { name }        — a file adapter opened a file
//   'file:saved'     { name, kind }  — a file adapter saved ('code'|'generated')
//   'file:new'       undefined       — ide.newProgram() blanked document + blocks
//   'theme:changed'  { theme }       — ide.setTheme() ran ('light'|'dark')
//
// Listener errors are contained: one bad subscriber never breaks the emit
// loop (logged, not thrown).

/**
 * Create an event bus.
 * @returns {{on: function(string, function): function, off: function(string, function): void, emit: function(string, *=): void}}
 */
export function createBus() {
  const listeners = new Map();

  function on(event, callback) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(callback);
    // Unsubscribe handle, so callers do not need the bus to remove listeners.
    return () => off(event, callback);
  }

  function off(event, callback) {
    const set = listeners.get(event);
    if (!set) return;
    set.delete(callback);
    if (set.size === 0) listeners.delete(event);
  }

  function emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    // Copy: a listener may (un)subscribe while the event is being delivered.
    for (const callback of Array.from(set)) {
      try {
        callback(payload);
      } catch (err) {
        console.error(`bus: listener for "${event}" failed`, err);
      }
    }
  }

  return { on, off, emit };
}