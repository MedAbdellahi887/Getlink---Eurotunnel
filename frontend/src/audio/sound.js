// Moteur audio entièrement synthétisé (Web Audio API) : aucun fichier à télécharger,
// donc disponible hors ligne. Effets d'interface, signaux d'événements et ambiances.

let ctx = null;
let master = null; // volume général
let sfxBus = null; // effets ponctuels
let ambBus = null; // ambiances
let reverb = null; // réverbération partagée (tunnel, cloches)
let reverbSend = null;
let noiseBuf = null;
let brownBuf = null;

const state = { enabled: true, volume: 0.7, ambient: true, scene: null };
let unlocked = false;

function impulse(c, seconds = 2.6, decay = 2.8) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function makeNoise(c, brown = false) {
  const len = c.sampleRate * 3;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  return buf;
}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = state.enabled ? state.volume : 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.connect(master);
  ambBus = ctx.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
  reverb = ctx.createConvolver(); reverb.buffer = impulse(ctx);
  reverbSend = ctx.createGain(); reverbSend.gain.value = 0.25;
  reverbSend.connect(reverb).connect(master);
  noiseBuf = makeNoise(ctx);
  brownBuf = makeNoise(ctx, true);
  return ctx;
}

/** À appeler lors d'un geste utilisateur : les navigateurs bloquent l'audio avant. */
export function unlock() {
  const c = ensure();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  if (!unlocked) { unlocked = true; applyScene(); }
}

export function configure({ enabled, volume, ambient }) {
  if (enabled !== undefined) state.enabled = enabled;
  if (volume !== undefined) state.volume = volume;
  if (ambient !== undefined) state.ambient = ambient;
  if (!ctx) return;
  master.gain.setTargetAtTime(state.enabled ? state.volume : 0, ctx.currentTime, 0.05);
  applyScene();
}

const ready = () => state.enabled && ctx && unlocked && ctx.state === 'running';

/* ---------- briques de synthèse ---------- */

function tone({ freq = 440, type = 'sine', dur = 0.2, gain = 0.2, attack = 0.005, at = 0, glide, wet = 0, detune = 0, bus }) {
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.value = detune;
  if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus || sfxBus);
  if (wet) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(reverbSend); }
  o.start(t); o.stop(t + dur + 0.05);
}

// Cloche FM : timbre métallique réaliste (rapport non entier porteur/modulateur).
function bell(freq, { at = 0, dur = 1.6, gain = 0.18, wet = 0.6 } = {}) {
  const t = ctx.currentTime + at;
  const car = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const mg = ctx.createGain();
  const g = ctx.createGain();
  car.frequency.value = freq; mod.frequency.value = freq * 3.5;
  mg.gain.setValueAtTime(freq * 2.2, t);
  mg.gain.exponentialRampToValueAtTime(1, t + dur);
  mod.connect(mg).connect(car.frequency);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  car.connect(g).connect(sfxBus);
  const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(reverbSend);
  car.start(t); mod.start(t); car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
}

function noise({ dur = 0.3, gain = 0.2, type = 'bandpass', freq = 1200, q = 1, to, at = 0, attack = 0.01, wet = 0, brown = false, bus }) {
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = brown ? brownBuf : noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(bus || sfxBus);
  if (wet) { const s = ctx.createGain(); s.gain.value = wet; g.connect(s).connect(reverbSend); }
  src.start(t, Math.random() * 2); src.stop(t + dur + 0.05);
}

/* ---------- effets ponctuels ---------- */

