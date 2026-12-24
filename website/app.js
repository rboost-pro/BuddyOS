// BuddyOS Official Website — interactive crystalline 3D core & verified release matrix.
(() => {
  const REPO = 'https://github.com/rboost-pro/BuddyOS';
  const RELEASES = [
    {
      version: '0.3.0',
      tag: 'v0.3.0',
      latest: true,
      summary: 'SDK-free GG runtime retaining @kenkaiiii/gg-agent@5.109.0 and @kenkaiiii/ggcoder@5.109.0 via hardened patch-ggcoder.mjs. Smaller installers across all platforms.',
      windows: [
        { label: 'Windows x64 (NSIS)', file: 'BuddyOS_0.3.0_x64-setup.exe', size: '49.09 MiB', sha256: '487FDAED515B1F8E2EAC57C851F3AEDF1CE0FFCA34F6D479A3E6A74CFFB08C70' },
      ],
      linux: [
        { label: 'Linux x64 (AppImage)', file: 'BuddyOS_0.3.0_amd64.AppImage', size: '159.6 MiB', sha256: '7ABF8F5C801B837D65395A89359AE8319F15AD4786FAB52FC1123B5DB86B3665' },
        { label: 'Linux x64 (.deb)', file: 'BuddyOS_0.3.0_amd64.deb', size: '82.5 MiB', sha256: '6CE286A397BE5C93E8A447D4C8990B3C828D89BBEA8F927EC30A77E2B97A5046' },
      ],
      macos: [
        { label: 'macOS Apple Silicon (arm64)', file: 'BuddyOS_0.3.0_aarch64.dmg', size: '66.2 MiB', sha256: '74A3ADCCE174D9031249687F42CA8543866DE426C3AE3129806FB81BBE7E63F1' },
        { label: 'macOS Intel (x64)', file: 'BuddyOS_0.3.0_x64.dmg', size: '68.5 MiB', sha256: 'CA65C67E7AF0E47E21A94C26CEDD57B03941B8E737F1A36187CEE5D62879E864' },
      ],
    },
    {
      version: '0.2.0',
      tag: 'v0.2.0',
      latest: false,
      summary: 'FRIDAY and ULTRON LED notch visuals, batched 16 KB chat history pruning, lazy tool-schema catalog, tray updates, and retired model migration.',
      windows: [
        { label: 'Windows x64 (NSIS)', file: 'BuddyOS_0.2.0_x64-setup.exe', size: '50.14 MiB', sha256: 'E6E54E2D9C5A2E01BDF3D4DB1AAF026F4D79A41C2C4FC6FDBA974D1FF9811A79' },
      ],
      linux: [
        { label: 'Linux x64 (AppImage)', file: 'BuddyOS_0.2.0_amd64.AppImage', size: '160.7 MiB', sha256: '1562889370A627B1041048E5C2291A16B8F6D2292C00CED5424E92BB242E9D91' },
        { label: 'Linux x64 (.deb)', file: 'BuddyOS_0.2.0_amd64.deb', size: '83.8 MiB', sha256: 'E0CF1D51F11119EE142FA564C67C9C0786ECA0FD6C85EB84B20E619BB34E6503' },
      ],
      macos: [
        { label: 'macOS Apple Silicon (arm64)', file: 'BuddyOS_0.2.0_aarch64.dmg', size: '67.6 MiB', sha256: 'D16AF914EA1F5CB5304AD8B45035EE5CFD9040859E44C4E499C6ABF418B0126C' },
        { label: 'macOS Intel (x64)', file: 'BuddyOS_0.2.0_x64.dmg', size: '69.9 MiB', sha256: '5CF82D96D30C27C457DC89C60236FC594445A4FF62BB7434EAC4DC1D6EB826BE' },
      ],
    },
    {
      version: '0.1.0',
      tag: 'v0.1.0',
      latest: false,
      summary: 'Initial release: JARVIS, FRIDAY, and ULTRON personalities, personality-specific wake words, independent double-clap activation, SQLite+FTS5 workspaces, CLI, IPC, and Doctor.',
      windows: [
        { label: 'Windows x64 (NSIS)', file: 'BuddyOS_0.1.0_x64-setup.exe', size: '50.14 MiB', sha256: '301A2B189BCBF1D533FEA3832AF1A1CD54F6C467653355AE4535A622763D3EE8' },
      ],
      linux: [
        { label: 'Linux x64 (AppImage)', file: 'BuddyOS_0.1.0_amd64.AppImage', size: '160.7 MiB', sha256: 'A72448E28932549834435101AC9E01B502D16DB969664B4EEF71BE45E37D229D' },
        { label: 'Linux x64 (.deb)', file: 'BuddyOS_0.1.0_amd64.deb', size: '83.8 MiB', sha256: '15AC32C1FFD0378537AA4BAF51B53D5FF1B1387CFFC56FE3FB776B267CA204E7' },
      ],
      macos: [
        { label: 'macOS Apple Silicon (arm64)', file: 'BuddyOS_0.1.0_aarch64.dmg', size: '67.6 MiB', sha256: '534EBCE024CF8C75672682341C78F4AE685E8D4A861A9478FA79DA8C78ABE69B' },
        { label: 'macOS Intel (x64)', file: 'BuddyOS_0.1.0_x64.dmg', size: '69.8 MiB', sha256: '391D4C9632719AC696E240702A0E6C7BEB57328B9B2B1DC840681A36B30923ED' },
      ],
    },
  ];

  // Mobile nav toggle
  const navToggle = document.getElementById('nav-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  if (navToggle && mobileMenu) {
    navToggle.addEventListener('click', () => {
      const open = mobileMenu.hasAttribute('hidden');
      mobileMenu.toggleAttribute('hidden', !open);
      navToggle.setAttribute('aria-expanded', String(open));
    });
    mobileMenu.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        mobileMenu.setAttribute('hidden', '');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Downloads matrix (single source of truth; never emits fake links for unbuilt platforms)
  let activeVer = RELEASES[0].tag;
  let activeOs = 'windows';
  const verTabs = document.getElementById('ver-tabs');
  const dlPanel = document.getElementById('dl-panel');

  function renderDownloads() {
    if (!verTabs || !dlPanel) return;
    verTabs.innerHTML = RELEASES.map((r) => `
      <button type="button" class="tab-btn${r.tag === activeVer ? ' active' : ''}" role="tab" aria-selected="${r.tag === activeVer}" data-ver="${r.tag}">
        ${r.tag}${r.latest ? ' *' : ''}
      </button>
    `).join('');
    verTabs.querySelectorAll('[data-ver]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeVer = btn.dataset.ver;
        renderDownloads();
      });
    });

    const r = RELEASES.find((x) => x.tag === activeVer) || RELEASES[0];
    const items = r[activeOs] || [];
    const osTitles = { windows: 'Windows x64 (NSIS)', linux: 'Linux x86_64 (AppImage & .deb)', macos: 'macOS (Apple Silicon & Intel DMG)' };
    const osNotes = {
      windows: 'Unsigned NSIS installer — if SmartScreen prompts, choose More info → Run anyway.',
      linux: 'Binary header (ELF / DEB) and SHA-256 verified. Native Linux execution testing not yet completed.',
      macos: 'Ad-hoc signed DMG (unsigned). Binary header (UDIF/koly) and SHA-256 verified; native macOS execution testing not yet completed.',
    };

    dlPanel.innerHTML = `
      <div class="dl-head">
        <div>
          <h3>BuddyOS ${r.tag} — ${osTitles[activeOs]}</h3>
          <p>${r.summary}</p>
          <p class="mono" style="font-size:0.75rem;margin-top:0.45rem;color:var(--dim);">${osNotes[activeOs]}</p>
        </div>
        <span class="dl-badge mono">PUBLISHED · SHA-256 VERIFIED</span>
      </div>
      ${items.map((item, idx) => `
        <div class="dl-hash-row mono">
          <strong style="color:var(--text);">${item.label}</strong>
          <span>${item.file} · ${item.size}</span>
          <code>${item.sha256}</code>
          <button type="button" class="btn btn-line btn-sm" data-copy-sha="${item.sha256}">Copy SHA-256</button>
          <a class="btn ${idx === 0 ? 'btn-solid' : 'btn-line'} btn-sm" href="${REPO}/releases/download/${r.tag}/${item.file}" target="_blank" rel="noopener noreferrer">Download ↗</a>
        </div>
      `).join('')}
      <div class="dl-actions">
        <a class="btn btn-line" href="${REPO}/releases/tag/${r.tag}" target="_blank" rel="noopener noreferrer">Release Notes &amp; Assets ↗</a>
        <a class="btn btn-ghost" href="${REPO}/releases/download/${r.tag}/SHA256SUMS.txt" target="_blank" rel="noopener noreferrer">SHA256SUMS.txt</a>
        <a class="btn btn-ghost" href="${REPO}/tree/${r.tag}" target="_blank" rel="noopener noreferrer">Inspect Source Tag</a>
      </div>
    `;
    dlPanel.querySelectorAll('[data-copy-sha]').forEach((copyBtn) => {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(copyBtn.dataset.copySha);
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = 'Copy SHA-256'; }, 1600);
        } catch {
          copyBtn.textContent = 'Select manually';
        }
      });
    });
  }

  document.querySelectorAll('[data-os]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeOs = btn.dataset.os;
      document.querySelectorAll('[data-os]').forEach((b) => {
        const active = b.dataset.os === activeOs;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderDownloads();
    });
  });
  renderDownloads();

  // Scroll reveal (non-blocking; reduced-motion keeps everything visible)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced && 'IntersectionObserver' in window) {
    const rev = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.remove('is-hidden');
          rev.unobserve(e.target);
        }
      }
    }, { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.95) el.classList.add('is-hidden');
      rev.observe(el);
    });
  }

  // Sculptural interactive 3D core — zero external deps, pauses off-screen / hidden tab
  const canvas = document.getElementById('core-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const PERSONAS = {
    jarvis: {
      id: 'CORE // JARVIS-01',
      wake: 'WAKE: “HEY JARVIS”',
      geo: 'GEOMETRY: ORBITAL SPHERE',
      c1: [139, 123, 255],
      c2: [93, 155, 255],
      rim: [215, 224, 255],
      speed: 0.36,
      rings: 3,
      ringSegs: 96,
      poly: 'sphere',
    },
    friday: {
      id: 'CORE // FRIDAY-02',
      wake: 'WAKE: “HEY FRIDAY”',
      geo: 'GEOMETRY: WAVE LATTICE',
      c1: [124, 224, 249],
      c2: [165, 180, 252],
      rim: [232, 248, 255],
      speed: 0.28,
      rings: 5,
      ringSegs: 112,
      poly: 'wave',
    },
    ultron: {
      id: 'CORE // ULTRON-03',
      wake: 'WAKE: “HEY ULTRON”',
      geo: 'GEOMETRY: HEX PRISM',
      c1: [240, 77, 77],
      c2: [245, 158, 11],
      rim: [255, 214, 200],
      speed: 0.56,
      rings: 3,
      ringSegs: 6,
      poly: 'hex',
    },
  };

  let persona = 'jarvis';
  let t = 0;
  let targetX = 0, targetY = 0;
  let curX = 0, curY = 0;
  let isVisible = true;
  let isPageHidden = document.hidden;
  let rafId = null;

  // Fibonacci sphere points
  const spherePts = [];
  const N = 220;
  for (let i = 0; i < N; i++) {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / N);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    spherePts.push([Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)]);
  }

  // Faceted octahedron / prism vertices & edges for crystalline wireframe core
  const octVerts = [
    [0, 1.0, 0], [0, -1.0, 0],
    [0.86, 0, 0], [-0.86, 0, 0],
    [0, 0, 0.86], [0, 0, -0.86],
  ];
  const octEdges = [
    [0,2],[0,3],[0,4],[0,5],
    [1,2],[1,3],[1,4],[1,5],
    [2,4],[4,3],[3,5],[5,2],
  ];

  // Hexagonal prism for ULTRON
  const hexVerts = [];
  const hexEdges = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    hexVerts.push([Math.cos(a) * 0.78, 0.52, Math.sin(a) * 0.78]);
    hexVerts.push([Math.cos(a) * 0.78, -0.52, Math.sin(a) * 0.78]);
    const t0 = i * 2, b0 = i * 2 + 1;
    const t1 = ((i + 1) % 6) * 2, b1 = ((i + 1) % 6) * 2 + 1;
    hexEdges.push([t0, t1], [b0, b1], [t0, b0]);
  }

  function rot(x, y, z, ax, ay, az = 0) {
    // Y
    let cy = Math.cos(ay), sy = Math.sin(ay);
    let x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    // X
    let cx = Math.cos(ax), sx = Math.sin(ax);
    let y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
    // Z
    if (az !== 0) {
      let cz = Math.cos(az), sz = Math.sin(az);
      return [x1 * cz - y1 * sz, x1 * sz + y1 * cz, z2];
    }
    return [x1, y1, z2];
  }

  function project(x, y, z, cx, cy, fov = 560) {
    const s = fov / (fov + z);
    return [cx + x * s, cy + y * s, s, z];
  }

  function renderFrame() {
    const w = canvas.width, h = canvas.height;
    const cx = w / 2, cy = h / 2;
    const R = Math.min(w, h) * 0.295;
    const p = PERSONAS[persona];

    // Smooth spring-like pointer follow
    curX += (targetX - curX) * 0.08;
    curY += (targetY - curY) * 0.08;
    const ay = t * p.speed + curX * 0.85;
    const ax = 0.28 + curY * 0.5 + Math.sin(t * 0.35) * 0.08;

    ctx.clearRect(0, 0, w, h);

    // Atmospheric radial core glow
    const halo = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 1.65);
    halo.addColorStop(0, `rgba(${p.rim.join(',')}, 0.20)`);
    halo.addColorStop(0.28, `rgba(${p.c1.join(',')}, 0.16)`);
    halo.addColorStop(0.62, `rgba(${p.c2.join(',')}, 0.04)`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Precision outer reticle ring
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.09)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.48, 0, Math.PI * 2);
    ctx.stroke();

    // Tick marks on reticle
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = R * 1.44;
      const r1 = i % 6 === 0 ? R * 1.54 : R * 1.49;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.strokeStyle = i % 6 === 0 ? `rgba(${p.c1.join(',')}, 0.5)` : 'rgba(226,232,240,0.12)';
      ctx.stroke();
    }

    // Gyroscope / harmonic rings
    for (let r = 0; r < p.rings; r++) {
      const rr = R * (persona === 'friday' ? 0.65 + r * 0.2 : 1.05 + r * 0.15);
      const tiltX = ax + r * (persona === 'ultron' ? 0.75 : 0.48);
      const tiltY = ay * (r % 2 === 0 ? 1 : -0.75) + r * 0.4;
      ctx.beginPath();
      for (let i = 0; i <= p.ringSegs; i++) {
        const a = (i / p.ringSegs) * Math.PI * 2 + t * (r % 2 === 0 ? 0.22 : -0.18);
        const wave = persona === 'friday' ? Math.sin(a * 6 + t * 2.4 + r) * 10 : 0;
        const [rx, ry, rz] = rot(Math.cos(a) * rr, wave + Math.sin(a) * rr * 0.14, Math.sin(a) * rr, tiltX, tiltY);
        const [px, py] = project(rx, ry, rz, cx, cy);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      const col = r % 2 === 0 ? p.c1 : p.c2;
      ctx.strokeStyle = `rgba(${col.join(',')}, ${Math.max(0.14, 0.42 - r * 0.06)})`;
      ctx.lineWidth = r === 0 ? 1.8 : 1.1;
      ctx.stroke();
    }

    // Central crystalline wireframe
    const verts = persona === 'ultron' ? hexVerts : octVerts;
    const edges = persona === 'ultron' ? hexEdges : octEdges;
    const projV = verts.map(([x, y, z]) => {
      const sc = persona === 'ultron' ? R * 0.85 : R * 0.68;
      const [rx, ry, rz] = rot(x * sc, y * sc, z * sc, ax * 1.15, -ay * 1.1, t * 0.12);
      return project(rx, ry, rz, cx, cy);
    });
    ctx.lineWidth = 1.3;
    for (const [a, b] of edges) {
      const [x1, y1, , z1] = projV[a];
      const [x2, y2, , z2] = projV[b];
      const depth = (z1 + z2) * 0.5;
      const alpha = Math.max(0.15, Math.min(0.75, 0.52 - depth / (R * 3)));
      ctx.strokeStyle = `rgba(${p.rim.join(',')}, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Depth-sorted particle cloud
    const pts = spherePts.map(([x, y, z], idx) => {
      let scale = R;
      if (persona === 'friday') scale *= 1 + 0.07 * Math.sin(t * 2.1 + y * 5 + x * 2);
      else if (persona === 'ultron') scale *= 0.94 + 0.12 * ((idx % 3 === 0) ? 1 : 0);
      const [rx, ry, rz] = rot(x * scale, y * scale, z * scale, ax, ay);
      const [px, py, s] = project(rx, ry, rz, cx, cy);
      return { px, py, s, z: rz };
    }).sort((a, b) => b.z - a.z);

    for (const pt of pts) {
      const norm = Math.max(0, Math.min(1, (R - pt.z) / (2 * R)));
      const alpha = 0.14 + norm * 0.78;
      const col = norm > 0.62 ? p.rim : norm > 0.3 ? p.c1 : p.c2;
      ctx.fillStyle = `rgba(${col.join(',')}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(pt.px, pt.py, Math.max(1.0, (1.1 + norm * 1.9) * pt.s), 0, Math.PI * 2);
      ctx.fill();
    }

    // Luminous inner nucleus
    const nuc = ctx.createRadialGradient(cx, cy, 1, cx, cy, R * 0.22);
    nuc.addColorStop(0, `rgba(${p.rim.join(',')}, 0.85)`);
    nuc.addColorStop(0.45, `rgba(${p.c1.join(',')}, 0.35)`);
    nuc.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nuc;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    if (reduced || !isVisible || isPageHidden) {
      rafId = null;
      return;
    }
    t += 0.016;
    renderFrame();
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (!reduced && isVisible && !isPageHidden && rafId === null) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function setPersona(next) {
    if (!PERSONAS[next]) return;
    persona = next;
    document.documentElement.setAttribute('data-persona', next);
    const meta = PERSONAS[next];
    const idEl = document.getElementById('hud-core-id');
    const wakeEl = document.getElementById('hud-wake-label');
    const geoEl = document.getElementById('hud-geo-label');
    if (idEl) idEl.textContent = meta.id;
    if (wakeEl) wakeEl.textContent = meta.wake;
    if (geoEl) geoEl.textContent = meta.geo;

    document.querySelectorAll('[data-core]').forEach((b) => {
      const active = b.dataset.core === next;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-select-core]').forEach((c) => {
      c.classList.toggle('is-active', c.dataset.selectCore === next);
    });
    renderFrame();
  }

  document.querySelectorAll('[data-core]').forEach((btn) => {
    btn.addEventListener('click', () => setPersona(btn.dataset.core));
  });
  document.querySelectorAll('[data-select-core]').forEach((card) => {
    card.addEventListener('click', () => {
      setPersona(card.dataset.selectCore);
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setPersona(card.dataset.selectCore);
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      }
    });
  });

  window.addEventListener('pointermove', (e) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    isPageHidden = document.hidden;
    if (!isPageHidden) start();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      if (isVisible) start();
    }, { threshold: 0.01 }).observe(canvas);
  }

  renderFrame();
  start();
})();