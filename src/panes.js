// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6 item 5): the built-in panes.
//
// Panes are registered on the IDE's pane registry and rendered by the layout
// (PaneHost for the console area, the Tabs components for 'output'/'editors').
// They live here — app UI — not in the engine: the IDE core has no opinion
// about what panes exist. A pack adds one the same way, e.g. MakerSCAD:
//
//   ide.registries.panes.register({
//     id: '3d-view', area: 'output', title: '3D', order: 2,
//     component: ThreeView,
//   });
//
// register() is id-keyed (re-registration replaces), so calling this twice
// on the same instance is a safe no-op.

import ConsolePane from './components/ConsolePane.jsx';
import OutputPane1 from './components/OutputPane1.jsx';
import HelpPane from './components/HelpPane.jsx';
import Editor1 from './components/Editor1.jsx';
import Editor2 from './components/Editor2.jsx';

export function registerBuiltinPanes(ide) {
  const panes = ide.registries.panes;

  // Console area: under the blocks (was the inline div in Split1a).
  panes.register({
    id: 'console',
    area: 'console',
    title: 'console1',
    order: 0,
    component: ConsolePane,
  });

  // Output tabs (was hardcoded in Tabs1): pane1 receives what generated code
  // draws; help is a placeholder.
  panes.register({
    id: 'pane1',
    area: 'output',
    title: 'pane1',
    order: 0,
    component: OutputPane1,
  });
  panes.register({
    id: 'help',
    area: 'output',
    title: 'help',
    order: 1,
    component: HelpPane,
  });

  // Editor tabs (was hardcoded in Tabs2).
  panes.register({
    id: 'js-editor',
    area: 'editors',
    title: 'JS Editor',
    order: 0,
    component: Editor1,
  });
  panes.register({
    id: 'js-generated',
    area: 'editors',
    title: 'JS Generated',
    order: 1,
    component: Editor2,
  });

  return ide;
}