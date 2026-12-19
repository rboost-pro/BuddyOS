// FRIDAY look: composed concentric LED wave-rings with a steady core, rippled by voice.
// Uses the same lightweight 2D LED-matrix kit as jarvis.js (zero 3D/WebGL).
(() => {
  const R = window.Roamie;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  R.friday = {
    level(st) {
      const t = st.t;
      if (st.mode === 'talk' && st.voice != null) return clamp(0.28 + st.voice * 0.88, 0, 1);
      if (st.mode === 'talk') return clamp(0.4 + 0.3 * Math.abs(Math.sin(t * 9.5)), 0, 1);
      if (st.mode === 'listen') return clamp(st.heard ?? 0.3 + 0.25 * Math.abs(Math.sin(t * 3.6)), 0, 1);
      if (st.mode === 'think') return 0.22;
      return 0.1 + 0.04 * Math.sin(t * 1.2);
    },

    body(k, cx, cy, rad, st) {
      const { put, L } = k, t = st.t, v = this.level(st);
      const sleepy = st.sleepy > 0.5;
      const breath = 1 + (sleepy ? 0.02 : 0.015) * Math.sin(t * 1.3);
      const rings = rad < 9 ? [0.48, 0.88] : [0.38, 0.66, 0.94];
      const waveAmp = st.mode === 'talk' || st.mode === 'listen' ? v * 0.14 : st.mode === 'think' ? 0.08 : 0.03;

      rings.forEach((frac, idx) => {
        const baseR = rad * frac * breath;
        const pts = Math.max(24, Math.round(baseR * 7));
        const phase = t * (st.mode === 'think' ? 2.6 : 1.4) * (idx % 2 === 0 ? 1 : -1);
        for (let i = 0; i < pts; i++) {
          const a = (i / pts) * TAU;
          const ripple = Math.sin(a * (3 + idx) + phase) * waveAmp * baseR;
          const r = baseR + ripple;
          const lv = idx === 0 ? L - 1 : idx === 1 ? 3 : 2;
          put(cx + Math.cos(a) * r, cy + Math.sin(a) * r, sleepy ? 1 : lv);
        }
      });

      // Composed central core
      const cr = Math.max(1, Math.round(rad * (sleepy ? 0.08 : 0.14 + v * 0.05)));
      const open = st.open;
      for (let y = -cr; y <= cr; y++) {
        for (let x = -cr; x <= cr; x++) {
          const d = Math.hypot(x, y / Math.max(0.25, open));
          if (d <= cr + 0.3) put(cx + x, cy + y, d < cr * 0.5 ? L : L - 1);
        }
      }

      if (st.mode === 'think') {
        for (let i = 0; i < 8; i++) {
          const a = t * 2.8 - i * 0.1;
          put(cx + Math.cos(a) * (rad + 1.5), cy + Math.sin(a) * (rad + 1.5), i < 3 ? L : 2);
        }
      }
    },

    cursor(k, cx, cy, hx, hy, st) {
      const { put, L } = k, t = st.t, v = this.level(st);
      const r = 4.2 + (st.mode === 'talk' || st.mode === 'listen' ? v * 0.9 : 0);
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * TAU + t * 0.6;
        if (i % 8 === 0) continue;
        put(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3);
      }
      put(cx, cy, L);
      const dx = cx - hx, dy = cy - hy, n = Math.hypot(dx, dy) || 1;
      for (let i = 0; i <= 2; i++) put(hx + (dx / n) * i, hy + (dy / n) * i, i === 0 ? L : L - 1);
    },

    readout(k, gx, gy, icon, a, dur, small) {
      R.jarvis?.readout(k, gx, gy, icon, a, dur, small);
    },
  };
})();
