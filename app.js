let siteData = null;
let currentMode = 'cold';
let sfxEnabled = true;
let bgmEnabled = true;
let audioCtx = null;
let toastTimer = null;
let spotifyEmbedUrl = '';

const bgmAudio = new Audio();
let trackIndex = 0;
let isLooping = false;

// Встроенные данные на случай задержки fetch
const fallbackData = {
  profile: {
    brand: "CHATTERLYN",
    codeName: "UNIT // CHATTERLYN-01",
    avatar: "https://avatars.githubusercontent.com/u/321757490?v=4",
    modes: {
      cold: {
        status: "PROTOCOL: ICE_WALL // ONLINE",
        title: "НЕ ПОДХОДИ БЛИЗКО.",
        subtitle: "Автономный интерфейс Chatterlyn. Система активна, лишние запросы отклоняются.",
        quote: "«Я просто проверяю стабильность соединения. Не придумывай себе лишнего.»",
        stats: [
          { label: "ХЛАДНОКРОВИЕ", value: 94 },
          { label: "КОНТРОЛЬ", value: 88 },
          { label: "ДОВЕРИЕ", value: 15 }
        ]
      },
      blush: {
        status: "OVERLOAD // HEARTBEAT 168 BPM",
        title: "ЛАДНО... ОСТАВАЙСЯ.",
        subtitle: "Защитный контур ослаблен. Уровень допуска повышен.",
        quote: "«Просто в серверной слишком жарко, ясно? Я вовсе не смущаюсь.»",
        stats: [
          { label: "ХЛАДНОКРОВИЕ", value: 20 },
          { label: "РЕЗОНАНС", value: 96 },
          { label: "ДОВЕРИЕ", value: 85 }
        ]
      }
    }
  },
  tracks: [
    { title: "I Still Love You", artist: "Dan Salvato — DDLC OST", src: "assets/istillloveyou.mp3" },
    { title: "Your Reality", artist: "Dan Salvato — DDLC OST", src: "assets/yourreality.mp3" },
    { title: "My Confession", artist: "Dan Salvato — DDLC OST", src: "assets/myconfession.mp3" },
    { title: "Doki Doki Literature Club!", artist: "Dan Salvato — DDLC OST", src: "assets/ddlc.mp3" }
  ],
  links: [
    { name: "Discord", handle: "@chatterlyn", url: "https://discord.com", code: "DSC-01" },
    { name: "Telegram", handle: "@Chatterlyn", url: "https://t.me", code: "TGM-02" },
    { name: "Steam", handle: "ChatterLyn", url: "https://steamcommunity.com", code: "STM-03" },
    { name: "TikTok", handle: "@chatterlyn", url: "https://tiktok.com", code: "TTK-04" },
    { name: "YouTube", handle: "@chatterlyn", url: "https://youtube.com", code: "YTB-05" },
    { name: "Twitch", handle: "chatterlyn", url: "https://twitch.tv", code: "TWC-06" },
    { name: "Roblox", handle: "@netrochka", url: "https://roblox.com", code: "RBX-07" }
  ],
  pokePhrases: [
    "Не тыкай в экран просто так.",
    "Сенсоры в норме, можешь не проверять.",
    "Хватит кликать, система перегружается.",
    "Ладно... можешь нажать ещё один раз."
  ]
};

function playSfx(type = 'click') {
  if (!sfxEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const now = audioCtx.currentTime;

    if (type === 'hover') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1040, now + 0.04);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.045);
    } else if (type === 'mode') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.14);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.07);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.start(now);
      osc.stop(now + 0.08);
    }
    osc.connect(gain);
    gain.connect(audioCtx.destination);
  } catch (e) {}
}

function showSayoriToast(text) {
  const toast = document.getElementById('sayori-toast');
  const textEl = document.getElementById('toast-text');
  if (!toast || !textEl) return;
  textEl.textContent = text;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3400);
}

