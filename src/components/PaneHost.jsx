// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6 item 5): render every pane registered for
// one area, in order. Note: panes are read at render time; registering a
// pane after mount needs a re-render (a bus event could drive it later).

import React from 'react';

export default function PaneHost({ ide, area }) {
  const panes = ide.registries.panes.list(area);
  return panes.map((pane) => {
    const Pane = pane.component;
    return <Pane key={pane.id} />;
  });
}