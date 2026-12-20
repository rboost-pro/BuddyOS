// BuddyOS central personality themes (Phase 3): JARVIS (retained), ULTRON (charcoal + amber/orange),
// FRIDAY (refined ice-blue/cyan). One definition drives the LED palette, the CSS variables shared by the
// overlay cards and the panel, and the canvas glass palette via Roamie.onTheme hooks. JARVIS values are
// the originals, unchanged; switching back restores them exactly.
(() => {
  const R = window.Roamie ??= {};
  const THEMES = {
    jarvis: {
      pal: [[4, 16, 18], [14, 92, 96], [40, 196, 184], [120, 255, 226], [230, 255, 250]],
      accent: '#78ffe2', hot: '#e6fffa', mid: '#28c4b8', deep: '#0e5c60', edge: 'rgba(3,39,34,0.6)',
      glass: 'rgba(6,22,24,0.94)', text: '#dcfff6', dim: '#8ab8b0',
      ink: '#e8fffa', ink2: '#b4d8d1', ink3: '#8ab8b0', line: '#1d4a48', lineHi: '#2f7c74', lineHot: '#4fbfa9',
      bg: '#051214', panel: '#071a1c', accentInk: '#032722',
    },
    ultron: {
      pal: [[12, 9, 7], [52, 28, 10], [138, 64, 14], [242, 132, 32], [255, 230, 196]],
      accent: '#ff8f2a', hot: '#ffe9c9', mid: '#e06a12', deep: '#571f06', edge: 'rgba(74,36,8,0.65)',
      glass: 'rgba(18,12,8,0.95)', text: '#ffe9d6', dim: '#c8a184',
      ink: '#fff3e4', ink2: '#ecc7a4', ink3: '#bb9068', line: '#4a2c14', lineHi: '#8a4a1a', lineHot: '#c96a1e',
      bg: '#0c0805', panel: '#140d08', accentInk: '#2a1200',
    },
    friday: {
      pal: [[5, 13, 22], [13, 52, 86], [24, 118, 172], [102, 196, 255], [230, 245, 255]],
      accent: '#66c4ff', hot: '#e6f5ff', mid: '#3d9be9', deep: '#164a73', edge: 'rgba(10,38,62,0.6)',
      glass: 'rgba(6,16,28,0.94)', text: '#e3f2ff', dim: '#93b8d4',
      ink: '#eaf6ff', ink2: '#bcdcf5', ink3: '#87abc6', line: '#1d4562', lineHi: '#2e6ea3', lineHot: '#5facdf',
      bg: '#050d16', panel: '#081726', accentInk: '#04263f',
    },
  };
  R.THEMES = THEMES;
  R.__themeHooks = R.__themeHooks ?? [];
  R.onTheme = (fn) => { R.__themeHooks.push(fn); fn(R.THEMES[R.themeName] ?? THEMES.jarvis); };
  R.applyTheme = (raw) => {
    const name = raw === 'ultron' || raw === 'ultren' ? 'ultron' : raw === 'friday' ? 'friday' : 'jarvis';
    R.themeName = name;
    const t = THEMES[name];
    R.THEME = t;
    if (typeof document !== 'undefined' && document.documentElement) {
      const root = document.documentElement;
      root.dataset.personality = name;
      const set = (k, v) => root.style.setProperty(k, v);
      set('--accent', t.accent); set('--accent-hi', t.hot); set('--accent-lo', t.mid); set('--accent-ink', t.accentInk);
      set('--ink', t.ink); set('--ink-2', t.ink2); set('--ink-3', t.ink3);
      set('--line', t.line); set('--line-hi', t.lineHi); set('--line-hot', t.lineHot);
      set('--bg', t.bg); set('--panel', t.panel);
    }
    for (const fn of R.__themeHooks) { try { fn(t); } catch {} }
    return t;
  };
  R.themeName = 'jarvis';
  R.THEME = THEMES.jarvis;
})();
