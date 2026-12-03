import { useSyncExternalStore } from 'react'

/**
 * Le temps de la traversée Eurotunnel, partagé avec le site Mission sous la Manche.
 *
 * Le site garde l'état de sa traversée dans localStorage (`msm.journey`). Le musée
 * étant une autre page, il reprend ce temps à son ouverture, le fait avancer, et
 * l'écrit à son tour : au retour sur le site, la traversée continue là où elle en est.
 * Sans traversée en cours (musée ouvert directement), aucune limite de temps.
 */
const KEY = 'msm.journey'
/** Durées du site (voir src/data/journey.js) : 35 min, ou 80 s en démonstration. */
const TOTAL_SEC = 2100
const DEMO_SEC = 80

interface Saved {
  mode?: 'real' | 'demo'
  status?: 'idle' | 'running' | 'paused' | 'finished'
  elapsed?: number
  [k: string]: unknown
}

export interface CrossingSnapshot {
  /** Une traversée est en cours (en marche ou en pause) : le temps compte. */
  active: boolean
  running: boolean
  finished: boolean
  /** Temps restant affiché, sur l'échelle des 35 minutes (même en démonstration). */
  remaining: number
}

function read(): Saved | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Saved) : null
  } catch {
    return null
  }
}

function write(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* stockage indisponible : le temps reste local à la page */
  }
}

let saved: Saved | null = null
let snapshot: CrossingSnapshot = { active: false, running: false, finished: false, remaining: 0 }
const listeners = new Set<() => void>()
let timer = 0

const duration = (s: Saved) => (s.mode === 'demo' ? DEMO_SEC : TOTAL_SEC)

function compute() {
  const s = saved
  if (!s || !s.status || s.status === 'idle') {
    snapshot = { active: false, running: false, finished: false, remaining: 0 }
  } else {
    const dur = duration(s)
    const fraction = Math.min(1, (s.elapsed ?? 0) / dur)
    const finished = s.status === 'finished' || fraction >= 1
    snapshot = { active: !finished, running: s.status === 'running' && !finished, finished, remaining: Math.max(0, (1 - fraction) * TOTAL_SEC) }
  }
  listeners.forEach((l) => l())
}

function start() {
  saved = read()
  // Le site recharge une traversée « en marche » en pause : on la reprend ici, puisque le passager voyage toujours.
  compute()
  let last = performance.now()
  let sinceWrite = 0
  timer = window.setInterval(() => {
    const now = performance.now()
    const dt = (now - last) / 1000
    last = now
    const s = saved
    if (!s || s.status !== 'running') return
    const dur = duration(s)
    s.elapsed = Math.min(dur, (s.elapsed ?? 0) + dt)
    if (s.elapsed >= dur) s.status = 'finished'
    sinceWrite += dt
    // Écrit régulièrement, et tout de suite à la fin ; `handoffAt` dit au site de poursuivre sans pause
    if (sinceWrite >= 1 || s.status === 'finished') {
      sinceWrite = 0
      write({ ...s, handoffAt: Date.now() })
    }
    compute()
  }, 250)
  // Le site ouvert dans un autre onglet change la traversée (pause, reprise, remise à zéro)
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) reloadCrossing()
  })
  // Avant de quitter la page : dernier enregistrement du temps
  window.addEventListener('pagehide', () => {
    if (saved && saved.status === 'running') write({ ...saved, handoffAt: Date.now() })
  })
}

/** Relit la traversée enregistrée (autre onglet, tests). */
export function reloadCrossing() {
  saved = read()
  compute()
}

function subscribe(l: () => void) {
  if (!timer) start()
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Temps de traversée restant, mis à jour quatre fois par seconde. */
export function useCrossingClock() {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot)
}

/** « 24:31 » */
export function formatClock(sec: number) {
  const s = Math.max(0, Math.ceil(sec))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** « 24 min » ou « 45 s » */
export function formatDuration(sec: number) {
  const s = Math.max(0, Math.round(sec))
  return s >= 60 ? `${Math.round(s / 60)} min` : `${s} s`
}