let lastHover = 0;
export const sfx = {
  click() { if (!ready()) return; tone({ freq: 1250, type: 'triangle', dur: 0.06, gain: 0.09, glide: 820 }); },
  hover() {
    if (!ready()) return;
    const now = performance.now();
    if (now - lastHover < 70) return;
    lastHover = now;
    tone({ freq: 2400, type: 'sine', dur: 0.035, gain: 0.025 });
  },
  toggle(on = true) { if (!ready()) return; tone({ freq: on ? 660 : 520, dur: 0.08, gain: 0.1, glide: on ? 990 : 390, type: 'triangle' }); },
  flip() { if (!ready()) return; noise({ dur: 0.16, gain: 0.12, freq: 900, to: 3200, q: 0.8 }); },
  match() { if (!ready()) return; bell(880, { gain: 0.12, dur: 0.9 }); bell(1318.5, { at: 0.09, gain: 0.1, dur: 1.1 }); },
  miss() { if (!ready()) return; tone({ freq: 240, type: 'triangle', dur: 0.22, gain: 0.12, glide: 170 }); },
  correct() {
    if (!ready()) return;
    [523.25, 659.25, 783.99].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.35, gain: 0.12, at: i * 0.07, wet: 0.3 }));
  },
  wrong() {
    if (!ready()) return;
    tone({ freq: 196, type: 'sawtooth', dur: 0.28, gain: 0.07, glide: 150 });
    tone({ freq: 185, type: 'sawtooth', dur: 0.28, gain: 0.06, at: 0.02, glide: 140, detune: 12 });
  },
  tick() { if (!ready()) return; tone({ freq: 1800, type: 'square', dur: 0.025, gain: 0.03 }); },
  win() {
    if (!ready()) return;
    const seq = [523.25, 659.25, 783.99, 1046.5];
    seq.forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.5, gain: 0.13, at: i * 0.11, wet: 0.4 }));
    [1046.5, 1318.5, 1568].forEach((f) => bell(f, { at: 0.48, gain: 0.07, dur: 2 }));
    noise({ at: 0.45, dur: 0.9, gain: 0.05, type: 'highpass', freq: 6000, wet: 0.4 }); // scintillement
  },
  // Klaxon du train : deux trompes légèrement désaccordées, filtrées.
  horn() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.06);
    g.gain.setValueAtTime(0.16, t + 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    f.connect(g).connect(sfxBus);
    const s = ctx.createGain(); s.gain.value = 0.5; g.connect(s).connect(reverbSend);
    [311.1, 370, 466.2].forEach((fr) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      o.frequency.setValueAtTime(fr * 0.97, t); o.frequency.linearRampToValueAtTime(fr, t + 0.08);
      o.connect(f); o.start(t); o.stop(t + 1.2);
    });
  },
  boatHorn() {
    if (!ready()) return;
    const t = ctx.currentTime;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.2, t + 0.15);
    g.gain.setValueAtTime(0.2, t + 1.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2);
    f.connect(g).connect(sfxBus);
    const s = ctx.createGain(); s.gain.value = 0.8; g.connect(s).connect(reverbSend);
    [98, 98.6, 147].forEach((fr) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr;
      o.connect(f); o.start(t); o.stop(t + 2.1);
    });
  },
  // Tremblement : grondement grave, craquements et petits débris qui retombent.
  quake(strength = 1) {
    if (!ready()) return;
    noise({ dur: 1.6, gain: 0.3 + strength * 0.2, type: 'lowpass', freq: 120, brown: true, attack: 0.05 });
    tone({ freq: 46, glide: 32, dur: 1.2, gain: 0.16, type: 'sine' });
    [0.08, 0.3, 0.55, 0.8].forEach((at) => noise({ at, dur: 0.09, gain: 0.08, freq: 2600 + Math.random() * 1500, q: 4 }));
    [0.9, 1.05, 1.25].forEach((at) => tone({ at, freq: 1900 + Math.random() * 900, dur: 0.04, gain: 0.025, type: 'triangle' }));
  },
  splash() {
    if (!ready()) return;
    noise({ dur: 0.5, gain: 0.14, freq: 2500, to: 500, q: 0.7, wet: 0.2 });
    tone({ freq: 700, glide: 1500, dur: 0.12, gain: 0.05, at: 0.03 }); // goutte
  },
  bloop() { if (!ready()) return; tone({ freq: 300, glide: 900, dur: 0.12, gain: 0.08, type: 'sine' }); tone({ freq: 500, glide: 1300, dur: 0.1, gain: 0.05, at: 0.08 }); },
  gull() {
    if (!ready()) return;
    const at = 0;
    [0, 0.22, 0.4].forEach((d, i) => tone({ freq: 1700 - i * 80, glide: 1100, dur: 0.18, gain: 0.03, type: 'triangle', at: at + d, wet: 0.4 }));
  },
  whoosh() { if (!ready()) return; noise({ dur: 1.4, gain: 0.18, freq: 300, to: 2400, q: 0.6, attack: 0.6, wet: 0.5 }); },
  // Signaux propres à chaque étape de la traversée.
  event(id) {
    if (!ready()) return;
    if (id === 'disturbance') {
      noise({ dur: 1.4, gain: 0.35, type: 'lowpass', freq: 160, brown: true, attack: 0.15 });
      [0.1, 0.35, 0.6].forEach((at) => noise({ at, dur: 0.12, gain: 0.12, freq: 1800, q: 3 })); // grincements
    } else if (id === 'tunnel') {
      sfx.whoosh();
      bell(392, { at: 0.5, gain: 0.08, dur: 2.2, wet: 0.9 });
    } else if (id === 'uk') {
      // Carillon type « Westminster ».
      [659.25, 523.25, 587.33, 392].forEach((f, i) => bell(f, { at: i * 0.42, gain: 0.13, dur: 2 }));
    } else if (id === 'france-return') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, { at: i * 0.16, gain: 0.1, dur: 1.4 }));
    } else if (id === 'family-break') {
      [783.99, 987.77, 1174.66, 987.77].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.5, gain: 0.1, at: i * 0.15, wet: 0.5 }));
    } else {
      sfx.correct();
    }
  },
};

