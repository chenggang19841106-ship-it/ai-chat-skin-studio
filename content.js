(() => {
  const DEFAULTS = {
    enabled: true,
    theme: 'snow-gold',
    blur: 3,
    opacity: 68,
    textMode: 'auto',
    showOrb: true,
    orbColor: '#2563EB',
    customImage: ''
  };

  const DARK_THEMES = new Set(['snow-gold', 'aurora-coast', 'coastal-gt', 'cyber-neon']);
  let cfg = { ...DEFAULTS };
  let wasWorking = false;
  let justFinished = false;

  function ensureSharedDefs() {
    if (document.getElementById('glassorb-shared-defs') || !document.body) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'glassorb-shared-defs';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;';
    svg.innerHTML = `
      <defs>
        <clipPath id="go-sphere-clip" clipPathUnits="userSpaceOnUse"><circle cx="12" cy="12" r="10.2"/></clipPath>
        <radialGradient id="go-sphere-shade" cx="34%" cy="28%" r="70%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.46"/>
          <stop offset="42%" stop-color="#ffffff" stop-opacity="0.06"/>
          <stop offset="76%" stop-color="#000000" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.34"/>
        </radialGradient>
      </defs>`;
    document.body.appendChild(svg);
  }

  function isDarkMode() {
    if (cfg.textMode === 'dark') return true;
    if (cfg.textMode === 'light') return false;
    return DARK_THEMES.has(cfg.theme);
  }

  function applySkin() {
    if (!document.body) return;
    if (!cfg.enabled || cfg.theme === 'off') {
      document.documentElement.removeAttribute('data-glassorb-active');
      document.getElementById('glassorb-backdrop')?.remove();
      document.getElementById('glassorb-veil')?.remove();
      applyOrb();
      return;
    }

    let bgUrl = '';
    if (cfg.theme === 'custom' && cfg.customImage) {
      bgUrl = cfg.customImage;
    } else if (cfg.theme && cfg.theme !== 'off') {
      bgUrl = chrome.runtime.getURL(`wallpapers/${cfg.theme}.jpg`);
    }

    let bd = document.getElementById('glassorb-backdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'glassorb-backdrop';
      document.body.insertBefore(bd, document.body.firstChild);
    }
    let veil = document.getElementById('glassorb-veil');
    if (!veil) {
      veil = document.createElement('div');
      veil.id = 'glassorb-veil';
      bd.insertAdjacentElement('afterend', veil);
    }

    const dark = isDarkMode();
    const alpha = Math.max(0.20, Math.min(0.92, (Number(cfg.opacity) || 68) / 100)).toFixed(2);
    bd.style.backgroundImage = bgUrl ? `url("${bgUrl}")` : 'none';
    bd.style.filter = `blur(${Math.max(0, Math.min(20, Number(cfg.blur) || 0))}px)`;
    veil.style.backgroundColor = dark ? `rgba(12, 17, 29, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
    document.documentElement.setAttribute('data-glassorb-active', '1');
    applyOrb();
  }

  function detectAiState() {
    const stopSelectors = [
      'button[data-testid="stop-button"]',
      'button[aria-label*="Stop" i]',
      'button[aria-label*="停止"]',
      'button[aria-label*="Cancel" i]'
    ];
    const isWorking = stopSelectors.some((sel) => Boolean(document.querySelector(sel)));
    if (isWorking) {
      wasWorking = true;
      justFinished = false;
      return 'working';
    }
    if (wasWorking) {
      wasWorking = false;
      justFinished = true;
    }
    return justFinished ? 'done' : 'idle';
  }

  function applyOrb() {
    const existing = document.getElementById('glassorb-widget');
    if (!cfg.showOrb) {
      existing?.remove();
      return;
    }
    ensureSharedDefs();
    let w = existing;
    if (!w && document.body) {
      w = document.createElement('div');
      w.id = 'glassorb-widget';
      w.title = 'GlassOrb 3D Status Orb (点击切换状态预览 / 已读归位)';
      w.innerHTML = `
        <span class="go-orb-wrap">
          <svg class="go-orb-svg" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <g class="go-orb-head">
              <circle cx="12" cy="12" r="10.2" fill="currentColor"/>
              <circle cx="12" cy="12" r="10.2" fill="url(#go-sphere-shade)"/>
              <g clip-path="url(#go-sphere-clip)">
                <ellipse class="go-orb-sheen" cx="12" cy="12" rx="2.6" ry="9.4" fill="#ffffff" opacity="0"/>
                <g class="go-orb-eyes">
                  <ellipse class="go-orb-eye go-orb-eye-l" cx="8.7" cy="11.5" rx="1.65" ry="2.05" fill="#ffffff"/>
                  <ellipse class="go-orb-eye go-orb-eye-r" cx="15.3" cy="11.5" rx="1.65" ry="2.05" fill="#ffffff"/>
                </g>
              </g>
            </g>
          </svg>
        </span>
        <span class="go-orb-label">就绪</span>
      `;
      w.onclick = () => {
        if (justFinished) {
          justFinished = false;
          updateOrbState();
          return;
        }
        // Demo cycle on manual click so users can preview the 3D sphere orbit anytime
        const cur = w.dataset.demoState || '';
        const next = cur === '' ? 'attention' : (cur === 'attention' ? 'working' : (cur === 'working' ? 'done' : ''));
        w.dataset.demoState = next;
        updateOrbState();
      };
      document.body.appendChild(w);
    }
    if (w) {
      w.setAttribute('data-mode', isDarkMode() ? 'dark' : 'light');
      const wrap = w.querySelector('.go-orb-wrap');
      if (wrap) wrap.style.color = cfg.orbColor || '#2563EB';
      updateOrbState();
    }
  }

  function updateOrbState() {
    const w = document.getElementById('glassorb-widget');
    if (!w) return;
    const live = detectAiState();
    const effective = live === 'working' ? 'working' : (w.dataset.demoState || live);
    w.classList.remove('go-state-working', 'go-state-done', 'go-state-attention');
    const lbl = w.querySelector('.go-orb-label');
    if (effective === 'working') {
      w.classList.add('go-state-working');
      if (lbl) lbl.textContent = '思考中…';
    } else if (effective === 'attention') {
      w.classList.add('go-state-attention');
      if (lbl) lbl.textContent = '3D 待确认';
    } else if (effective === 'done') {
      w.classList.add('go-state-done');
      if (lbl) lbl.textContent = '已完成';
    } else {
      if (lbl) lbl.textContent = '就绪';
    }
  }

  async function init() {
    const stored = await chrome.storage.local.get('glassorb_config');
    if (stored?.glassorb_config) {
      cfg = { ...DEFAULTS, ...stored.glassorb_config };
    }
    applySkin();
    setInterval(updateOrbState, 900);
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.glassorb_config?.newValue) {
      cfg = { ...DEFAULTS, ...changes.glassorb_config.newValue };
      applySkin();
    }
  });

  void init();
})();
