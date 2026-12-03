/**
 * Palette de La Traversée : la même voiture pour deux voyages.
 * Le passé lit en lumière chaude (ambre, sépia, laiton), le futur en lumière
 * froide (cyan, verre, reflets). La Porte chronologique est blanche et or.
 * Couleurs 3D centralisées ici : aucun autre fichier n'écrit de couleur en dur.
 */
// ds-allow-hardcode:start
export const PALETTE = {
  night: '#05070d',
  nightHorizon: '#1a2233',
  ground: '#0a0d12',
  rail: '#5d6672',
  pole: '#2a3038',
  lampWarm: '#ffd9a0',

  carriage: {
    wall: '#e9e4da',
    wallShade: '#b9b2a6',
    floor: '#2b2a2e',
    ceiling: '#f2efe8',
    trim: '#3a3f48',
    chrome: '#d7dbe2',
    seatFabric: '#1f3550',
    seatFabricAlt: '#2c4a6b',
    seatPattern: '#d9a65a',
    seatShell: '#6d7079',
    lightStrip: '#fff1d6',
    dash: '#2c3038',
    dashScreen: '#7fd8ff',
    sign: '#ffb648',
    signBack: '#120c05',
    glass: '#9fb8c9',
  },

  portal: {
    gold: '#f2c66d',
    goldDeep: '#b8862f',
    white: '#fff8ea',
    stone: '#2b2722',
    glow: '#ffe7b0',
  },

  neutral: { ring: '#d8d2ff', streak: '#f1ecff', fog: '#07060f' },

  passe: {
    ring: '#ffb46b',
    streak: '#ffd9a8',
    fog: '#120a05',
    light: '#ffc98a',
    paper: '#e9dcc2',
    paperDark: '#b89c72',
    ink: '#3b2a17',
    model: '#c8975f',
    accent: '#ffcf8a',
  },

  futur: {
    ring: '#5fe1ff',
    streak: '#bff4ff',
    fog: '#03101a',
    light: '#8ee9ff',
    panel: '#061722',
    grid: '#2fb8e6',
    model: '#a9ecff',
    accent: '#5fe1ff',
  },

  arrival: '#eaf6ff',
} as const
// ds-allow-hardcode:end
