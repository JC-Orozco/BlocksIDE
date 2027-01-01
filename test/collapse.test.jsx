// Collapsible panels + icon toolbar: render the full app (Blockly and
// CodeMirror are stubbed by setupTests.jsx) and exercise the collapse
// toggles and the icon-only toolbar buttons. jsdom has no layout, so the
// assertions are on the classes/attributes the CSS reacts to, not geometry
// (the geometry is verified in the browser QA pass).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { act } from 'react-dom/test-utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import App from '../src/App.jsx';

// React 18+: act() needs the test-environment flag (same as App.test.jsx).
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('collapsible panes + icon toolbar', () => {
  let div;
  let root;
  beforeEach(() => {
    div = document.createElement('div');
    document.body.appendChild(div);
    act(() => {
      root = createRoot(div);
      root.render(<App />);
    });
  });
  afterEach(() => {
    act(() => {
      root.unmount();
    });
    document.body.removeChild(div);
  });

  const railBtn = (label) => div.querySelector(`[aria-label="${label} pane"]`);

  it('renders a collapse rail for each of the four panes', () => {
    const titles = Array.from(div.querySelectorAll('.bide-pane-rail .bide-pane-title')).map(
      (el) => el.textContent
    );
    expect(titles).toEqual(['Blocks', 'Console', 'Output', 'Editor']);
    const btns = div.querySelectorAll('.bide-collapse-btn');
    expect(btns.length).toBe(4);
    for (const b of btns) {
      // Native title = the hover popup; aria-label mirrors it for a11y/tests.
      expect(b.getAttribute('title')).toMatch(/^(Collapse|Expand) the .+ pane$/);
      expect(b.getAttribute('aria-label')).toMatch(/^(Collapse|Expand) .+ pane$/);
    }
  });

  it('collapses and expands the Blocks pane', () => {
    const btn = railBtn('Collapse Blocks');
    const split = btn.closest('.SplitPane');
    act(() => {
      btn.click();
    });
    expect(btn.closest('.Pane').className).toContain('bide-collapsed');
    expect(split.className).toContain('bide-has-collapsed');
    // The same node now offers the expand action (title/aria-label flip).
    expect(btn.getAttribute('aria-label')).toBe('Expand Blocks pane');
    expect(btn.getAttribute('title')).toBe('Expand the Blocks pane');
    act(() => {
      btn.click();
    });
    expect(btn.closest('.Pane').className).not.toContain('bide-collapsed');
    expect(split.className).not.toContain('bide-has-collapsed');
  });

  it('collapsing the Console pane lets Blocks fill the column', () => {
    const consoleBtn = railBtn('Collapse Console');
    const blocksBtn = railBtn('Collapse Blocks');
    act(() => {
      consoleBtn.click();
    });
    expect(consoleBtn.closest('.Pane').className).toContain('bide-collapsed');
    // Blocks (the sibling above) gets the fill class.
    expect(blocksBtn.closest('.Pane').className).toContain('bide-fill');
    act(() => {
      consoleBtn.click();
    });
    expect(blocksBtn.closest('.Pane').className).not.toContain('bide-fill');
  });

  it('collapses the Editor pane and fills with the Output tabs', () => {
    const editorBtn = railBtn('Collapse Editor');
    const outputBtn = railBtn('Collapse Output');
    act(() => {
      editorBtn.click();
    });
    expect(editorBtn.closest('.Pane').className).toContain('bide-collapsed');
    expect(outputBtn.closest('.Pane').className).toContain('bide-fill');
    act(() => {
      editorBtn.click();
    });
    expect(outputBtn.closest('.Pane').className).not.toContain('bide-fill');
  });

  it('toolbar actions are icon buttons with hover titles', () => {
    const btns = Array.from(div.querySelectorAll('.layout1-toolbar button'));
    expect(btns.map((b) => b.getAttribute('title'))).toEqual([
      'Undo (Ctrl+Z)',
      'Redo (Ctrl+Y)',
      'Run — evaluate the JS Editor code',
      expect.stringMatching(/^Switch to (dark|light) mode$/),
    ]);
    // Icon-only: no button still shows a word label.
    for (const b of btns) {
      expect(b.textContent.trim()).not.toMatch(/^(Undo|Redo|RUN|Dark|Light)$/);
    }
    const run = btns.find((b) => b.getAttribute('title').startsWith('Run'));
    expect(run.textContent).toContain('\u25B6');
  });

  it('the theme icon toggles dark mode', () => {
    const theme = Array.from(div.querySelectorAll('.layout1-toolbar button')).find((b) =>
      /Switch to (dark|light) mode/.test(b.getAttribute('title'))
    );
    const before = document.documentElement.dataset.theme;
    act(() => {
      theme.click();
    });
    expect(document.documentElement.dataset.theme).not.toBe(before);
  });
});