async function loadSiteData() {
  try {
    const res = await fetch('data.json?v=' + Date.now());
    siteData = res.ok ? await res.json() : fallbackData;
  } catch (e) {
    siteData = fallbackData;
  }

  document.getElementById('dossier-brand').textContent = siteData.profile.brand;
  document.getElementById('dossier-code').textContent = siteData.profile.codeName;
  document.getElementById('dossier-avatar').src = siteData.profile.avatar;
   const bigAva = document.getElementById('hero-avatar-big');
  if (bigAva) bigAva.src = siteData.profile.avatar;
  document.getElementById('toast-avatar').src = siteData.profile.avatar;

  applyMode('cold', false);
    await renderLinks();
  initMusicPlayer();
}

function applyMode(mode, withToast = true) {
  if (!siteData) return;
  currentMode = mode;
  document.documentElement.setAttribute('data-mode', mode);

  const info = siteData.profile.modes[mode];
  document.getElementById('hero-status').textContent = info.status;
  document.getElementById('hero-title').textContent = info.title;
  document.getElementById('hero-subtitle').textContent = info.subtitle;
  document.getElementById('hero-quote').textContent = info.quote;
  document.getElementById('mode-label').textContent =
    mode === 'cold' ? 'РЕЖИМ: ХОЛОДНЫЙ' : 'РЕЖИМ: СМУЩЁННЫЙ';

  const statsList = document.getElementById('stats-list');
  statsList.innerHTML = info.stats.map(s => `
    <div class="stat-row">
      <div class="stat-top"><span>${s.label}</span><span>${s.value}%</span></div>
      <div class="stat-bar"><div class="stat-fill" style="width:${s.value}%"></div></div>
    </div>
  `).join('');

  if (withToast) {
    playSfx('mode');
    showSayoriToast(
      mode === 'blush'
        ? 'Защитный контур ослаблен... только не зазнавайся.'
        : 'Протокол защиты восстановлен.'
    );
  }
}

function showSpotifyVpnWarning(box) {
  box.innerHTML = `
    <div class="vpn-alert">
      <div>
        <div class="vpn-title">⚠️ CONNECTION REFUSED // SPOTIFY</div>
        <div class="vpn-text">«Вруби ВПН, дурак! Без него плеер Spotify не грузится — слушай пока локальный DDLC OST ниже.»</div>
      </div>
      <button id="retry-spotify" class="pgr-btn pgr-btn-mini" type="button">ОБНОВИТЬ</button>
    </div>
  `;
  const retryBtn = document.getElementById('retry-spotify');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      playSfx('click');
      checkSpotifyWidget();
    });
  }
}

function checkSpotifyWidget() {
  const box = document.getElementById('spotify-box');
  if (!box) return;
  if (!spotifyEmbedUrl) {
    showSpotifyVpnWarning(box);
    return;
  }
  box.innerHTML = `<div class="vpn-alert"><span>⏳ Проверка связи со Spotify...</span></div>`;

  const img = new Image();
  let done = false;
  const timer = setTimeout(() => {
    if (!done) { done = true; showSpotifyVpnWarning(box); }
  }, 2000);

  img.onload = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    box.innerHTML = `
      <iframe style="border-radius:12px; margin-top:14px;"
        src="${spotifyEmbedUrl}"
        width="100%" height="152" frameborder="0" allowfullscreen=""
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"></iframe>
      <div style="text-align:right; margin-top:6px;">
        <button id="force-vpn-msg" class="pgr-btn pgr-btn-mini" type="button">ПЛЕЕР НЕ ГРУЗИТ?</button>
      </div>
    `;
    const forceBtn = document.getElementById('force-vpn-msg');
    if (forceBtn) forceBtn.addEventListener('click', () => showSpotifyVpnWarning(box));
  };

  img.onerror = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    showSpotifyVpnWarning(box);
  };

  const origin = new URL(spotifyEmbedUrl).origin;
  img.src = origin + '/favicon.ico?t=' + Date.now();
}


