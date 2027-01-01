// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6): the app's IDE — bare engine + the
// javascript target + the legacy window shims. index.jsx creates it before
// mount and hands it to App (which provides it through React context).

import { createIDE, registerTarget, installWindowShims } from './ide.js';
import { javascriptTarget } from './targets/javascript.js';

export function createAppIDE() {
  const ide = createIDE();
  registerTarget(ide, javascriptTarget);
  installWindowShims(ide);
  // Restore the saved theme before React mounts so the first paint already
  // matches the user's choice (default 'light').
  let saved = 'light';
  try {
    if (typeof localStorage !== 'undefined') {
      saved = localStorage.getItem('bide-theme') || 'light';
    }
  } catch (e) {
    // Storage unavailable: fall back to light.
  }
  ide.setTheme(saved === 'dark' ? 'dark' : 'light');
  return ide;
}