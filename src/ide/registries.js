// Copyright 2016 Juan Carlos Orozco
// Licensed under the Apache License, Version 2.0 (the "License");
// https://github.com/JC-Orozco/BlocksIDE

// Phase 0 (MODULARIZATION.md §4/§6): the IDE's extension registries.
//
// Five id-keyed registries (register() replaces an entry with the same id,
// so re-registration is a safe no-op):
//
//   toolbox    fragments { id, order = 0, xml } — merged, in order, into the
//            single <xml> toolbox passed to Blockly.inject(). The javascript
//            target registers the core fragment; packs add <category>
//            fragments with a higher order (e.g. MakerSCAD's "3D").
//   generators { id, label, namespace, install? } — code generators; the
//            active one's `namespace` names the Blockly slot that emits
//            workspaceToCode output in ide.updateWorkspace ('JavaScript' by
//            default; a python target would name 'Python'). `install(Blockly)`
//            is an optional hook that puts a non-default generator on its
//            slot (e.g. Blockly.Python = pythonGenerator); the javascript
//            generator needs none (src/blockly.js assigns Blockly.JavaScript
//            during engine assembly).
//   converters { id, language, parse } — source -> blocks converters.
//            js2blocks (src/lib/js2blocks.js) is the javascript one; a
//            python2blocks would register { id: 'python', language: 'python',
//            parse }. Optional feature: with none registered, ide.parseCode()
//            is a no-op.
//   files      { id, extensions, accept, save, saveGenerated?, open } —
//            file adapters (was: .js hardcoded in Header.jsx).
//   panes      { id, area, title, order = 0, component } — pane
//            contributions rendered by PaneHost / the Tabs components.
//            Areas in use: 'console' (under the blocks), 'output' (the
//            pane1/help tabs), 'editors' (the JS Editor/JS Generated tabs).
//            A pack can add e.g. { id: '3d-view', area: 'output',
//            title: '3D', component: ThreeView }.

function createRegistry() {
  const entries = new Map();
  return {
    register(entry) {
      if (!entry || !entry.id) {
        throw new Error('registry: entry requires an id');
      }
      entries.set(entry.id, entry);
      return entry;
    },
    get(id) {
      return entries.get(id);
    },
    has(id) {
      return entries.has(id);
    },
    list() {
      return Array.from(entries.values());
    },
    unregister(id) {
      return entries.delete(id);
    },
    clear() {
      entries.clear();
    },
  };
}

function byOrder(a, b) {
  return (a.order || 0) - (b.order || 0);
}

/**
 * Create the registry set for an IDE instance.
 */
export function createRegistries() {
  const toolbox = createRegistry();
  const generators = createRegistry();
  const converters = createRegistry();
  const files = createRegistry();
  const panes = createRegistry();

  // Active pointers for the registries that have one. The first entry
  // registered becomes active automatically; registerTarget() then pins the
  // target's entries explicitly (see ide.js).
  let activeGenerator = null;
  let activeConverter = null;
  let activeFile = null;

  return {
    toolbox: {
      register(fragment) {
        return toolbox.register(fragment);
      },
      get(id) {
        return toolbox.get(id);
      },
      list() {
        return toolbox.list().sort(byOrder);
      },
      /** The merged toolbox document handed to Blockly.inject(). */
      toXml() {
        const inner = toolbox.list().map((fragment) => fragment.xml).join('\n');
        return `<xml id="toolbox" style="display: none">\n${inner}\n</xml>`;
      },
    },
    generators: {
      register(entry) {
        const registered = generators.register(entry);
        if (!activeGenerator) activeGenerator = registered;
        return registered;
      },
      get(id) {
        return generators.get(id);
      },
      list() {
        return generators.list();
      },
      setActive(id) {
        const entry = generators.get(id);
        if (!entry) throw new Error(`generators: "${id}" is not registered`);
        activeGenerator = entry;
        // Optional hook: a generator that needs a namespace slot (e.g.
        // Blockly.Python) claims it here. The javascript generator has none.
        if (entry.install && window.Blockly) entry.install(window.Blockly);
        return entry;
      },
      get active() {
        return activeGenerator;
      },
    },
    converters: {
      register(entry) {
        const registered = converters.register(entry);
        if (!activeConverter) activeConverter = registered;
        return registered;
      },
      get(id) {
        return converters.get(id);
      },
      list() {
        return converters.list();
      },
      setActive(id) {
        const entry = converters.get(id);
        if (!entry) throw new Error(`converters: "${id}" is not registered`);
        activeConverter = entry;
        return entry;
      },
      get active() {
        return activeConverter;
      },
    },
    files: {
      register(entry) {
        const registered = files.register(entry);
        if (!activeFile) activeFile = registered;
        return registered;
      },
      get(id) {
        return files.get(id);
      },
      list() {
        return files.list();
      },
      setActive(id) {
        const entry = files.get(id);
        if (!entry) throw new Error(`files: "${id}" is not registered`);
        activeFile = entry;
        return entry;
      },
      get active() {
        return activeFile;
      },
    },
    panes: {
      register(entry) {
        return panes.register(entry);
      },
      get(id) {
        return panes.get(id);
      },
      /** Panes for one area ('console' | 'output' | 'editors'), in order. */
      list(area) {
        return panes
          .list()
          .filter((pane) => !area || pane.area === area)
          .sort(byOrder);
      },
      unregister(id) {
        return panes.unregister(id);
      },
    },
  };
}