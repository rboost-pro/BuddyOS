// ULTRON look: sharp faceted hexagonal LED core with rotating outer vertices.
// Uses the same lightweight 2D LED-matrix kit as jarvis.js (zero 3D/WebGL).
(() => {
  const R = window.Roamie;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  function seg(put, x0, y0, x1, y1, lv) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) {
      put(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, lv);
    }
  }

  R.ultron = {
    level(st) {
      const t = st.t;
      if (st.mode === 'talk' && st.voice != null) return clamp(0.32 + st.voice * 0.95, 0, 1);
      if (st.mode === 'talk') return clamp(0.5 + 0.35 * Math.abs(Math.sin(t * 13.0)), 0, 1);
      if (st.mode === 'listen') return clamp(st.heard ?? 0.35 + 0.25 * Math.abs(Math.sin(t * 4.5)), 0, 1);
      if (st.mode === 'think') return 0.3;
      return 0.14 + 0.05 * Math.sin(t * 1.8);
    },

    body(k, cx, cy, rad, st) {
      const { put, L } = k, t = st.t, v = this.level(st);
      const sleepy = st.sleepy > 0.5;
      const spin = t * (st.mode === 'think' ? 2.2 : st.mode === 'talk' ? 0.9 : 0.35);
      const outerR = rad * (1 + (st.mode === 'talk' ? v * 0.12 : 0.03));
      const innerR = outerR * 0.55;

      // Outer 6-sided faceted shell
      const outer = [];
      for (let i = 0; i < 6; i++) {
        const a = spin + (i * TAU) / 6;
        outer.push([cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR]);
      }
      for (let i = 0; i < 6; i++) {
        const [x0, y0] = outer[i];
        const [x1, y1] = outer[(i + 1) % 6];
        seg(put, x0, y0, x1, y1, sleepy ? 1 : 3);
      }

      // Inner counter-rotating diamond/triangle lattice
      const inner = [];
      for (let i = 0; i < 3; i++) {
        const a = -spin * 1.3 + (i * TAU) / 3;
        inner.push([cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR]);
      }
      for (let i = 0; i < 3; i++) {
        const [x0, y0] = inner[i];
        const [x1, y1] = inner[(i + 1) % 3];
        seg(put, x0, y0, x1, y1, L - 1);
      }

      // Sharp central node
      const cr = Math.max(1, Math.round(rad * (sleepy ? 0.08 : 0.15 + v * 0.06)));
      for (let y = -cr; y <= cr; y++) {
        for (let x = -cr; x <= cr; x++) {
          if (Math.abs(x) + Math.abs(y) <= cr + 1) put(cx + x, cy + y, L);
        }
      }
    },

    cursor(k, cx, cy, hx, hy, st) {
      const { put, L } = k, t = st.t, v = this.level(st);
      const r = 4.6 + (st.mode === 'talk' ? v * 1.0 : 0);
      for (let i = 0; i < 4; i++) {
        const a = t * 1.2 + (i * TAU) / 4;
        const x0 = cx + Math.cos(a) * r, y0 = cy + Math.sin(a) * r;
        const x1 = cx + Math.cos(a + TAU / 4) * r, y1 = cy + Math.sin(a + TAU / 4) * r;
        seg(put, x0, y0, x1, y1, 3);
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
