// Dark/light theme (WISHLIST): unit tests for ide.setTheme — the attribute
// stamp, the persisted choice, the bus event, and input normalisation.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createIDE } from '../src/ide/ide.js';

function clearTheme() {
  document.documentElement.dataset.theme = '';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('bide-theme');
    }
  } catch (e) {
    // storage unavailable: nothing to clear.
  }
}

describe('dark/light theme', () => {
  let ide;
  beforeEach(() => {
    clearTheme();
    ide = createIDE();
  });
  afterEach(() => {
    clearTheme();
  });

  it('setTheme("dark") stamps the attribute, persists, and emits', () => {
    const seen = [];
    ide.bus.on('theme:changed', (p) => seen.push(p));
    const applied = ide.setTheme('dark');
    expect(applied).toBe('dark');
    expect(ide.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(seen).toEqual([{ theme: 'dark' }]);
    if (typeof localStorage !== 'undefined') {
      expect(localStorage.getItem('bide-theme')).toBe('dark');
    }
  });

  it('setTheme("light") switches back and re-emits', () => {
    const seen = [];
    ide.setTheme('dark');
    ide.bus.on('theme:changed', (p) => seen.push(p));
    ide.setTheme('light');
    expect(ide.theme).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(seen).toEqual([{ theme: 'light' }]);
  });

  it('anything other than "dark" normalises to "light"', () => {
    expect(ide.setTheme('bogus')).toBe('light');
    expect(ide.setTheme(undefined)).toBe('light');
    expect(ide.setTheme('')).toBe('light');
    expect(ide.theme).toBe('light');
  });
});