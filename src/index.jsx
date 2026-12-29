// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { createAppIDE } from './ide/app-ide.js';
import './index.css';

// Phase 0 (MODULARIZATION.md §6 item 1): the IDE instance is created before
// mount (engine + javascript target + legacy window shims) and handed to App,
// which provides it through React context and re-asserts window._BIDE.
//
// React 18: createRoot replaces ReactDOM.render (MIGRATION.md §2.3 item 1).
// The CRA service-worker registration that used to run here is intentionally
// not called: registerServiceWorker.js reads process.env (undefined under
// Vite) and Vite does not emit a service-worker.js. Whether offline support
// is wanted at all is MIGRATION.md open question Q2 (Phase 3).
const ide = createAppIDE();

createRoot(document.getElementById('root')).render(<App ide={ide} />);