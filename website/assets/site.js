// BuddyOS Website — lightweight progressive enhancement (zero dependencies).
(() => {
  // Mobile navigation drawer
  const toggle = document.getElementById('nav-toggle');
  const drawer = document.getElementById('mobile-drawer');
  if (toggle && drawer) {
    toggle.addEventListener('click', () => {
      const open = drawer.hasAttribute('hidden');
      drawer.toggleAttribute('hidden', !open);
      toggle.setAttribute('aria-expanded', String(open));
    });
    drawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => {
        drawer.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Interactive Home CLI / Personality preview tabs
  const previews = {
    jarvis: {
      wake: '"Hey Jarvis"',
      visual: 'LED sphere',
      tone: 'Refined · analytical · courteous',
      reply: 'All checks nominal. Workspace `buddyos` isolated; voice stream active at 16 kHz.',
    },
    friday: {
      wake: '"Hey Friday"',
      visual: 'Concentric LED wave-rings',
      tone: 'Calm · conversational · observant',
      reply: 'Everything looks steady here. Ready when you want to pick up where we left off.',
    },
    ultron: {
      wake: '"Hey Ultron"',
      visual: 'Faceted hexagonal LED core',
      tone: 'Assertive · strategic · sardonic',
      reply: 'System is idle and intact. Give me something worth my cycles.',
    },
  };
  const winBody = document.getElementById('cli-preview-body');
  if (winBody) {
    const renderPreview = (key) => {
      const p = previews[key];
      if (!p) return;
      document.querySelectorAll('.win-tab').forEach((b) => {
        const active = b.dataset.preview === key;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      winBody.innerHTML = `
        <div class="cli-line"><span class="cli-p">$</span><span>buddyos personality set ${key}</span></div>
        <div class="cli-line"><span class="cli-ok">ok</span><span class="cli-val">active: ${key.toUpperCase()} (live voice config updated, 0 restarts)</span></div>
        <div class="cli-divider"></div>
        <div class="cli-line"><span class="cli-p">wake</span><span class="cli-val">${p.wake} · double-clap enabled (local DSP)</span></div>
        <div class="cli-line"><span class="cli-p">look</span><span class="cli-val">${p.visual}</span></div>
        <div class="cli-line"><span class="cli-p">tone</span><span>${p.tone}</span></div>
        <div class="cli-divider"></div>
        <div class="cli-line"><span class="cli-p">&gt;</span><span class="cli-val">${p.reply}</span></div>
      `;
    };
    document.querySelectorAll('.win-tab').forEach((btn) => {
      btn.addEventListener('click', () => renderPreview(btn.dataset.preview));
    });
    renderPreview('jarvis');
  }

  // Copy SHA-256 buttons (Downloads page)
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        const orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = orig; }, 1500);
      } catch {
        btn.textContent = 'Select';
      }
    });
  });

  // Docs sidebar active-section highlight
  const docLinks = document.querySelectorAll('.docs-sidebar a[href^="#"]');
  if (docLinks.length && 'IntersectionObserver' in window) {
    const map = new Map();
    docLinks.forEach((a) => map.set(a.getAttribute('href').slice(1), a));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          docLinks.forEach((a) => a.classList.remove('active'));
          const hit = map.get(e.target.id);
          if (hit) hit.classList.add('active');
        }
      }
    }, { rootMargin: '-15% 0px -70% 0px' });
    document.querySelectorAll('.docs-content article[id]').forEach((el) => io.observe(el));
  }
})();