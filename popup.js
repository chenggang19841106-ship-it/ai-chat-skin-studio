const WALLPAPERS = [
  { id: 'snow-gold', name: '日照金山', desc: '雪山暮色金光', dark: true },
  { id: 'aurora-coast', name: '极光海岸', desc: '深邃星空极光', dark: true },
  { id: 'mist-forest', name: '晨雾竹海', desc: '护眼绿意森林', dark: false },
  { id: 'meadow-healing', name: '治愈草地', desc: '清新晴空漫画', dark: false },
  { id: 'coastal-gt', name: '暮色海岸赛道', desc: '英伦墨绿暗调', dark: true },
  { id: 'ink-landscape', name: '水墨国风', desc: '宣纸云山青松', dark: false },
  { id: 'cyber-neon', name: '赛博科幻', desc: '未来霓虹都市', dark: true }
];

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

let cfg = { ...DEFAULTS };

async function save() {
  await chrome.storage.local.set({ glassorb_config: cfg });
}

function compressFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = img.width > 1920 ? 1920 / img.width : 1;
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.84));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function render() {
  document.getElementById('toggle-enabled').checked = Boolean(cfg.enabled);
  document.getElementById('toggle-orb').checked = Boolean(cfg.showOrb);
  document.getElementById('blur-range').value = String(cfg.blur);
  document.getElementById('blur-val').textContent = `${cfg.blur}px`;
  document.getElementById('op-range').value = String(cfg.opacity);
  document.getElementById('op-val').textContent = `${cfg.opacity}%`;

  document.querySelectorAll('#mode-pills button').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.m === cfg.textMode);
  });

  const grid = document.getElementById('wp-grid');
  grid.innerHTML = '';
  const items = [...WALLPAPERS];
  if (cfg.customImage) {
    items.push({ id: 'custom', name: '自定义壁纸', desc: '本地上传专属图', dark: false, custom: true });
  }
  items.forEach((wp) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card' + (cfg.theme === wp.id ? ' active' : '');
    const thumbUrl = wp.custom ? cfg.customImage : `wallpapers/thumbs/${wp.id}.jpg`;
    card.innerHTML = `
      <div class="thumb" style="background-image:url('${thumbUrl}')">
        <span class="badge">${cfg.theme === wp.id ? '✓ 使用中' : (wp.dark ? '深色' : '浅色')}</span>
      </div>
      <div class="cap">
        <div class="name">${wp.name}</div>
        <div class="desc">${wp.desc}</div>
      </div>
    `;
    card.onclick = async () => {
      cfg.theme = wp.id;
      cfg.enabled = true;
      await save();
      render();
    };
    grid.appendChild(card);
  });
}

async function init() {
  const res = await chrome.storage.local.get('glassorb_config');
  if (res?.glassorb_config) cfg = { ...DEFAULTS, ...res.glassorb_config };
  render();

  document.getElementById('toggle-enabled').onchange = async (e) => {
    cfg.enabled = e.target.checked;
    await save();
  };
  document.getElementById('toggle-orb').onchange = async (e) => {
    cfg.showOrb = e.target.checked;
    await save();
  };
  const blurRange = document.getElementById('blur-range');
  blurRange.oninput = async () => {
    cfg.blur = Number(blurRange.value);
    document.getElementById('blur-val').textContent = `${cfg.blur}px`;
    await save();
  };
  const opRange = document.getElementById('op-range');
  opRange.oninput = async () => {
    cfg.opacity = Number(opRange.value);
    document.getElementById('op-val').textContent = `${cfg.opacity}%`;
    await save();
  };
  document.querySelectorAll('#mode-pills button').forEach((btn) => {
    btn.onclick = async () => {
      cfg.textMode = btn.dataset.m;
      await save();
      render();
    };
  });

  const fileInput = document.getElementById('file-input');
  const uploadBtn = document.getElementById('upload-btn');
  uploadBtn.onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    uploadBtn.textContent = '正在处理图片...';
    try {
      cfg.customImage = await compressFile(file);
      cfg.theme = 'custom';
      cfg.enabled = true;
      await save();
      render();
    } finally {
      uploadBtn.textContent = '📁 上传本地图片设为专属皮肤';
    }
  };
}

void init();
