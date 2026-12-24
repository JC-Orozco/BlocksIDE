// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { test } from 'vitest';
import App from './App';

// React 18: act() needs the test-environment flag set before it runs
// (MIGRATION.md §2.3 item 4: ReactDOM.render -> createRoot + act).
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('renders without crashing', () => {
  const div = document.createElement('div');
  // Header/Blockly1 query the live document (document.getElementById, refs that
  // read offsetHeight), so the container must be attached to the document for
  // the mount lifecycle to succeed.
  document.body.appendChild(div);
  let root;
  act(() => {
    root = createRoot(div);
    root.render(<App />);
  });
  act(() => {
    root.unmount();
  });
  document.body.removeChild(div);
});