// Scène 3D procédurale (aucun modèle externe → fonctionne hors ligne) :
// coupe de la Manche avec mer animée, faune, ferry, falaises, et la navette dans le tunnel.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/* ---------- dimensions du monde ---------- */
const COAST = 38; // les falaises commencent à |x| = 38
const WORLD = 90; // demi-longueur du tunnel
const SEABED = -8;
const TUNNEL_Y = -14;
const TUNNEL_R = 2.4;
const FRONT_Z = 2.5; // plan de coupe
const RAIL_Y = TUNNEL_Y - 1.48;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

/* ---------- textures procédurales ---------- */
function canvasTex(w, h, draw, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.anisotropy = 4;
  return t;
}

function strataTexture(repeat, white = false) {
  return canvasTex(512, 256, (g, w, h) => {
    // Couches de craie bleue / marne : bandes horizontales irrégulières.
    const bands = white ? ['#f1efe6', '#e7e3d6', '#f6f4ec', '#dcd7c6'] : ['#b9ad8f', '#a89c7c', '#c4b998', '#8f8468', '#b3a785', '#9c9073'];
    let y = 0;
    while (y < h) {
      const bh = 8 + Math.random() * 34;
      g.fillStyle = bands[Math.floor(Math.random() * bands.length)];
      g.fillRect(0, y, w, bh + 1);
      y += bh;
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(${white ? '120,110,90' : '60,50,35'},${Math.random() * 0.18})`;
      g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
    if (!white) for (let i = 0; i < 40; i++) { // silex
      g.fillStyle = 'rgba(40,40,48,0.55)';
      g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 2 + Math.random() * 4, 1.5 + Math.random() * 2, 0, 0, Math.PI * 2); g.fill();
    }
  }, { repeat });
}

function concreteTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8a8f98'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      const v = 110 + Math.random() * 60;
      g.fillStyle = `rgba(${v},${v},${v + 6},0.25)`;
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
    g.fillStyle = '#3d4149'; g.fillRect(0, 0, w, 5); // joint entre voussoirs
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(w / 2, 0, 3, h);
  }, { repeat: [3, WORLD] });
}

function glowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  return canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
}

function cloudTexture() {
  return canvasTex(256, 128, (g, w, h) => {
    for (let i = 0; i < 26; i++) {
      const x = w * (0.18 + Math.random() * 0.64), y = h * (0.42 + Math.random() * 0.3), r = 18 + Math.random() * 34;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
  });
}

function flagTexture(kind) {
  return canvasTex(240, 150, (g, w, h) => {
    if (kind === 'fr') {
      ['#1d4ea2', '#ffffff', '#c8102e'].forEach((c, i) => { g.fillStyle = c; g.fillRect((i * w) / 3, 0, w / 3 + 1, h); });
      return;
    }
    g.fillStyle = '#012169'; g.fillRect(0, 0, w, h);
    const diag = (lw, col) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); };
    diag(30, '#ffffff'); diag(10, '#c8102e');
    g.fillStyle = '#ffffff'; g.fillRect(w / 2 - 25, 0, 50, h); g.fillRect(0, h / 2 - 25, w, 50);
    g.fillStyle = '#c8102e'; g.fillRect(w / 2 - 15, 0, 30, h); g.fillRect(0, h / 2 - 15, w, 30);
  });
}

function shaftTexture() {
  return canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(190,235,255,0.55)'); gr.addColorStop(1, 'rgba(190,235,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sx = g.createLinearGradient(0, 0, w, 0);
    sx.addColorStop(0, 'rgba(0,0,0,1)'); sx.addColorStop(0.5, 'rgba(0,0,0,0)'); sx.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = sx; g.fillRect(0, 0, w, h);
  });
}

function signTexture(text) {
  return canvasTex(512, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.font = '700 38px Outfit, system-ui, sans-serif';
    g.fillStyle = '#1d4ea2'; g.textBaseline = 'middle';
    g.fillText(text, 12, h / 2 + 2);
  });
}

/* ---------- houle ---------- */
const ripples = [];
function waveH(x, z, t) {
  let h = 0.34 * Math.sin(x * 0.17 + t * 1.05)
    + 0.22 * Math.sin(x * 0.07 - z * 0.21 + t * 0.72)
    + 0.13 * Math.sin((x + z) * 0.42 + t * 1.85)
    + 0.05 * Math.sin(x * 1.25 - t * 2.6 + z * 0.8);
  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    const age = t - r.t;
    const d = Math.hypot(x - r.x, z - r.z);
    const front = d - age * 7;
    h += 0.75 * Math.exp(-age * 1.1) * Math.exp(-(front * front) * 0.35) * Math.cos(d * 1.8 - age * 9);
  }
  return h;
}

/* ---------- navette ---------- */
function buildTrain(envIntensity) {
  const g = new THREE.Group();
  const W = 1.7, H = 2.1;
  const mats = {
    body: new THREE.MeshPhysicalMaterial({ color: 0xe9edf3, metalness: 0.55, roughness: 0.26, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: envIntensity }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1b2130, metalness: 0.6, roughness: 0.55 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9aa3ae, metalness: 0.95, roughness: 0.3 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc8102e, metalness: 0.3, roughness: 0.35 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x1d4ea2, metalness: 0.3, roughness: 0.35 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a1424, metalness: 0.9, roughness: 0.04, clearcoat: 1, envMapIntensity: envIntensity * 1.5 }),
    windows: new THREE.MeshStandardMaterial({ color: 0x2b1d08, emissive: 0xffc56e, emissiveIntensity: 1.4, roughness: 0.4 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4d6, emissiveIntensity: 4 }),
    tail: new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2030, emissiveIntensity: 3 }),
  };
  const wheels = [];
  const sign = signTexture('MISSION · MANCHE');
  const signMat = new THREE.MeshBasicMaterial({ map: sign, transparent: true, depthWrite: false });
  const bodyY = 0.55 + H / 2;

  const addBogies = (parent, L) => {
    [-1, 1].forEach((s) => {
      const bx = s * (L / 2 - 1.25);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2, 0.28, W - 0.3), mats.dark);
      frame.position.set(bx, 0.42, 0);
      parent.add(frame);
      [-0.62, 0.62].forEach((dx) => [-0.66, 0.66].forEach((dz) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.13, 20), mats.steel);
        w.rotation.x = Math.PI / 2;
        w.position.set(bx + dx, 0.32, dz);
        parent.add(w); wheels.push(w);
      }));
    });
  };

  const addSides = (parent, L, x0 = 0) => {
    const stripeR = new THREE.Mesh(new THREE.BoxGeometry(L - 0.3, 0.13, W + 0.02), mats.red);
    stripeR.position.set(x0, 0.95, 0); parent.add(stripeR);
    const stripeB = new THREE.Mesh(new THREE.BoxGeometry(L - 0.3, 0.09, W + 0.02), mats.blue);
    stripeB.position.set(x0, 1.12, 0); parent.add(stripeB);
    const under = new THREE.Mesh(new THREE.BoxGeometry(L - 0.5, 0.32, W - 0.25), mats.dark);
    under.position.set(x0, 0.6, 0); parent.add(under);
  };

  const carriage = (L) => {
    const c = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(L, H, W, 3, 0.2), mats.body);
    body.position.y = bodyY; c.add(body);
    const band = new THREE.Mesh(new THREE.BoxGeometry(L - 0.9, 0.46, W + 0.015), mats.windows);
    band.position.y = bodyY + 0.42; c.add(band);
    // Montants entre les fenêtres.
    const n = Math.floor((L - 0.9) / 0.85);
    const pil = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.5, W + 0.03), mats.body, n + 1);
    const m = new THREE.Matrix4();
    for (let i = 0; i <= n; i++) { m.makeTranslation(-(L - 0.9) / 2 + (i * (L - 0.9)) / n, bodyY + 0.42, 0); pil.setMatrixAt(i, m); }
    c.add(pil);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(L * 0.5, 0.14, 0.9), mats.dark);
    roof.position.y = bodyY + H / 2 + 0.05; c.add(roof);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.4), signMat);
    s.position.set(-L / 2 + 2.1, 1.42, W / 2 + 0.02); c.add(s);
    addSides(c, L);
    addBogies(c, L);
    return c;
  };

  const loco = (front) => {
    const c = new THREE.Group();
    const L = 5;
    const body = new THREE.Mesh(new RoundedBoxGeometry(L, H, W, 3, 0.2), mats.body);
    body.position.y = bodyY; c.add(body);
    // Nez profilé : profil latéral extrudé sur la largeur.
    const p = new THREE.Shape();
    p.moveTo(0, 0); p.lineTo(1.0, 0);
    p.quadraticCurveTo(1.75, 0.05, 1.75, 0.65);
    p.lineTo(1.05, H * 0.93);
    p.quadraticCurveTo(0.55, H, 0, H);
    p.closePath();
    const ng = new THREE.ExtrudeGeometry(p, { depth: W - 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 10 });
    ng.translate(L / 2 - 0.1, 0.55, -(W - 0.16) / 2);
    c.add(new THREE.Mesh(ng, mats.body));
    // Pare-brise posé sur la pente du nez.
    const a = new THREE.Vector2(1.75, 0.65), b = new THREE.Vector2(1.05, H * 0.93);
    const dir = b.clone().sub(a);
    const ws = new THREE.Mesh(new THREE.BoxGeometry(dir.length() * 0.72, 0.05, W * 0.86), mats.glass);
    const mid = a.clone().add(dir.clone().multiplyScalar(0.56));
    const nrm = new THREE.Vector2(-dir.y, dir.x).normalize().multiplyScalar(-0.05);
    ws.position.set(L / 2 - 0.1 + mid.x + nrm.x, 0.55 + mid.y + nrm.y, 0);
    ws.rotation.z = Math.atan2(dir.y, dir.x);
    c.add(ws);
    const side = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, W + 0.015), mats.glass);
    side.position.set(L / 2 - 0.9, bodyY + 0.42, 0); c.add(side);
    // Phares (avant) ou feux rouges (arrière, une fois retournée).
    [-0.52, 0.52].forEach((z) => {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), front ? mats.lamp : mats.tail);
      l.position.set(L / 2 + 1.58, 0.95, z); c.add(l);
    });
    addSides(c, L + 1.4, 0.7);
    addBogies(c, L);
    // Pantographe.
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1), mats.steel);
    arm.position.set(-0.6, bodyY + H / 2 + 0.45, 0); arm.rotation.z = 0.9; c.add(arm);
    const arm2 = arm.clone(); arm2.position.x = -0.1; arm2.rotation.z = -0.9; c.add(arm2);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 1.2), mats.steel);
    shoe.position.set(-0.35, bodyY + H / 2 + 0.85, 0); c.add(shoe);
    if (!front) c.rotation.y = Math.PI;
    return c;
  };

  // Assemblage de l'avant (x = 0) vers l'arrière (x négatif).
  const GAP = 0.32;
  let x = 0;
  const head = loco(true); head.position.x = x - 2.5; g.add(head); x -= 5 + GAP;
  for (let i = 0; i < 4; i++) {
    const L = 7;
    const c = carriage(L); c.position.x = x - L / 2; g.add(c);
    const bell = new THREE.Mesh(new THREE.BoxGeometry(GAP + 0.1, H - 0.5, W - 0.3), mats.dark);
    bell.position.set(x + GAP / 2, bodyY, 0); g.add(bell);
    x -= L + GAP;
  }
  const rear = loco(false); rear.position.x = x - 2.5; g.add(rear); x -= 5;
  const length = -x + 1.7; // l'avant dépasse de ~1,7 (nez)

  // Lumières embarquées : phare (éclaire le tunnel devant) et éclairage intérieur.
  const spot = new THREE.SpotLight(0xfff1d0, 60, 34, 0.55, 0.6, 1.4);
  spot.position.set(1.5, 1.0, 0);
  const tgt = new THREE.Object3D(); tgt.position.set(14, 0.6, 0);
  g.add(spot, tgt); spot.target = tgt;
  const inner = new THREE.PointLight(0xffc977, 10, 16, 1.6);
  inner.position.set(-length / 2, 2.6, 1.2);
  g.add(inner);

  const spin = (dx) => wheels.forEach((w) => { w.rotation.y -= dx / 0.32; });
  return { group: g, wheels, mats, spot, inner, length, spin };
}

/* ---------- ferry ---------- */
function buildFerry() {
  const g = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-3.2, 1.1); hullShape.lineTo(3.6, 1.1);
  hullShape.quadraticCurveTo(3.1, -0.1, 2.3, -0.45);
  hullShape.lineTo(-3.0, -0.45); hullShape.lineTo(-3.2, 1.1);
  const hg = new THREE.ExtrudeGeometry(hullShape, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  hg.translate(0, 0, -0.75);
  const hull = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x14305a, roughness: 0.5, metalness: 0.2 }));
  g.add(hull);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 1.66), new THREE.MeshStandardMaterial({ color: 0xc8102e }));
  stripe.position.set(0.2, 0.85, 0); g.add(stripe);
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.35 });
  const d1 = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.9, 1.45, 2, 0.12), white); d1.position.set(-0.2, 1.6, 0); g.add(d1);
  const d2 = new THREE.Mesh(new RoundedBoxGeometry(3, 0.7, 1.3, 2, 0.12), white); d2.position.set(-0.4, 2.35, 0); g.add(d2);
  const win = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 1.47), new THREE.MeshStandardMaterial({ color: 0x0a1424, emissive: 0xffd28a, emissiveIntensity: 0.5 }));
  win.position.set(-0.2, 1.7, 0); g.add(win);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 1.32), new THREE.MeshPhysicalMaterial({ color: 0x0a1424, metalness: 0.8, roughness: 0.1 }));
  bridge.position.set(0.95, 2.45, 0); g.add(bridge);
  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1, 16), new THREE.MeshStandardMaterial({ color: 0xc8102e, roughness: 0.4 }));
  funnel.position.set(-1.3, 3.1, 0); g.add(funnel);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x111111 }));
  cap.position.set(-1.3, 3.65, 0); g.add(cap);
  g.scale.setScalar(0.85);
  return g;
}

/* ---------- poisson (géométrie fusionnée) ---------- */
function fishGeometry() {
  const body = new THREE.SphereGeometry(0.5, 14, 10); body.scale(1, 0.42, 0.2);
  const tail = new THREE.ConeGeometry(0.24, 0.42, 4); tail.rotateZ(Math.PI / 2); tail.scale(1, 1, 0.25); tail.translate(-0.62, 0, 0);
  const fin = new THREE.ConeGeometry(0.12, 0.3, 3); fin.scale(1.4, 1, 0.2); fin.translate(0.02, 0.24, 0);
  [body, tail, fin].forEach((x) => x.deleteAttribute('uv'));
  return mergeGeometries([body.toNonIndexed(), tail.toNonIndexed(), fin.toNonIndexed()]);
}

/* ======================================================================= */

function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    ms.forEach((mt) => { Object.values(mt).forEach((v) => v?.isTexture && v.dispose()); mt.dispose(); });
  });
}

export class ChannelScene {
  constructor(container, opts = {}) {
    this.container = container;
    this.mode = opts.mode || 'hero';
    this.framing = opts.framing || 'default';
    this.reduced = !!opts.reducedMotion;
    this.onTrainClick = opts.onTrainClick;
    this.onHover = opts.onHover;
    this.sfx = opts.sfx || {};
    this.night = !!opts.night;
    this.disposed = false;

    const w = container.clientWidth || 600, h = container.clientHeight || 400;
    const mobile = w < 700;
    const renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'scene3d-canvas';
    container.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = this.envTex;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 600);
    this.cam = { yaw: 0, pitch: 0.07, dist: this.mode === 'hero' ? 46 : 30, tx: 0, ty: -6, userYaw: 0, userPitch: 0, px: 0, py: 0 };

    this.time = 0;
    this.speed = 10;
    this.trainX = this.mode === 'hero' ? 14 : -60; // le train est visible dès la première image
    this.journey = null;
    this.zoneDim = 0;
    this.shakeT = 0;
    this.hornFlash = 0;
    this.hoverTarget = null;

    this.buildSky();
    this.buildLights();
    this.buildGround();
    this.buildTunnel();
    this.buildSea();
    this.buildLife();
    this.buildCoasts();
    const t = buildTrain(1.2);
    this.train = t;
    t.group.position.set(this.trainX, RAIL_Y, 0);
    scene.add(t.group);

    this.ferry = buildFerry();
    this.ferry.position.set(-10, 0, -7);
    scene.add(this.ferry);
    this.ferryBoost = 0;

    // Post-traitement : halo lumineux sur les sources émissives.
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.55, 0.55, 0.86);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.setSize(w, h);

    this.applyNight(this.night, true);
    this.bindEvents();
    this.updateCamera(1);
    this.tick = this.tick.bind(this);
    this.clock = new THREE.Clock();
    this.visible = true;
    this.renderFrames = 2;
    this.start();
    this.loadModels();
  }

  /* ----- construction ----- */
  buildSky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x2f6fc4) }, horizon: { value: new THREE.Color(0xc6def0) },
        sunDir: { value: new THREE.Vector3(0.4, 0.35, -0.85).normalize() }, sunColor: { value: new THREE.Color(0xfff0c8) },
      },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 horizon; uniform vec3 sunDir; uniform vec3 sunColor; varying vec3 vDir;
        void main(){ float h = clamp(vDir.y*1.6+0.05,0.0,1.0); vec3 c = mix(horizon, top, pow(h,0.7));
        float s = max(dot(normalize(vDir), sunDir),0.0); c += sunColor * (pow(s,600.0)*2.5 + pow(s,12.0)*0.25);
        gl_FragColor = vec4(c,1.0); }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog(0xc6def0, 110, 320);

    // Étoiles (visibles de nuit).
    const n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, ph = Math.random() * 0.45 + 0.05;
      pos.set([Math.cos(th) * Math.cos(ph) * 350, Math.sin(ph) * 350, Math.sin(th) * Math.cos(ph) * 350], i * 3);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    this.scene.add(this.stars);

    // Nuages.
    const ct = cloudTexture();
    this.clouds = [];
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.85, depthWrite: false, fog: true }));
      const sc = 14 + Math.random() * 18;
      s.scale.set(sc, sc / 2, 1);
      s.position.set(-120 + Math.random() * 240, 12 + Math.random() * 12, -50 - Math.random() * 60);
      s.userData.v = 0.4 + Math.random() * 0.8;
      this.scene.add(s); this.clouds.push(s);
    }
  }

  buildLights() {
    this.hemi = new THREE.HemisphereLight(0xcfe6ff, 0x3a3326, 0.9);
    this.sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
    this.sun.position.set(30, 40, 25);
    this.scene.add(this.hemi, this.sun);
  }

  buildGround() {
    const chalk = (w, h, d, x, y, z, white = false) => {
      const tex = strataTexture([Math.max(1, Math.round(w / 14)), Math.max(1, h / 6)], white);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }));
      m.position.set(x, y, z);
      this.scene.add(m);
      return m;
    };
    const L = WORLD * 2 + 160;
    const top = TUNNEL_Y + TUNNEL_R + 0.2, bot = TUNNEL_Y - TUNNEL_R - 0.2;
    chalk(L, SEABED - top, 12.5, 0, (SEABED + top) / 2, -3.75);
    chalk(L, bot + 26, 12.5, 0, (bot - 26) / 2, -3.75);
    chalk(L, top - bot, 7.6, 0, TUNNEL_Y, -6.2);

    // Fond marin : sable bosselé.
    const sg = new THREE.PlaneGeometry(COAST * 2, 12.5, 120, 20);
    sg.rotateX(-Math.PI / 2);
    const p = sg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i) - 3.75;
      const edge = clamp((FRONT_Z - z) / 1.2, 0, 1) * clamp((COAST - Math.abs(x)) / 2, 0, 1);
      p.setY(i, (0.25 * Math.sin(x * 0.6) * Math.cos(z * 0.8) + 0.12 * Math.sin(x * 2.1 + z)) * edge + 0.05);
    }
    sg.translate(0, SEABED, -3.75);
    sg.computeVertexNormals();
    const sand = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#c9b48a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) { const v = Math.random(); g.fillStyle = `rgba(${v > 0.5 ? '255,245,220' : '90,70,40'},${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    }, { repeat: [16, 3] });
    this.scene.add(new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ map: sand, roughness: 1 })));

    // Rochers.
    const rg = new THREE.IcosahedronGeometry(0.6, 1);
    const rp = rg.attributes.position;
    for (let i = 0; i < rp.count; i++) { const k = 0.75 + Math.random() * 0.4; rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k * 0.7, rp.getZ(i) * k); }
    rg.computeVertexNormals();
    const rocks = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x5d6168, roughness: 0.9, flatShading: true }), 46);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < 46; i++) {
      q.setFromEuler(new THREE.Euler(Math.random(), Math.random() * 6, Math.random()));
      const k = 0.4 + Math.random() * 1.3; s.set(k, k, k);
      v.set(-COAST + 2 + Math.random() * (COAST * 2 - 4), SEABED + 0.1, -9 + Math.random() * 10.5);
      m.compose(v, q, s); rocks.setMatrixAt(i, m);
    }
    this.scene.add(rocks);
  }

  buildTunnel() {
    const L = WORLD * 2 + 160;
    const tg = new THREE.CylinderGeometry(TUNNEL_R, TUNNEL_R, L, 48, 1, true, Math.PI / 2, Math.PI);
    tg.rotateZ(Math.PI / 2);
    tg.translate(0, TUNNEL_Y, 0);
    this.tunnelMat = new THREE.MeshStandardMaterial({ map: concreteTexture(), color: 0x9aa0aa, roughness: 0.85, side: THREE.BackSide });
    this.scene.add(new THREE.Mesh(tg, this.tunnelMat));

    const bed = new THREE.Mesh(new THREE.BoxGeometry(L, 0.6, 4.6), new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.95 }));
    bed.position.set(0, RAIL_Y - 0.42, 0.2); this.scene.add(bed);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(L, 0.18, 0.7), new THREE.MeshStandardMaterial({ color: 0x777d86, roughness: 0.8 }));
    walk.position.set(0, TUNNEL_Y - 0.5, -1.75); this.scene.add(walk);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 1, roughness: 0.22 });
    [-0.66, 0.66].forEach((z) => { const r = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 0.08), railMat); r.position.set(0, RAIL_Y - 0.06, z); this.scene.add(r); });
    const nS = Math.floor(L / 0.75);
    const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.1, 1.9), new THREE.MeshStandardMaterial({ color: 0x3a3631, roughness: 1 }), nS);
    const m = new THREE.Matrix4();
    for (let i = 0; i < nS; i++) { m.makeTranslation(-L / 2 + i * 0.75, RAIL_Y - 0.15, 0); sl.setMatrixAt(i, m); }
    this.scene.add(sl);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, L, 6), railMat);
    wire.rotation.z = Math.PI / 2; wire.position.set(0, TUNNEL_Y + 2.05, 0); this.scene.add(wire);

    // Lampes de tunnel (émissives → halo du bloom).
    const nL = Math.floor(L / 4.5);
    this.lampMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffcf86, emissiveIntensity: 3 });
    const lamps = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.1, 0.12), this.lampMat, nL);
    const ang = 0.75;
    for (let i = 0; i < nL; i++) {
      m.makeTranslation(-L / 2 + i * 4.5, TUNNEL_Y + Math.cos(ang) * (TUNNEL_R - 0.08), -Math.sin(ang) * (TUNNEL_R - 0.08));
      lamps.setMatrixAt(i, m);
    }
    this.scene.add(lamps);
    // Panneaux de signalisation verts (issues de secours) tous les 15 m.
    const exitMat = new THREE.MeshStandardMaterial({ color: 0x003311, emissive: 0x18d36b, emissiveIntensity: 2 });
    const nE = Math.floor(L / 15);
    const exits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.2, 0.05), exitMat, nE);
    for (let i = 0; i < nE; i++) { m.makeTranslation(-L / 2 + 7 + i * 15, TUNNEL_Y - 0.1, -2.3); exits.setMatrixAt(i, m); }
    this.scene.add(exits);
  }

  buildSea() {
    // Surface : grille déformée chaque image (houle + ondes de clic) avec écume sur les crêtes.
    const geo = new THREE.PlaneGeometry(COAST * 2 + 12, 72, 160, 90);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, FRONT_Z - 36);
    const n = geo.attributes.position.count;
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.seaBase = Float32Array.from(geo.attributes.position.array);
    this.seaMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.1, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.94, envMapIntensity: 1.3 });
    this.sea = new THREE.Mesh(geo, this.seaMat);
    this.scene.add(this.sea);
    this.seaDeep = new THREE.Color(0x0e4f80);
    this.seaFoam = new THREE.Color(0xe9f6ff);

    // Face de coupe de l'eau : le haut suit la houle, dégradé vers les profondeurs.
    const fg = new THREE.PlaneGeometry(COAST * 2, -SEABED, 150, 1);
    const fc = new Float32Array(fg.attributes.position.count * 3);
    const topC = new THREE.Color(0x3aa6cf), botC = new THREE.Color(0x0a2c55);
    for (let i = 0; i < fg.attributes.position.count; i++) (i <= 150 ? topC : botC).toArray(fc, i * 3);
    fg.setAttribute('color', new THREE.BufferAttribute(fc, 3));
    fg.translate(0, SEABED / 2, FRONT_Z);
    this.front = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
    this.front.renderOrder = 2;
    this.scene.add(this.front);
    // Fond de la colonne d'eau.
    const bg = new THREE.PlaneGeometry(COAST * 2, -SEABED + 1, 1, 1);
    const bc = new Float32Array(12);
    [0x1c6d9c, 0x1c6d9c, 0x06203f, 0x06203f].forEach((c, i) => new THREE.Color(c).toArray(bc, i * 3));
    bg.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    const back = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    back.position.set(0, SEABED / 2 + 0.5, -10);
    this.scene.add(back);

    // Rayons de lumière sous l'eau.
    const st = shaftTexture();
    this.shafts = [];
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 9), new THREE.MeshBasicMaterial({ map: st, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.4, fog: false }));
      s.position.set(-30 + i * 10 + Math.random() * 4, -4.2, -4 + Math.random() * 4);
      s.rotation.z = 0.28;
      s.userData.ph = Math.random() * 6;
      this.scene.add(s); this.shafts.push(s);
    }
  }

  buildLife() {
    // Bancs de poissons.
    const fg = fishGeometry();
    const fm = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.55, roughness: 0.3 });
    const N = 42;
    this.fish = new THREE.InstancedMesh(fg, fm, N);
    this.fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const palette = [0xa9c4dd, 0xd9e4ee, 0xf2b04c, 0x8fb5d6, 0xe8875a];
    this.schools = [0, 1, 2].map((i) => ({ cx: -20 + i * 20, y: -2.5 - i * 1.6, z: -6 + i * 2.5, amp: 9 + i * 4, sp: 0.18 + i * 0.05, ph: i * 2, scatter: 0 }));
    this.fishData = [];
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const sch = i % 3;
      this.fishData.push({ sch, ox: (Math.random() - 0.5) * 4, oy: (Math.random() - 0.5) * 1.6, oz: (Math.random() - 0.5) * 2.5, ph: Math.random() * 6, s: 0.45 + Math.random() * 0.35, vx: 0, vy: 0, vz: 0 });
      c.setHex(palette[(sch * 2 + (i % 2)) % palette.length]);
      this.fish.setColorAt(i, c);
    }
    this.scene.add(this.fish);

    // Algues : ondulation calculée dans le shader.
    const kg = new THREE.PlaneGeometry(0.28, 2.2, 1, 8); kg.translate(0, 1.1, 0);
    const km = new THREE.MeshStandardMaterial({ color: 0x3f7d3a, roughness: 0.8, side: THREE.DoubleSide });
    this.kelpUniform = { value: 0 };
    km.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.kelpUniform;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
        float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z;
        float k = pow(uv.y, 1.6);
        transformed.x += sin(uTime * 1.3 + ph) * 0.45 * k;
        transformed.z += cos(uTime * 0.9 + ph) * 0.2 * k;`);
    };
    const NK = 70;
    const kelp = new THREE.InstancedMesh(kg, km, NK);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
    const kc = new THREE.Color();
    for (let i = 0; i < NK; i++) {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * Math.PI);
      const k = 0.6 + Math.random() * 1.2; s.set(1, k, 1);
      v.set(-COAST + 1 + Math.random() * (COAST * 2 - 2), SEABED, -9 + Math.random() * 10);
      m.compose(v, q, s); kelp.setMatrixAt(i, m);
      kc.setHSL(0.26 + Math.random() * 0.08, 0.45, 0.25 + Math.random() * 0.15); kelp.setColorAt(i, kc);
    }
    this.scene.add(kelp);

    // Bulles.
    const NB = 160;
    const bp = new Float32Array(NB * 3);
    this.bubbleSpeed = new Float32Array(NB);
    for (let i = 0; i < NB; i++) {
      bp.set([-COAST + Math.random() * COAST * 2, SEABED + Math.random() * -SEABED, -9 + Math.random() * 11], i * 3);
      this.bubbleSpeed[i] = 0.4 + Math.random() * 0.9;
    }
    const bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    this.bubbles = new THREE.Points(bgeo, new THREE.PointsMaterial({ map: glowTexture('rgba(220,245,255,0.95)', 'rgba(220,245,255,0)'), size: 0.22, transparent: true, depthWrite: false, opacity: 0.8 }));
    this.scene.add(this.bubbles);
    this.bubbleCursor = 0;

    // Mouettes.
    this.gulls = [];
    const gm = new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.6, side: THREE.DoubleSide });
    const tipM = new THREE.MeshStandardMaterial({ color: 0x333a44, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const b = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), gm); body.scale.set(2.2, 1, 1); b.add(body);
      const wing = (side) => {
        const pv = new THREE.Group();
        const w = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.95), gm); w.rotation.x = -Math.PI / 2; w.position.z = side * 0.48; pv.add(w);
        const tip = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.25), tipM); tip.rotation.x = -Math.PI / 2; tip.position.set(-0.04, 0.001, side * 0.88); pv.add(tip);
        b.add(pv); return pv;
      };
      b.userData = { l: wing(1), r: wing(-1), r0: 8 + Math.random() * 10, cx: -20 + Math.random() * 40, y: 6 + Math.random() * 4, sp: 0.25 + Math.random() * 0.2, ph: Math.random() * 6 };
      this.scene.add(b); this.gulls.push(b);
    }

    // Fumée du ferry.
    this.smokeTex = glowTexture('rgba(235,235,240,0.7)', 'rgba(235,235,240,0)');
    this.smoke = [];
  }

  buildCoasts() {
    this.cliffMats = [];
    this.landMeshes = [];
    this.treeSpots = [];
    const land = (side) => {
      const x0 = side * COAST, w = 120, cx = x0 + side * (w / 2);
      const topY = side < 0 ? 2.2 : 4.2; // falaises de Douvres plus hautes
      const cliffMat = new THREE.MeshStandardMaterial({ map: strataTexture([4, 2], true), roughness: 0.9 });
      this.cliffMats.push(cliffMat);
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(w, topY - SEABED + 4, 60), cliffMat);
      cliff.position.set(cx, (topY + SEABED - 4) / 2, FRONT_Z - 30);
      this.scene.add(cliff); this.landMeshes.push(cliff);
      const grass = new THREE.Mesh(new RoundedBoxGeometry(w + 0.6, 0.5, 60.6, 2, 0.2), new THREE.MeshStandardMaterial({ color: side < 0 ? 0x5f8f3e : 0x6a9a45, roughness: 0.95 }));
      grass.position.set(cx - side * 0.3, topY + 0.15, FRONT_Z - 30);
      this.scene.add(grass); this.landMeshes.push(grass);
      return topY;
    };
    const frY = land(-1), ukY = land(1);

    // Arbres (France).
    const trunk = new THREE.CylinderGeometry(0.08, 0.12, 0.7, 6); trunk.translate(0, 0.35, 0);
    const crown = new THREE.ConeGeometry(0.55, 1.5, 7); crown.translate(0, 1.3, 0);
    const tm = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: 0x5a4030 }), 30);
    const cm = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: 0x2f6b34, roughness: 0.9, flatShading: true }), 30);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 30; i++) {
      const side = i < 18 ? -1 : 1;
      const x = side * (COAST + 3 + Math.random() * 24), z = FRONT_Z - 2 - Math.random() * 30, k = 0.7 + Math.random() * 0.7;
      m.makeScale(k, k, k).setPosition(x, (side < 0 ? frY : ukY) + 0.4, z);
      this.treeSpots.push({ x, z, k });
      tm.setMatrixAt(i, m); cm.setMatrixAt(i, m);
    }
    this.scene.add(tm, cm);
    this.trees = [tm, cm];

    // Phare sur la falaise anglaise, faisceau tournant.
    const lh = new THREE.Group();
    const stripes = canvasTex(64, 256, (g, w, h) => { for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#c8102e' : '#ffffff'; g.fillRect(0, (i * h) / 6, w, h / 6 + 1); } });
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 4, 20), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 }));
    tower.position.y = 2; lh.add(tower);
    this.beaconMat = new THREE.MeshStandardMaterial({ color: 0x332200, emissive: 0xffe9a8, emissiveIntensity: 5 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), this.beaconMat); lamp.position.y = 4.3; lh.add(lamp);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.6, 16), new THREE.MeshStandardMaterial({ color: 0x1b2130 })); roof.position.y = 4.9; lh.add(roof);
    const beamG = new THREE.ConeGeometry(2.2, 26, 24, 1, true); beamG.translate(0, -13, 0); beamG.rotateZ(Math.PI / 2);
    this.beam = new THREE.Mesh(beamG, new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beam.position.y = 4.3; lh.add(this.beam);
    lh.position.set(COAST + 9, ukY + 0.4, FRONT_Z - 6);
    this.scene.add(lh);
    this.lighthouse = lh;

    // Drapeaux ondulants.
    this.flags = [];
    this.poles = [];
    [['fr', -(COAST + 6), frY], ['uk', COAST + 5.5, ukY]].forEach(([k, x, y]) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.4), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: 0.8, roughness: 0.3 }));
      pole.position.set(x, y + 1.9, FRONT_Z - 1.2); this.scene.add(pole); this.poles.push(pole);
      const fgeo = new THREE.PlaneGeometry(1.7, 1.05, 16, 6); fgeo.translate(0.85, 0, 0);
      const f = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ map: flagTexture(k), side: THREE.DoubleSide, roughness: 0.8 }));
      f.position.set(x + 0.05, y + 3.05, FRONT_Z - 1.2);
      f.userData.base = Float32Array.from(fgeo.attributes.position.array);
      this.scene.add(f); this.flags.push(f);
    });
  }


  /* ----- modèles Blender (.glb) : remplacent les versions procédurales une fois chargés ----- */
  async loadModels() {
    const loader = new GLTFLoader();
    const names = ['loco', 'car', 'ferry', 'lighthouse', 'cliff_fr', 'cliff_uk'];
    const res = await Promise.all(names.map((n) => loader.loadAsync(`/models/${n}.glb`).then((g) => g.scene).catch(() => null)));
    if (this.disposed) { res.forEach((r) => r && disposeTree(r)); return; }
    const [loco, car, ferry, lighthouse, cfr, cuk] = res;
    if (cfr && cuk) this.useCliffs(cfr, cuk);
    if (ferry) this.useFerry(ferry);
    if (lighthouse) this.useLighthouse(lighthouse);
    if (loco && car) this.useTrain(loco, car);
    this.kick(10);
  }

  useCliffs(cfr, cuk) {
    this.landMeshes.forEach((m) => { this.scene.remove(m); m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); });
    this.cliffMats = [];
    [cfr, cuk].forEach((c) => {
      c.traverse((o) => { if (o.isMesh) { this.cliffMats.push(o.material); o.material.roughness = 0.92; } });
      this.scene.add(c);
    });
    this.cliffs = [cfr, cuk];
    this.scene.updateMatrixWorld(true);
    // Les accessoires se posent sur le relief sculpté (lancer de rayon vertical).
    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const ground = (x, z, fallback) => {
      ray.set(new THREE.Vector3(x, 60, z), down);
      const hit = ray.intersectObjects(this.cliffs, true)[0];
      return hit ? hit.point.y : fallback;
    };
    const m = new THREE.Matrix4();
    this.treeSpots.forEach((t, i) => {
      m.makeScale(t.k, t.k, t.k).setPosition(t.x, ground(t.x, t.z, 2) - 0.05, t.z);
      this.trees.forEach((im) => im.setMatrixAt(i, m));
    });
    this.trees.forEach((im) => { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); });
    this.poles.forEach((p, i) => {
      const y = ground(p.position.x, p.position.z, p.position.y - 1.9);
      p.position.y = y + 1.7;
      this.flags[i].position.y = y + 2.85;
    });
    this.lighthouse.position.y = ground(this.lighthouse.position.x, this.lighthouse.position.z, this.lighthouse.position.y) - 0.1;
  }

  useFerry(model) {
    const f = this.ferry;
    [...f.children].forEach((c) => { f.remove(c); disposeTree(c); });
    [...model.children].forEach((c) => f.add(c));
    f.traverse((o) => { if (o.material?.name === 'FerryWindows') this.ferryWindows = o.material; });
  }

  useLighthouse(model) {
    const lh = this.lighthouse;
    [...lh.children].forEach((c) => { if (c !== this.beam) { lh.remove(c); disposeTree(c); } });
    [...model.children].forEach((c) => lh.add(c));
    lh.traverse((o) => { if (o.material?.name === 'Beacon') this.beaconMat = o.material; });
    this.beam.position.y = 4.42;
  }

  useTrain(loco, car) {
    const old = this.train;
    const g = new THREE.Group();
    const wheels = [];
    const mats = {};
    const tail = new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2030, emissiveIntensity: 3 });
    const sign = new THREE.MeshBasicMaterial({ map: signTexture('MISSION · MANCHE'), transparent: true, depthWrite: false });
    const bellowsMat = new THREE.MeshStandardMaterial({ color: 0x1b2130, roughness: 0.7 });
    const LOCO = 6.6, CAR = 7, GAP = 0.32;
    const add = (src, x, flip = false) => {
      const o = src.clone(true);
      o.position.x = x;
      if (flip) o.rotation.y = Math.PI;
      o.traverse((n) => {
        if (n.name.startsWith('Wheel')) wheels.push({ n, sign: flip ? -1 : 1 });
        if (n.material?.name) {
          mats[n.material.name] = n.material;
          if (flip && n.material.name === 'Lamp') n.material = tail; // feux rouges à l'arrière
        }
      });
      g.add(o);
      return o;
    };
    add(loco, 0);
    let x = -LOCO - GAP;
    for (let i = 0; i < 4; i++) {
      const c = add(car, x);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.32), sign);
      s.position.set(-2.4, 1.42, 0.86); c.add(s);
      const b = new THREE.Mesh(new THREE.BoxGeometry(GAP + 0.12, 1.6, 1.4), bellowsMat);
      b.position.set(x + GAP / 2, 1.6, 0); g.add(b);
      x -= CAR + GAP;
    }
    add(loco, x - LOCO, true);
    const length = -(x - LOCO);
    // Lumières embarquées reprises de la version procédurale.
    const { spot, inner } = old;
    spot.position.set(0.1, 1.0, 0); spot.target.position.set(14, 0.6, 0);
    inner.position.set(-length / 2, 2.6, 1.2);
    g.add(spot, spot.target, inner);
    g.position.copy(old.group.position);
    this.scene.remove(old.group);
    disposeTree(old.group);
    this.scene.add(g);
    if (mats.Body) mats.Body.envMapIntensity = 1.2;
    this.train = {
      group: g, spot, inner, length,
      mats: { windows: mats.Windows || old.mats.windows, lamp: mats.Lamp || old.mats.lamp },
      spin: (dx) => wheels.forEach(({ n, sign: sg }) => { n.rotation.z -= (sg * dx) / 0.32; }),
    };
  }

  /* ----- ambiance jour / nuit ----- */
  applyNight(night, instant = false) {
    this.night = night;
    this.nightTarget = night ? 1 : 0;
    if (instant) this.nightK = this.nightTarget;
  }

  setNight(night) { this.applyNight(night); this.kick(); }

  updateAtmosphere(dt) {
    this.nightK = damp(this.nightK ?? 0, this.nightTarget, 1.5, dt || 1);
    const dim = Math.max(this.nightK, this.zoneDim * 0.75);
    const u = this.sky.material.uniforms;
    u.top.value.setRGB(lerp(0.05, 0.02, dim), lerp(0.24, 0.05, dim), lerp(0.62, 0.14, dim));
    u.horizon.value.setRGB(lerp(0.62, 0.16, dim), lerp(0.78, 0.2, dim), lerp(0.92, 0.36, dim));
    u.sunColor.value.setRGB(1, lerp(0.94, 0.6, dim), lerp(0.78, 0.4, dim)).multiplyScalar(1 - dim * 0.7);
    this.scene.fog.color.copy(u.horizon.value);
    this.sun.intensity = lerp(1.9, 0.35, dim);
    this.hemi.intensity = lerp(0.6, 0.25, dim);
    // Halo discret le jour (sinon tout « bave »), plus généreux la nuit et dans le tunnel.
    this.bloom.strength = lerp(0.18, 0.55, dim);
    this.bloom.threshold = lerp(0.97, 0.9, dim);
    this.cliffMats.forEach((m) => m.color.setScalar(lerp(1, 0.55, dim)));
    this.stars.material.opacity = dim * 0.9;
    this.beam.material.opacity = lerp(0.05, 0.22, dim);
    this.train.mats.windows.emissiveIntensity = lerp(1.2, 2.2, dim) + this.hornFlash * 2;
    this.lampMat.emissiveIntensity = lerp(2.4, 4, dim);
    if (this.ferryWindows) this.ferryWindows.emissiveIntensity = lerp(0.05, 2.2, dim);
    this.shafts.forEach((s) => { s.material.opacity = (0.32 + 0.12 * Math.sin(this.time * 0.6 + s.userData.ph)) * (1 - dim * 0.8); });
    this.renderer.toneMappingExposure = lerp(0.92, 1.1, dim);
  }

  /* ----- interactions ----- */
  bindEvents() {
    const el = this.renderer.domElement;
    el.style.touchAction = 'pan-y';
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2(-9, -9);
    let down = null;
    this.onMove = (e) => {
      const r = el.getBoundingClientRect();
      this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.cam.px = this.ndc.x; this.cam.py = this.ndc.y;
      if (down) {
        const dx = e.clientX - down.x, dy = e.clientY - down.y;
        if (Math.hypot(dx, dy) > 5) down.moved = true;
        this.cam.userYaw = clamp(down.yaw - dx * 0.004, -0.75, 0.75);
        this.cam.userPitch = clamp(down.pitch + dy * 0.003, -0.15, 0.45);
      }
      this.needHover = true;
      this.kick();
    };
    this.onDown = (e) => {
      down = { x: e.clientX, y: e.clientY, yaw: this.cam.userYaw, pitch: this.cam.userPitch, moved: false };
      if (e.pointerType === 'mouse') el.setPointerCapture?.(e.pointerId);
      el.classList.add('grabbing');
    };
    this.onUp = (e) => {
      el.classList.remove('grabbing');
      if (down && !down.moved) this.click(e);
      down = null;
    };
    this.onLeave = () => { this.cam.px = 0; this.cam.py = 0; this.setHover(null); };
    el.addEventListener('pointermove', this.onMove);
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointerleave', this.onLeave);
    el.addEventListener('pointercancel', () => { down = null; el.classList.remove('grabbing'); });

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.container);
    this.io = new IntersectionObserver(([en]) => { this.visible = en.isIntersecting; this.start(); }, { threshold: 0.01 });
    this.io.observe(this.container);
    this.onVis = () => this.start();
    document.addEventListener('visibilitychange', this.onVis);
  }

  pick() {
    this.ray.setFromCamera(this.ndc, this.camera);
    const tests = [['train', this.train.group], ['ferry', this.ferry], ['fish', this.fish], ['sea', this.sea], ['water', this.front]];
    let best = null;
    for (const [kind, obj] of tests) {
      const hit = this.ray.intersectObject(obj, true)[0];
      if (hit && (!best || hit.distance < best.hit.distance)) best = { kind, hit };
    }
    return best;
  }

  setHover(kind) {
    if (this.hoverTarget === kind) return;
    this.hoverTarget = kind;
    this.renderer.domElement.style.cursor = kind ? 'pointer' : '';
    this.onHover?.(kind);
  }

  click(e) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const p = this.pick();
    if (!p) return;
    const { kind, hit } = p;
    if (kind === 'train') {
      this.sfx.horn?.();
      this.hornFlash = 1;
      if (this.mode === 'hero') this.speedBoost = 1;
      this.onTrainClick?.();
    } else if (kind === 'ferry') {
      this.sfx.boatHorn?.();
      this.ferryBoost = 1;
      for (let i = 0; i < 10; i++) this.puff(i * 0.08);
    } else if (kind === 'fish') {
      this.sfx.bloop?.();
      const d = this.fishData[hit.instanceId];
      const sch = this.schools[d.sch];
      sch.scatter = 1;
      this.fishData.forEach((f) => {
        if (f.sch !== d.sch) return;
        f.vx = (Math.random() - 0.5) * 10; f.vy = (Math.random() - 0.3) * 5; f.vz = (Math.random() - 0.5) * 6;
      });
      this.burst(hit.point, 12);
    } else if (kind === 'sea') {
      this.sfx.splash?.();
      if (!this.reduced) { ripples.push({ x: hit.point.x, z: hit.point.z, t: this.time }); if (ripples.length > 4) ripples.shift(); }
      this.burst(new THREE.Vector3(hit.point.x, -0.4, clamp(hit.point.z, -9, 1.5)), 18);
    } else if (kind === 'water') {
      this.sfx.bloop?.();
      this.burst(new THREE.Vector3(hit.point.x, hit.point.y, 0.5), 22);
    }
    this.kick(90);
  }

  burst(pt, n) {
    const a = this.bubbles.geometry.attributes.position;
    for (let i = 0; i < n; i++) {
      const k = this.bubbleCursor = (this.bubbleCursor + 1) % a.count;
      a.setXYZ(k, pt.x + (Math.random() - 0.5) * 1.2, Math.min(pt.y, -0.3) - Math.random() * 0.8, pt.z + (Math.random() - 0.5) * 1.2);
      this.bubbleSpeed[k] = 1.5 + Math.random() * 2;
    }
    a.needsUpdate = true;
  }

  puff(delay = 0) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.smokeTex, transparent: true, depthWrite: false, opacity: 0.8 }));
    const f = new THREE.Vector3(-1.3, 3.8, 0).multiplyScalar(0.85).applyMatrix4(this.ferry.matrixWorld);
    s.position.copy(f);
    s.scale.setScalar(0.6);
    s.userData = { age: -delay, life: 3 + Math.random() * 1.5, vx: -0.6 - Math.random() * 0.5 };
    s.visible = delay <= 0;
    this.scene.add(s); this.smoke.push(s);
  }

  /* ----- API utilisée par React ----- */
  setJourney(j) { this.journey = j; this.kick(); }
  setZone(zone) { this.zone = zone; this.kick(); }
  shake() { this.shakeT = 1; this.kick(60); }

  kick(frames = 30) { this.renderFrames = Math.max(this.renderFrames, frames); this.start(); }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.setSize(w / 2, h / 2);
    this.camera.aspect = w / h;
    // Sur écran étroit, recule la caméra pour garder la coupe lisible.
    this.camera.fov = w / h < 0.9 ? 52 : 38;
    this.camera.updateProjectionMatrix();
    this.kick(2);
  }

  start() {
    const run = this.visible && !document.hidden && !this.disposed;
    if (run && !this.running) { this.clock.getDelta(); this.renderer.setAnimationLoop(this.tick); this.running = true; }
    if (!run && this.running) { this.renderer.setAnimationLoop(null); this.running = false; }
  }

  /* ----- boucle ----- */
  tick() {
    let dt = Math.min(this.clock.getDelta(), 0.05);
    if (this.reduced) {
      // Mouvement réduit : la scène reste figée, on ne redessine qu'après une interaction.
      if (this.renderFrames <= 0) { this.renderer.setAnimationLoop(null); this.running = false; return; }
      this.renderFrames -= 1;
      dt = 0;
    }
    this.time += dt;
    const t = this.time;

    this.updateTrain(dt);
    this.updateSea(t);
    this.updateLife(t, dt);
    this.zoneDim = damp(this.zoneDim, this.zone === 'tunnel' ? 1 : 0, 1.2, dt || 1);
    this.hornFlash = Math.max(0, this.hornFlash - dt * 1.4);
    this.updateAtmosphere(dt);
    this.updateCamera(dt);

    if (this.needHover && this.running) {
      this.needHover = false;
      const p = this.pick();
      this.setHover(p && p.kind);
    }
    this.composer.render();
  }

  updateTrain(dt) {
    const tr = this.train;
    let prevX = this.trainX;
    if (this.mode === 'journey' && this.journey) {
      const { progress, tunnelAt, ukAt } = this.journey;
      let x;
      if (progress <= tunnelAt) x = lerp(-COAST - 22, -COAST, tunnelAt > 0 ? progress / tunnelAt : 1);
      else if (progress <= ukAt) x = lerp(-COAST, COAST + 8, (progress - tunnelAt) / Math.max(1e-6, ukAt - tunnelAt));
      else x = lerp(COAST + 8, COAST + 30, (progress - ukAt) / Math.max(1e-6, 1 - ukAt));
      this.trainX = damp(this.trainX, x, 3, dt || 1);
      if (dt === 0) this.trainX = x;
    } else {
      this.speedBoost = Math.max(0, (this.speedBoost || 0) - dt * 0.35);
      const v = 9 + 3 * Math.sin(this.time * 0.25) + 14 * this.speedBoost;
      this.trainX += v * dt;
      if (this.trainX - tr.length > WORLD) { this.trainX = -WORLD + 10; prevX = this.trainX; }
    }
    const dx = this.trainX - prevX;
    tr.group.position.x = this.trainX;
    // Roulis léger et roues qui tournent selon la distance parcourue.
    tr.group.position.y = RAIL_Y + Math.sin(this.time * 9) * 0.012 * Math.min(1, Math.abs(dx) * 20);
    tr.spin(dx);
    tr.spot.intensity = 60 + this.hornFlash * 140;
    this.train.mats.lamp.emissiveIntensity = 4 + this.hornFlash * 8;
    this.trainSpeed = dt > 0 ? dx / dt : 0;
  }

  updateSea(t) {
    if (this.reduced && t === this.lastSeaT) return;
    this.lastSeaT = t;
    for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].t > 5) ripples.splice(i, 1);
    const geo = this.sea.geometry;
    const p = geo.attributes.position.array, col = geo.attributes.color.array, base = this.seaBase;
    const deep = this.seaDeep, foam = this.seaFoam;
    for (let i = 0; i < p.length; i += 3) {
      const x = base[i], z = base[i + 2];
      const h = waveH(x, z, t);
      p[i + 1] = h;
      const k = clamp((h - 0.32) * 2.2, 0, 1) * 0.85;
      const d = clamp(-z / 70, 0, 1) * 0.25; // plus clair vers l'horizon
      col[i] = lerp(deep.r, foam.r, k) + d * 0.2; col[i + 1] = lerp(deep.g, foam.g, k) + d * 0.25; col[i + 2] = lerp(deep.b, foam.b, k) + d * 0.2;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.computeVertexNormals();
    const fp = this.front.geometry.attributes.position;
    for (let i = 0; i <= 150; i++) fp.setY(i, -SEABED / 2 + waveH(fp.getX(i), FRONT_Z, t));
    fp.needsUpdate = true;
  }

  updateLife(t, dt) {
    this.kelpUniform.value = t;
    // Ferry : suit la houle (tangage + roulis).
    this.ferryBoost = Math.max(0, this.ferryBoost - dt * 0.3);
    const f = this.ferry;
    f.position.x += (0.9 + this.ferryBoost * 3) * dt;
    if (f.position.x > COAST - 4) f.position.x = -COAST + 4;
    const fx = f.position.x, fz = f.position.z;
    f.position.y = waveH(fx, fz, t) - 0.05;
    f.rotation.z = Math.atan2(waveH(fx + 1.5, fz, t) - waveH(fx - 1.5, fz, t), 3) * 0.8;
    f.rotation.x = Math.atan2(waveH(fx, fz + 1, t) - waveH(fx, fz - 1, t), 2) * 0.6;
    if (dt > 0 && Math.random() < dt * 2.2) this.puff();
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const s = this.smoke[i], u = s.userData;
      u.age += dt;
      if (u.age < 0) continue;
      s.visible = true;
      s.position.x += u.vx * dt; s.position.y += 0.9 * dt;
      s.scale.setScalar(0.6 + u.age * 0.9);
      s.material.opacity = 0.7 * (1 - u.age / u.life);
      if (u.age > u.life) { this.scene.remove(s); s.material.dispose(); this.smoke.splice(i, 1); }
    }

    // Poissons.
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
    this.schools.forEach((sc) => { sc.scatter = Math.max(0, sc.scatter - dt * 0.4); });
    this.fishData.forEach((d, i) => {
      const sc = this.schools[d.sch];
      const a = t * sc.sp + sc.ph;
      const cx = sc.cx + Math.sin(a) * sc.amp;
      const dir = Math.cos(a) >= 0 ? 1 : -1;
      d.vx *= Math.exp(-dt * 1.5); d.vy *= Math.exp(-dt * 1.5); d.vz *= Math.exp(-dt * 1.5);
      d.ox += d.vx * dt; d.oy += d.vy * dt; d.oz += d.vz * dt;
      d.ox = damp(d.ox, clamp(d.ox, -2.5, 2.5), 0.8, dt || 1); d.oy = damp(d.oy, clamp(d.oy, -1, 1), 0.8, dt || 1); d.oz = damp(d.oz, clamp(d.oz, -1.5, 1.5), 0.8, dt || 1);
      const y = clamp(sc.y + d.oy + Math.sin(t * 1.3 + d.ph) * 0.25, SEABED + 0.6, -0.8);
      const z = clamp(sc.z + d.oz, -9.3, 1.8);
      v.set(clamp(cx + d.ox, -COAST + 1, COAST - 1), y, z);
      e.set(0, (dir > 0 ? 0 : Math.PI) + Math.sin(t * 8 + d.ph) * 0.12, Math.sin(t * 1.3 + d.ph) * 0.1);
      q.setFromEuler(e); s.setScalar(d.s);
      m.compose(v, q, s); this.fish.setMatrixAt(i, m);
    });
    this.fish.instanceMatrix.needsUpdate = true;
    this.fish.computeBoundingSphere();

    // Bulles.
    const bp = this.bubbles.geometry.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      let y = bp.getY(i) + this.bubbleSpeed[i] * dt;
      let x = bp.getX(i) + Math.sin(t * 2 + i) * 0.004;
      if (y > waveH(x, bp.getZ(i), t) - 0.15) { y = SEABED + 0.2; x = -COAST + Math.random() * COAST * 2; this.bubbleSpeed[i] = 0.4 + Math.random() * 0.9; }
      bp.setXY(i, x, y);
    }
    bp.needsUpdate = true;

    // Mouettes.
    this.gulls.forEach((g) => {
      const u = g.userData, a = t * u.sp + u.ph;
      g.position.set(u.cx + Math.cos(a) * u.r0, u.y + Math.sin(a * 2) * 0.6, -6 + Math.sin(a) * 5);
      g.rotation.y = -a + Math.PI;
      g.rotation.z = Math.sin(a) * 0.2;
      const flap = Math.sin(t * 7 + u.ph) * 0.55;
      u.l.rotation.x = flap; u.r.rotation.x = -flap;
    });

    // Nuages, phare, drapeaux.
    this.clouds.forEach((c) => { c.position.x += c.userData.v * dt; if (c.position.x > 130) c.position.x = -130; });
    this.beam.rotation.y = t * 0.8;
    this.beaconMat.emissiveIntensity = 4 + Math.max(0, Math.cos(t * 0.8)) * 6;
    this.flags.forEach((fl, k) => {
      const pa = fl.geometry.attributes.position, b = fl.userData.base;
      for (let i = 0; i < pa.count; i++) {
        const x = b[i * 3];
        pa.setZ(i, Math.sin(x * 3.2 - t * 6 + k) * 0.14 * x);
        pa.setY(i, b[i * 3 + 1] - x * x * 0.03);
      }
      pa.needsUpdate = true;
      fl.geometry.computeVertexNormals();
    });
  }

  updateCamera(dt) {
    const c = this.cam;
    let tx, ty, dist;
    if (this.mode === 'journey') {
      if (this.framing === 'story') {
        // Cadrage « récit » : la caméra regarde la côte (falaise, mer et tunnel dans le même plan).
        if (this.zone === 'tunnel') { tx = this.trainX - 4; ty = -7; dist = 40; }
        else if (this.zone === 'uk') { tx = this.trainX - 20; ty = -4; dist = 50; }
        else { tx = this.trainX + 15; ty = -4; dist = 50; }
      } else {
        tx = this.trainX - 6; ty = this.zone === 'tunnel' ? -11 : -5.5; dist = this.zone === 'tunnel' ? 24 : 42;
      }
    } else {
      tx = 6 + Math.sin(this.time * 0.05) * 14; ty = -7.5; dist = 44;
    }
    const k = dt > 0 ? 1 - Math.exp(-2.2 * dt) : 1;
    c.tx = lerp(c.tx, tx, this.mode === 'journey' ? k : k * 0.5);
    c.ty = lerp(c.ty, ty, k);
    c.dist = lerp(c.dist, dist, k);
    const motion = this.reduced ? 0 : 1;
    c.yaw = lerp(c.yaw, c.userYaw + c.px * 0.08 * motion, 1 - Math.exp(-4 * (dt || 1)));
    c.pitch = lerp(c.pitch, (this.mode === 'hero' ? 0.11 : 0.07) + c.userPitch - c.py * 0.04 * motion, 1 - Math.exp(-4 * (dt || 1)));
    const cp = Math.cos(c.pitch);
    this.camera.position.set(c.tx + Math.sin(c.yaw) * c.dist * cp, c.ty + Math.sin(c.pitch) * c.dist, Math.cos(c.yaw) * c.dist * cp);
    if (this.shakeT > 0 && !this.reduced) {
      this.shakeT = Math.max(0, this.shakeT - dt * 1.1);
      const a = this.shakeT * 0.35;
      this.camera.position.x += (Math.random() - 0.5) * a; this.camera.position.y += (Math.random() - 0.5) * a;
    }
    this.camera.lookAt(c.tx, c.ty, 0);
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.ro?.disconnect(); this.io?.disconnect();
    document.removeEventListener('visibilitychange', this.onVis);
    const el = this.renderer.domElement;
    el.removeEventListener('pointermove', this.onMove);
    el.removeEventListener('pointerdown', this.onDown);
    el.removeEventListener('pointerup', this.onUp);
    el.removeEventListener('pointerleave', this.onLeave);
    this.scene.traverse((o) => {
      o.geometry?.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      ms.forEach((mt) => { Object.values(mt).forEach((v) => v?.isTexture && v.dispose()); mt.dispose(); });
    });
    this.envTex.dispose();
    this.composer.dispose?.();
    this.renderer.dispose();
    el.remove();
    ripples.length = 0;
  }
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}
