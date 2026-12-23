// BuddyOS Official Website — single release config + interactive 3D core renderer.
(() => {
  const REPO_URL = 'https://github.com/rboost-pro/BuddyOS';
  const RELEASES = [
    {
      version: '0.3.0',
      tag: 'v0.3.0',
      latest: true,
      notes: 'SDK-free GG runtime (gg-agent + ggcoder retained), -15.4% sidecar size, smaller NSIS installer.',
      sha256: '487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70',
      windowsAsset: 'BuddyOS_0.3.0_x64-setup.exe',
      size: '49.09 MiB',
    },
    {
      version: '0.2.0',
      tag: 'v0.2.0',
      latest: false,
      notes: 'FRIDAY/ULTRON notch visuals, chat history pruning, lazy tool catalog, tray menu, settings UI.',
      sha256: 'E6E54E2D9C5A2E01BDF3D4DB1AAF026F4D79A41C2C4FC6FDBA974D1FF9811A79',
      windowsAsset: 'BuddyOS_0.2.0_x64-setup.exe',
      size: '50.14 MiB',
    },
    {
      version: '0.1.0',
      tag: 'v0.1.0',
      latest: false,
      notes: 'Initial release with 3 personalities, personality-specific wake words, independent double-clap, workspaces, CLI, Doctor.',
      sha256: '301A2B189BCBF1D533FEA3832AF1A1CD54F6C467653355AE4535A622763D3EE8',
      windowsAsset: 'BuddyOS_0.1.0_x64-setup.exe',
      size: '50.14 MiB',
    },
  ];

  // Populate release version pill & verified download rows (only links to real tags/assets).
  const latest = RELEASES[0];
  const pill = document.getElementById('release-pill');
  if (pill) pill.textContent = `Latest Stable · ${latest.tag}`;

  const dlList = document.getElementById('download-list');
  if (dlList) {
    dlList.innerHTML = RELEASES.map((r) => `
      <article class="dl-row">
        <div class="dl-meta">
          <strong>BuddyOS ${r.tag}${r.latest ? ' (Latest)' : ''} — Windows x64 (${r.size})</strong>
          <small>${r.notes}</small>
          <small>SHA-256: <code>${r.sha256}</code></small>
        </div>
        <div class="dl-actions">
          <a class="btn btn-sm ${r.latest ? 'btn-primary' : 'btn-secondary'}" href="${REPO_URL}/releases/tag/${r.tag}" target="_blank" rel="noopener noreferrer">Release &amp; Assets</a>
          <a class="btn btn-sm btn-ghost" href="${REPO_URL}/tree/${r.tag}" target="_blank" rel="noopener noreferrer">Source Tag</a>
        </div>
      </article>
    `).join('');
  }

  // Interactive 3D orbital AI core (zero external libraries, respects prefers-reduced-motion).
  const canvas = document.getElementById('core-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MODES = {
    jarvis: { color: [124, 108, 255], color2: [79, 140, 255], speed: 0.45, sides: 0, rings: 3 },
    friday: { color: [56, 189, 248], color2: [124, 108, 255], speed: 0.35, sides: 0, rings: 4 },
    ultron: { color: [245, 158, 11], color2: [239, 68, 68], speed: 0.65, sides: 6, rings: 2 },
  };
  let mode = 'jarvis';
  let t = 0;
  let pointerX = 0;
  let pointerY = 0;

  const points = [];
  for (let i = 0; i < 140; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 140);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    points.push([Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)]);
  }

  function rot(x, y, z, ax, ay) {
    const cy = Math.cos(ay), sy = Math.sin(ay);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const cx = Math.cos(ax), sx = Math.sin(ax);
    return [x1, y * cx - z1 * sx, y * sx + z1 * cx];
  }

  function draw() {
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2;
    const rad = Math.min(w, h) * 0.31;
    const m = MODES[mode];
    ctx.clearRect(0, 0, w, h);

    const ay = t * m.speed + pointerX * 0.65;
    const ax = 0.25 + pointerY * 0.45 + Math.sin(t * 0.4) * 0.08;

    // Soft core glow
    const grad = ctx.createRadialGradient(cx, cy, rad * 0.08, cx, cy, rad * 1.45);
    grad.addColorStop(0, `rgba(${m.color.join(',')}, 0.28)`);
    grad.addColorStop(0.55, `rgba(${m.color2.join(',')}, 0.08)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Orbital rings
    for (let r = 0; r < m.rings; r++) {
      ctx.beginPath();
      const rr = rad * (1.08 + r * 0.14);
      const steps = m.sides || 72;
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2 + t * (r % 2 === 0 ? 0.3 : -0.25);
        const [x, y, z] = rot(Math.cos(a) * rr, Math.sin(a) * rr * 0.28, Math.sin(a) * rr, ax + r * 0.55, ay + r * 0.4);
        const s = 420 / (420 + z);
        const px = cx + x * s, py = cy + y * s;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = `rgba(${(r % 2 === 0 ? m.color : m.color2).join(',')}, ${0.28 - r * 0.05})`;
      ctx.lineWidth = r === 0 ? 1.8 : 1.2;
      ctx.stroke();
    }

    // Depth-sorted 3D particle sphere / core
    const projected = points.map(([x, y, z]) => {
      const wobble = mode === 'friday' ? 1 + 0.06 * Math.sin(t * 2 + y * 5) : mode === 'ultron' ? 1 + 0.08 * Math.sign(x * y) : 1;
      const [rx, ry, rz] = rot(x * rad * wobble, y * rad * wobble, z * rad * wobble, ax, ay);
      const s = 420 / (420 + rz);
      return { px: cx + rx * s, py: cy + ry * s, z: rz, s };
    }).sort((a, b) => a.z - b.z);

    for (const p of projected) {
      const alpha = Math.max(0.14, Math.min(0.92, (p.z + rad) / (2 * rad) * 0.78 + 0.16));
      const rgb = p.z > 0 ? m.color : m.color2;
      ctx.fillStyle = `rgba(${rgb.join(',')}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.px, p.py, Math.max(1.2, 2.7 * p.s), 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reduced) {
      t += 0.016;
      requestAnimationFrame(draw);
    }
  }

  function setMode(next) {
    if (!MODES[next]) return;
    mode = next;
    document.querySelectorAll('[data-core]').forEach((b) => b.classList.toggle('active', b.dataset.core === next));
    if (reduced) draw();
  }

  document.querySelectorAll('[data-core]').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.core));
  });
  document.querySelectorAll('[data-select-core]').forEach((card) => {
    card.addEventListener('click', () => {
      setMode(card.dataset.selectCore);
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setMode(card.dataset.selectCore);
      }
    });
  });

  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / window.innerWidth - 0.5) * 2;
    pointerY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  draw();
})();
