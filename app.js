import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { VRMLoaderPlugin } from '@pixiv/three-vrm';

let siteData = null;
let currentMode = 'cold';
let soundEnabled = true;
let audioCtx = null;
let toastTimer = null;

// --- 1. СИНТЕЗАТОР SCI-FI ЗВУКОВ (WEB AUDIO API) ---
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
      osc.frequency.setValueAtTime(720, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.04);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.045);
    } else if (type === 'mode') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.14);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(520, now);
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

// --- 3. ЗАГРУЗКА DATA.JSON И РЕНДЕР ---
async function loadSiteData() {
  const res = await fetch('data.json?v=' + Date.now());
  siteData = await res.json();

  document.getElementById('dossier-brand').textContent = siteData.profile.brand;
  document.getElementById('dossier-code').textContent = siteData.profile.codeName;
  document.getElementById('dossier-avatar').src = siteData.profile.avatar;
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
  const id = siteData.profile.spotifyPlaylistId;
  wrap.innerHTML = `
    <iframe style="border-radius:12px"
      src="https://spotify.com{id}?utm_source=generator&theme=0"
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

// --- 4. ПОЛНОЭКРАННЫЙ СКРОЛЛ И СМЕНА #ХЭША КАК В PGR ---
function initPgrNavigation() {
  const container = document.getElementById('snap-container');
  const sections = document.querySelectorAll('.snap-section');
  const navLinks = document.querySelectorAll('.hud-nav a');
  const sideDots = document.querySelectorAll('.pgr-side-dots .dot');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('data-hash');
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

// --- 6. 3D СЦЕНА (THREE.JS + АВТОПОДХВАТ ASSETS/SAYORI.VRM) ---
function init3DScene() {
  const canvas = document.getElementById('webgl-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 1.35, 3.2);

  const light = new THREE.DirectionalLight(0xffffff, 1.8);
  light.position.set(1.5, 2.5, 2.5);
  scene.add(light, new THREE.AmbientLight(0xff85a1, 0.9));

  // Неоновые частицы фона
  const partGeo = new THREE.BufferGeometry();
  const count = 160;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) pos[i] = (Math.random() - 0.5) * 9;
  partGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const particles = new THREE.Points(
    partGeo,
    new THREE.PointsMaterial({ color: 0xff2a54, size: 0.03, transparent: true, opacity: 0.7 })
  );
  scene.add(particles);

  // Резервный голографический кристалл, если sayori.vrm ещё не загружена в assets/
  const holoGroup = new THREE.Group();
  holoGroup.position.set(0.85, 1.3, 0);
  const coreMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.48, 0),
    new THREE.MeshStandardMaterial({ color: 0xff2a54, wireframe: true, emissive: 0xff2a54, emissiveIntensity: 0.6 })
  );
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.012, 12, 64),
new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.6 })
);
ringMesh.rotation.x = Math.PI / 3;
holoGroup.add(coreMesh, ringMesh);
scene.add(holoGroup);
let loadedVrm = null;
const loader = new GLTFLoader();
loader.register(parser => new VRMLoaderPlugin(parser));
loader.load(
'assets/sayori.vrm',
gltf => {
loadedVrm = gltf.userData.vrm;
loadedVrm.scene.position.set(0.85, 0.15, 0);
loadedVrm.scene.rotation.y = Math.PI;
scene.remove(holoGroup);
scene.add(loadedVrm.scene);
document.getElementById('stage-hint').textContent = '[3D VRM ACTIVE]';
},
undefined,
() => {
// Если файла assets/sayori.vrm пока нет — работает голограмма
}
);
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
const dt = clock.getDelta();
const elapsed = clock.getElapsedTime();
particles.rotation.y = elapsed * 0.04;
if (loadedVrm) {
loadedVrm.update(dt);
loadedVrm.scene.rotation.y = Math.PI + mouseX * 0.22;
loadedVrm.scene.position.y = 0.15 + Math.sin(elapsed * 2) * 0.015;
} else {
coreMesh.rotation.y = elapsed * 0.7;
coreMesh.rotation.x = Math.sin(elapsed) * 0.3 + mouseY * 0.3;
ringMesh.rotation.z = -elapsed * 0.5;
holoGroup.position.y = 1.3 + Math.sin(elapsed * 2) * 0.06;
}
renderer.render(scene, camera);
}
animate();
}
// --- 7. ИНИЦИАЛИЗАЦИЯ СОБЫТИЙ ---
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
const phrase = list[Math.floor(Math.random() * list.length)];
showSayoriToast(phrase);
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
document.querySelectorAll('.pgr-btn, .link-card').forEach(el => {
el.addEventListener('mouseenter', () => playSfx('hover'));
});
});
