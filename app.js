let siteData = null;
let currentMode = 'cold';
let soundEnabled = true;
let audioCtx = null;
let toastTimer = null;

// --- 1. СИНТЕЗАТОР SCI-FI ЗВУКОВ ---
function playSfx(type = 'click') {
  if (!soundEnabled) return;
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

// --- 2. ВСПЛЫВАЮЩАЯ РЕПЛИКА САЙОРИ ---
function showSayoriToast(text) {
  const toast = document.getElementById('sayori-toast');
  const textEl = document.getElementById('toast-text');
  if (!toast || !textEl) return;
  textEl.textContent = text;
  toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.add('hidden'), 3600);
}

// --- 3. ЗАГРУЗКА DATA.JSON ---
async function loadSiteData() {
  try {
    const res = await fetch('data.json?v=' + Date.now());
    siteData = await res.json();
  } catch (e) {
    console.warn('Не удалось загрузить data.json:', e);
    return;
  }

  document.getElementById('dossier-brand').textContent = siteData.profile.brand;
  document.getElementById('dossier-code').textContent = siteData.profile.codeName;
  document.getElementById('dossier-avatar').src = siteData.profile.avatar;
  document.getElementById('hero-avatar-big').src = siteData.profile.avatar;
  document.getElementById('toast-avatar').src = siteData.profile.avatar;

  applyMode('cold', false);
  renderFeatures();
  renderMusic();
  renderLinks();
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
        ? 'Э-эй! Кто разрешал переключать протокол, дурак?!'
        : 'Протокол защиты восстановлен. Не расслабляйся, бака.'
    );
  }
}

function renderFeatures() {
  const grid = document.getElementById('features-grid');
  grid.innerHTML = siteData.features.map(f => `
    <article class="pgr-card feature-item">
      <div>
        <span class="sys-badge">${f.tag}</span>
        <h3>${f.title}</h3>
        <p>${f.desc}</p>
      </div>
      ${f.samples ? `
        <div class="samples-box">
          ${f.samples.map(s => `
            <div class="sample-line">
              <span class="sample-orig">${s.orig}</span>
              <span class="sample-tsun">→ ${s.tsun}</span>
            </div>
          `).join('')}
        </div>
      ` : ''}
      <a href="${f.url}" target="_blank" rel="noopener" class="pgr-btn pgr-btn-primary">
        ${f.btnText}
      </a>
    </article>
  `).join('');
}

function renderMusic() {
  const wrap = document.getElementById('spotify-container');
  wrap.innerHTML = `
    <iframe style="border-radius:12px"
      src="https://spotify.com"
      width="100%" height="352" frameborder="0" allowfullscreen=""
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      loading="lazy"></iframe>
  `;
}

function renderLinks() {
  const grid = document.getElementById('links-grid');
  grid.innerHTML = siteData.links.map(l => `
    <a href="${l.url}" target="_blank" rel="noopener" class="link-card">
      <div>
        <div class="link-code">${l.code}</div>
        <div class="link-name">${l.name}</div>
      </div>
      <div class="link-handle">${l.handle} ↗</div>
    </a>
  `).join('');
}

// --- 4. PGR НАВИГАЦИЯ СО СМЕНОЙ #ССЫЛКИ ---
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
        if (pageCode) pageCode.textContent = idx + '/05';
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

  if (window.location.hash) {
    const initial = document.getElementById(window.location.hash.slice(1));
    if (initial) setTimeout(() => initial.scrollIntoView(), 100);
  }
}

// --- 5. УБЕГАЮЩАЯ 10 СЕКУНД КНОПКА «ШРИФТ» ---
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
      showSayoriToast('Н-не трогай настройку шрифта, бака! Попробуй поймай!');
    }

    if (now - firstEscapeTime < 10000) {
      playSfx('hover');
      const rx = (Math.random() - 0.5) * 260;
      const ry = (Math.random() - 0.5) * 110;
      btn.style.transform = `translate(${rx}px, ${ry}px)`;
    } else {
      unlocked = true;
      btn.style.transform = 'translate(0, 0)';
      btn.style.borderColor = 'var(--secondary)';
      showSayoriToast('Уф, ладно, сдаюсь! Нажимай уже свой шрифт..');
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
    showSayoriToast(
      nextFont === 'cute'
        ? 'П-поставила милый шрифт! Только не думай, что мне нравится!'
        : 'Вернула строгий системный шрифт. Так-то лучше.'
    );
  });
}
// --- 6. 3D ФОН НА THREE.JS ---
function init3DScene() {
  if (typeof THREE === 'undefined') return;
  const canvas = document.getElementById('webgl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 5);

  const partGeo = new THREE.BufferGeometry();
  const count = 220;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * 12;
  partGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(
    partGeo,
    new THREE.PointsMaterial({ color: 0xff2a54, size: 0.04, transparent: true, opacity: 0.75 })
  );
  scene.add(particles);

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
particles.rotation.y = t * 0.05 + mouseX * 0.15;
particles.rotation.x = mouseY * 0.1;
renderer.render(scene, camera);
}
animate();
}
// --- 7. СТАРТ ---
document.addEventListener('DOMContentLoaded', async () => {
await loadSiteData();
initPgrNavigation();
initRunawayFontButton();
init3DScene();
document.getElementById('mode-toggle').addEventListener('click', () => {
applyMode(currentMode === 'cold' ? 'blush' : 'cold', true);
});
document.getElementById('sound-toggle').addEventListener('click', e => {
soundEnabled = !soundEnabled;
e.currentTarget.textContent = soundEnabled ? '🔊' : '🔇';
if (soundEnabled) playSfx('click');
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
document.body.addEventListener('mouseover', e => {
if (e.target.closest('.pgr-btn, .link-card, .tab-btn')) playSfx('hover');
});
});