/* ---------- ambiances continues ---------- */
// 'ocean' : houle + mouettes ; 'train' : roulement + joints de rail ; 'tunnel' : roulement étouffé + souffle.

let amb = null; // nœuds de l'ambiance courante

function stopAmbient() {
  if (!amb) return;
  const a = amb;
  amb = null;
  const t = ctx.currentTime;
  a.out.gain.setTargetAtTime(0.0001, t, 0.4);
  clearInterval(a.timer);
  setTimeout(() => { a.nodes.forEach((n) => { try { n.stop(); } catch { /* déjà arrêté */ } }); a.out.disconnect(); }, 2500);
}

function loopNoise(brown) {
  const s = ctx.createBufferSource();
  s.buffer = brown ? brownBuf : noiseBuf; s.loop = true;
  s.start(0, Math.random() * 2);
  return s;
}

function startOcean() {
  const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(ambBus);
  const nodes = [];
  // Deux couches de houle à des rythmes différents pour éviter la répétition.
  [[0.075, 500, 0.5], [0.11, 900, 0.3]].forEach(([rate, freq, depth]) => {
    const src = loopNoise(false); nodes.push(src);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = depth * 0.5;
    const lfo = ctx.createOscillator(); lfo.frequency.value = rate; nodes.push(lfo);
    const lg = ctx.createGain(); lg.gain.value = depth * 0.45;
    lfo.connect(lg).connect(g.gain);
    const flfo = ctx.createGain(); flfo.gain.value = freq * 0.6;
    lfo.connect(flfo).connect(f.frequency);
    src.connect(f).connect(g).connect(out);
    lfo.start();
  });
  const timer = setInterval(() => { if (Math.random() < 0.18) sfx.gull(); }, 2500);
  out.gain.setTargetAtTime(0.22, ctx.currentTime, 1.2);
  return { out, nodes, timer, kind: 'ocean' };
}

function startTrain(inTunnel) {
  const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(ambBus);
  const nodes = [];
  const rumble = loopNoise(true); nodes.push(rumble);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = inTunnel ? 260 : 420;
  const rg = ctx.createGain(); rg.gain.value = 0.9;
  rumble.connect(lp).connect(rg).connect(out);
  const hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 48; nodes.push(hum);
  const hg = ctx.createGain(); hg.gain.value = 0.12; hum.connect(hg).connect(out); hum.start();
  if (inTunnel) {
    // Souffle d'air dans le tube : bruit à bande étroite, modulé lentement.
    const wind = loopNoise(false); nodes.push(wind);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 6;
    const wg = ctx.createGain(); wg.gain.value = 0.25;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; nodes.push(lfo);
    const lfg = ctx.createGain(); lfg.gain.value = 160; lfo.connect(lfg).connect(bp.frequency); lfo.start();
    wind.connect(bp).connect(wg).connect(out);
    const s = ctx.createGain(); s.gain.value = 0.6; out.connect(s).connect(reverbSend);
  }
  // « Ta-dam, ta-dam » des joints de rail, planifié en avance pour un rythme stable.
  let next = ctx.currentTime + 0.3;
  const clack = (t) => {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = inTunnel ? 900 : 1500; f.Q.value = 2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    src.connect(f).connect(g).connect(out); src.start(t, Math.random()); src.stop(t + 0.12);
  };
  const timer = setInterval(() => {
    while (next < ctx.currentTime + 0.4) {
      clack(next); clack(next + 0.14);
      next += 0.95 + Math.random() * 0.05;
    }
  }, 120);
  out.gain.setTargetAtTime(inTunnel ? 0.28 : 0.22, ctx.currentTime, 0.8);
  return { out, nodes, timer, kind: inTunnel ? 'tunnel' : 'train' };
}

function applyScene() {
  if (!ctx || !unlocked) return;
  const want = state.enabled && state.ambient ? state.scene : null;
  ambBus.gain.setTargetAtTime(want ? 1 : 0, ctx.currentTime, 0.3);
  if (amb && amb.kind === want) return;
  stopAmbient();
  if (want === 'ocean') amb = startOcean();
  else if (want === 'train') amb = startTrain(false);
  else if (want === 'tunnel') amb = startTrain(true);
}

/** Choisit l'ambiance : 'ocean' | 'train' | 'tunnel' | null. */
export function setScene(scene) {
  if (state.scene === scene) return;
  state.scene = scene;
  applyScene();
}

// Coupe l'ambiance quand l'onglet est caché.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume();
  });
}
