// Scènes illustrées originales (SVG) pour le Puzzle et « Devine l'image ». Aucun fichier externe.
const wrap = (inner, sky = ['#7db3ff', '#dbe9ff']) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="400" height="400" fill="url(#s)"/>${inner}</svg>`;

const eiffel = wrap(`
<circle cx="320" cy="70" r="34" fill="#ffe28a"/>
<rect y="330" width="400" height="70" fill="#4f9d5d"/>
<path d="M200 60 L216 200 L250 330 L222 330 L200 250 L178 330 L150 330 L184 200Z" fill="#3b3f4a"/>
<rect x="176" y="196" width="48" height="8" fill="#2a2d36"/><rect x="166" y="262" width="68" height="8" fill="#2a2d36"/>
<path d="M200 20 V62" stroke="#3b3f4a" stroke-width="4"/>
<path d="M60 330 q10-40 30 0 M90 330 q8-30 24 0" fill="#3e8a4c"/>`);

const bigben = wrap(`
<circle cx="70" cy="80" r="26" fill="#fff" opacity=".8"/><circle cx="95" cy="90" r="20" fill="#fff" opacity=".8"/>
<rect y="340" width="400" height="60" fill="#4a6fa5"/>
<rect x="165" y="110" width="70" height="230" fill="#c9a96b"/>
<rect x="155" y="90" width="90" height="30" fill="#b3924f"/>
<path d="M165 90 L200 20 L235 90Z" fill="#6b7a8f"/>
<circle cx="200" cy="165" r="26" fill="#fff" stroke="#3b3f4a" stroke-width="4"/>
<path d="M200 165 V148 M200 165 L212 172" stroke="#222" stroke-width="3"/>
<g fill="#8d7340"><rect x="178" y="215" width="12" height="40"/><rect x="210" y="215" width="12" height="40"/><rect x="178" y="270" width="12" height="40"/><rect x="210" y="270" width="12" height="40"/></g>`);

const tunnel = wrap(`
<rect y="0" width="400" height="400" fill="#050f1f"/>
<circle cx="200" cy="210" r="190" fill="#0f2a52"/><circle cx="200" cy="210" r="150" fill="#12315f"/>
<circle cx="200" cy="210" r="110" fill="#0b1f3a"/><circle cx="200" cy="210" r="70" fill="#06142b"/><circle cx="200" cy="210" r="36" fill="#f2c94c"/>
<path d="M0 400 L170 250 M400 400 L230 250" stroke="#f2c94c" stroke-width="5"/>
<path d="M90 400 L185 262 M310 400 L215 262" stroke="#ffffff55" stroke-width="3"/>`, ['#050f1f', '#050f1f']);

const shuttle = wrap(`
<rect y="250" width="400" height="150" fill="#2a6fd0"/>
<path d="M0 290 q50-14 100 0 t100 0 t100 0 t100 0" stroke="#ffffff88" stroke-width="3" fill="none"/>
<rect x="40" y="170" width="260" height="64" rx="12" fill="#e9eef8"/><rect x="40" y="214" width="260" height="12" fill="#c8102e"/>
<g fill="#6ea3ff"><rect x="58" y="184" width="34" height="20" rx="4"/><rect x="108" y="184" width="34" height="20" rx="4"/><rect x="158" y="184" width="34" height="20" rx="4"/><rect x="208" y="184" width="34" height="20" rx="4"/></g>
<path d="M300 170 H328 Q356 176 362 206 V234 H300Z" fill="#1d4ea2"/>
<circle cx="80" cy="240" r="11" fill="#222"/><circle cx="160" cy="240" r="11" fill="#222"/><circle cx="240" cy="240" r="11" fill="#222"/><circle cx="330" cy="240" r="11" fill="#222"/>
<circle cx="330" cy="70" r="30" fill="#ffe28a"/>`);

const cliffs = wrap(`
<circle cx="90" cy="80" r="30" fill="#ffe28a"/>
<rect y="260" width="400" height="140" fill="#2a6fd0"/>
<path d="M200 70 L400 70 V400 H250 Q220 330 240 260 Q210 150 200 70Z" fill="#f4f4ef"/>
<path d="M200 70 H400 V110 H215Z" fill="#5c9e55"/>
<path d="M0 320 q50-12 100 0 t100 0" stroke="#ffffff99" stroke-width="3" fill="none"/>
<path d="M60 300 l20-36 l20 36z" fill="#ffffff"/><path d="M80 264 V230" stroke="#555" stroke-width="3"/><path d="M80 232 l40 12 -40 8z" fill="#c8102e"/>`);

export const SCENES = [
  { id: 'eiffel', svg: eiffel, name: { fr: ['tour eiffel', 'eiffel', 'paris'], en: ['eiffel tower', 'eiffel', 'paris'] }, label: { fr: 'Tour Eiffel', en: 'Eiffel Tower' }, hint: { fr: 'Monument de Paris, 1889', en: 'A Paris landmark, 1889' } },
  { id: 'bigben', svg: bigben, name: { fr: ['big ben', 'bigben', 'tour elizabeth'], en: ['big ben', 'bigben', 'elizabeth tower'] }, label: { fr: 'Big Ben', en: 'Big Ben' }, hint: { fr: 'Une horloge célèbre à Londres', en: 'A famous clock in London' } },
  { id: 'tunnel', svg: tunnel, name: { fr: ['tunnel', 'tunnel sous la manche'], en: ['tunnel', 'channel tunnel'] }, label: { fr: 'Le tunnel', en: 'The tunnel' }, hint: { fr: 'Vous y passez en ce moment', en: 'You are going through it now' } },
  { id: 'shuttle', svg: shuttle, name: { fr: ['navette', 'train', 'shuttle'], en: ['shuttle', 'train'] }, label: { fr: 'La navette', en: 'The shuttle' }, hint: { fr: 'Elle transporte les voitures', en: 'It carries cars' } },
  { id: 'cliffs', svg: cliffs, name: { fr: ['falaises', 'falaises de douvres', 'douvres'], en: ['cliffs', 'white cliffs', 'white cliffs of dover', 'dover'] }, label: { fr: 'Falaises de Douvres', en: 'White Cliffs of Dover' }, hint: { fr: 'Blanches, côté britannique', en: 'White, on the British side' } },
];

export const sceneUrl = (s) => `data:image/svg+xml;utf8,${encodeURIComponent(s.svg)}`;

export const norm = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