function initMusicPlayer() {
  checkSpotifyWidget();
  const tracks = siteData.tracks || [];

  if (!tracks.length) return;

  const listEl = document.getElementById('track-list');
  const titleEl = document.getElementById('now-playing-title');
  const fillEl = document.getElementById('progress-fill');

  function loadTrack(idx, autoPlay = true) {
    trackIndex = (idx + tracks.length) % tracks.length;
    const t = tracks[trackIndex];
    bgmAudio.src = t.src;
    bgmAudio.loop = isLooping;
    titleEl.textContent = `${t.title} — ${t.artist}`;
    document.querySelectorAll('.track-row').forEach((row, i) => {
      row.classList.toggle('active', i === trackIndex);
    });
    if (autoPlay && bgmEnabled) {
      bgmAudio.play().catch(() => {});
    }
  }

  listEl.innerHTML = tracks.map((t, i) => `
    <button class="track-row ${i === 0 ? 'active' : ''}" data-idx="${i}" type="button">
      <span>0${i + 1} // ${t.title}</span>
      <span class="mono-dim">${t.artist}</span>
    </button>
  `).join('');

  listEl.querySelectorAll('.track-row').forEach(btn => {
    btn.addEventListener('click', () => {
      playSfx('click');
      loadTrack(Number(btn.dataset.idx), true);
    });
  });

  document.getElementById('prev-track').addEventListener('click', () => {
    playSfx('click');
    loadTrack(trackIndex - 1, true);
  });

  document.getElementById('next-track').addEventListener('click', () => {
    playSfx('click');
    loadTrack(trackIndex + 1, true);
  });

  document.getElementById('play-pause-track').addEventListener('click', () => {
    playSfx('click');
    if (bgmAudio.paused) {
      bgmEnabled = true;
      document.getElementById('bgm-toggle').textContent = '🎵';
      bgmAudio.play().catch(() => {});
    } else {
      bgmAudio.pause();
    }
  });

  document.getElementById('loop-track').addEventListener('click', e => {
    playSfx('click');
    isLooping = !isLooping;
    bgmAudio.loop = isLooping;
    e.currentTarget.textContent = isLooping ? '🔁 ПОВТОР: ВКЛ' : '🔁 ПОВТОР: ВЫКЛ';
  });

  bgmAudio.addEventListener('ended', () => {
    if (!isLooping) loadTrack(trackIndex + 1, true);
  });

  bgmAudio.addEventListener('timeupdate', () => {
    if (bgmAudio.duration) {
      fillEl.style.width = ((bgmAudio.currentTime / bgmAudio.duration) * 100) + '%';
    }
  });

  document.getElementById('progress-wrap').addEventListener('click', e => {
    if (!bgmAudio.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    bgmAudio.currentTime = ((e.clientX - rect.left) / rect.width) * bgmAudio.duration;
  });

  loadTrack(0, false);
  const unlockAutoplay = () => {
    if (bgmEnabled && bgmAudio.paused) bgmAudio.play().catch(() => {});
    window.removeEventListener('pointerdown', unlockAutoplay);
  };
  window.addEventListener('pointerdown', unlockAutoplay);
}

async function renderLinks() {
  const grid = document.getElementById('links-grid');
  const metaMap = [
    { match: 'discord.com', name: 'Discord', handle: '@chatterlyn', code: 'DSC-01' },
    { match: 't.me', name: 'Telegram', handle: '@Chatterlyn', code: 'TGM-02' },
    { match: 'tiktok.com', name: 'TikTok', handle: '@chatterlyn', code: 'TTK-03' },
    { match: 'steamcommunity.com', name: 'Steam', handle: 'ChatterLyn', code: 'STM-04' },
    { match: 'youtube.com', name: 'YouTube', handle: '@chatterlyn', code: 'YTB-05' },
    { match: 'twitch.tv', name: 'Twitch', handle: 'chatterlyn', code: 'TWC-06' },
    { match: 'roblox.com', name: 'Roblox', handle: '@netrochka', code: 'RBX-07' }
  ];

  try {
        const res = await fetch('assets/Users.txt?v=' + Date.now());
    const text = await res.text();
    const allLines = text.split('\n').map(s => s.trim()).filter(Boolean);
    const avaUrl = allLines[1];
    const tgLangUrl = allLines[8];
    const spUrl = allLines[9];

    if (avaUrl) {
      document.querySelectorAll('#dossier-avatar, #toast-avatar').forEach(img => img.src = avaUrl);
      const fav = document.querySelector('link[rel="icon"]');
      if (fav) fav.href = avaUrl;
    }
    if (tgLangUrl) {
      const tgBtn = document.querySelector('.footer-tools a');
      if (tgBtn) tgBtn.href = tgLangUrl;
    }
    if (spUrl) {
      spotifyEmbedUrl = spUrl.replace('/playlist/', '/embed/playlist/') + '?utm_source=generator&theme=0';
      checkSpotifyWidget();
    }

    const urls = allLines.filter((_, idx) => idx !== 1 && idx !== 8 && idx !== 9);

    grid.innerHTML = urls.map((url, idx) => {

      const info = metaMap.find(m => url.includes(m.match)) || {
        name: 'Link ' + (idx + 1),
        handle: '@chatterlyn',
        code: 'PRT-0' + (idx + 1)
      };
      return `
        <a href="${url}" target="_blank" rel="noopener" class="link-card">
          <div>
            <div class="link-code">${info.code}</div>
            <div class="link-name">${info.name}</div>
          </div>
          <div class="link-handle">${info.handle} ↗</div>
        </a>
      `;
    }).join('');
  } catch (e) {
    console.warn('Не удалось прочитать assets/Users.txt', e);
  }
}
function initPgrNavigation() {
  const container = document.getElementById('snap-container');
  const sections = document.querySelectorAll('.snap-section');
  const navLinks = document.querySelectorAll('.hud-nav a');
  const sideDots = document.querySelectorAll('.pgr-side-dots .dot');
  const pageCode = document.getElementById('hud-page-code');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('data-hash');
        const idx = entry.target.getAttribute('data-idx') || '01';
        if (pageCode) pageCode.textContent = idx + '/04';
        if (window.location.hash !== '#' + id) {
          history.replaceState(null, '', '#' + id);
        }
        navLinks.forEach(a => a.classList.toggle('active', a.dataset.nav === id));
        sideDots.forEach(d => d.classList.toggle('active', d.dataset.target === id));
      }
    });
  }, { root: container, threshold: 0.55 });

  sections.forEach(sec => observer.observe(sec));

  document.querySelectorAll('[data-nav], [data-target]').forEach(el => {
    el.addEventListener('click', e => {
      const targetId = el.dataset.nav || el.dataset.target;
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        e.preventDefault();
        playSfx('click');
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

function initRunawayFontButton() {
  const btn = document.getElementById('font-runaway-btn');
  if (!btn) return;
  let firstEscapeTime = null;
  let unlocked = false;

  btn.addEventListener('mouseenter', () => {
    if (unlocked) return;
    const now = Date.now();
    if (!firstEscapeTime) {
      firstEscapeTime = now;
      showSayoriToast('Не трогай настройку шрифта! Попробуй поймай.');
    }

    if (now - firstEscapeTime < 10000) {
      playSfx('hover');
      const rx = (Math.random() - 0.5) * 240;
      const ry = (Math.random() - 0.5) * 90;
      btn.style.transform = `translate(${rx}px, ${ry}px)`;
    } else {
      unlocked = true;
      btn.style.transform = 'translate(0, 0)';
      btn.style.borderColor = 'var(--secondary)';
      showSayoriToast('Ладно, сдаюсь. Нажимай свой шрифт.');
    }
  });

  btn.addEventListener('click', () => {
    if (!unlocked && firstEscapeTime && Date.now() - firstEscapeTime >= 10000) {
      unlocked = true;
      btn.style.transform = 'translate(0, 0)';
    }
    if (!unlocked) return;

    playSfx('mode');
    const html = document.documentElement;
    const nextFont = html.getAttribute('data-font') === 'cyber' ? 'cute' : 'cyber';
    html.setAttribute('data-font', nextFont);
  });
}

function init3DScene() {
  if (typeof THREE === 'undefined') return;
  const canvas = document.getElementById('webgl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.4, 3.2);

  const dirLight = new THREE.DirectionalLight(0xffffff, 2.0);
  dirLight.position.set(1.5, 2.5, 2.5);
  scene.add(dirLight, new THREE.AmbientLight(0xff85a1, 1.1));

  const partGeo = new THREE.BufferGeometry();
  const count = 200;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * 10;
  partGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(
    partGeo,
    new THREE.PointsMaterial({ color: 0xff2a54, size: 0.035, transparent: true, opacity: 0.7 })
  );
  scene.add(particles);
    let loadedModel = null;
  if (THREE.GLTFLoader) {
    const loader = new THREE.GLTFLoader();
    const testVrmUrl = 'https://jsdelivr.net/gh/pixiv/three-vrm@dev/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm';
    loader.load(
      testVrmUrl,
      gltf => {
        loadedModel = gltf.scene;
        loadedModel.position.set(0.85, -0.85, 0);
        loadedModel.scale.setScalar(1.15);
        scene.add(loadedModel);
        const fallback = document.getElementById('avatar-fallback');
        if (fallback) fallback.style.display = 'none';
        const statusEl = document.getElementById('vrm-status');
        if (statusEl) statusEl.textContent = 'Статус: Open-Source 3D VRM загружена!';
      },
      undefined,
      err => {
        console.warn('Ошибка загрузки 3D:', err);
        const statusEl = document.getElementById('vrm-status');
        if (statusEl) statusEl.textContent = 'Ошибка загрузки тестовой 3D-модели.';
      }
    );
  }
  const bindSlider = (id, cb) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', e => cb(parseFloat(e.target.value)));
  };
  bindSlider('dev-x', v => { if (loadedModel) loadedModel.position.x = v; });
  bindSlider('dev-y', v => { if (loadedModel) loadedModel.position.y = v; });
  bindSlider('dev-scale', v => { if (loadedModel) loadedModel.scale.setScalar(v); });
  bindSlider('dev-rot', v => { if (loadedModel) loadedModel.rotation.y = v; });

  let mouseX = 0, mouseY = 0;
  window.addEventListener('mousemove', e => {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    particles.rotation.y = t * 0.04 + mouseX * 0.1;

    if (loadedModel) {
      const baseRot = parseFloat(document.getElementById('dev-rot')?.value || 0);
      const baseY = parseFloat(document.getElementById('dev-y')?.value || -0.85);
      loadedModel.rotation.y = baseRot + mouseX * 0.25;
      loadedModel.position.y = baseY + Math.sin(t * 2) * 0.015;
    }
    renderer.render(scene, camera);
  }
  animate();
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadSiteData();
  initPgrNavigation();
  initRunawayFontButton();
  init3DScene();

  document.getElementById('mode-toggle').addEventListener('click', () => {
    applyMode(currentMode === 'cold' ? 'blush' : 'cold', true);
  });

  document.getElementById('bgm-toggle').addEventListener('click', e => {
    bgmEnabled = !bgmEnabled;
    e.currentTarget.textContent = bgmEnabled ? '🎵' : '🔇';
    if (bgmEnabled) bgmAudio.play().catch(() => {});
    else bgmAudio.pause();
  });

  document.getElementById('sfx-toggle').addEventListener('click', e => {
    sfxEnabled = !sfxEnabled;
    e.currentTarget.textContent = sfxEnabled ? '🔊' : '🔕';
    if (sfxEnabled) playSfx('click');
  });

  const triggerPoke = () => {
    if (!siteData) return;
    playSfx('click');
    const list = siteData.pokePhrases;
    showSayoriToast(list[Math.floor(Math.random() * list.length)]);
  };
  document.getElementById('poke-btn').addEventListener('click', triggerPoke);
  document.getElementById('sayori-stage').addEventListener('click', triggerPoke);

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      playSfx('click');
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  const phaseTexts = [
    '[ФАЗА 01]: Полная блокировка эмоций. Любая попытка диалога пресекается сарказмом.',
    '[ФАЗА 02]: Защитный барьер трещит. Начинает ворчать, но уже не выгоняет из системы.',
    '[ФАЗА 03]: Критический перегрев! Краснеет при каждом клике и путается в словах.'
  ];
  document.querySelectorAll('.phase-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      playSfx('mode');
      document.querySelectorAll('.phase-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('phase-desc').textContent = phaseTexts[Number(btn.dataset.phase)];
    });
  });

  document.getElementById('dev-open').addEventListener('click', () => {
    playSfx('click');
    document.getElementById('dev-modal').classList.remove('hidden');
  });
  document.getElementById('dev-close').addEventListener('click', () => {
    playSfx('click');
    document.getElementById('dev-modal').classList.add('hidden');
  });
});
