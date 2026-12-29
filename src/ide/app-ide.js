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
  return ide;
}