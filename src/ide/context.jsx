// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §6 item 1): React context for the IDE instance.
// Class components read it with `static contextType = IDEContext` (falling
// back to the window._BIDE shim during the transition); function components
// use the useIDE() hook.

import React, { createContext, useContext } from 'react';

export const IDEContext = createContext(null);

export function IDEProvider({ ide, children }) {
  return <IDEContext.Provider value={ide}>{children}</IDEContext.Provider>;
}

export function useIDE() {
  const ide = useContext(IDEContext);
  if (!ide) {
    throw new Error('useIDE() must be used inside an <IDEProvider>');
  }
  return ide;
}