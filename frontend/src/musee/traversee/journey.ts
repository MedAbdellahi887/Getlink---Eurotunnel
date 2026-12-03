import { stationCount, type RouteId } from '../data/traversee/scenes'

/**
 * La Traversée : machine à états du voyage et horloge partagée.
 *
 * Une seule horloge (boucle rAF côté interface) fait avancer le voyage ; la
 * scène 3D lit `JourneyStore` à chaque image sans provoquer de rendu React.
 * Ainsi le texte, le son et la 3D restent synchronisés, la pause fige tout,
 * et le voyage continue en texte même si la 3D ne peut pas s'afficher.
 */
export type Phase = 'opening' | 'departure' | 'crossing' | 'tunnel' | 'choice' | 'simulation' | 'arrival' | 'terminus'

/** Durées en secondes. */
export const TIMING = {
  /** Accueil automatique : fondu, phrase de bienvenue, puis départ tout seul. */
  welcome: 5.2,
  departure: 8.5,
  crossing: 1.6,
  /** Instant du passage de la Porte, dans la phase « crossing ». */
  crossingPeak: 0.62,
  tunnel: 2.6,
  /** Réaction du tunnel au choix et rotation du regard vers la fenêtre. */
  lead: 2.8,
  /** Arrivée d'une gare devant la fenêtre, et départ vers la suivante. */
  stationIn: { passe: 1.9, futur: 1.7 } as Record<RouteId, number>,
  stationOut: 1.1,
  /** Changement de thème dans une gare. */
  catIn: 0.5,
  settle: 3.6,
  /** Arrêt du train quand le temps de traversée est écoulé. */
  stop: 2.4,
}

/** Vitesse du train (m/s) par route pendant la simulation. */
const ROUTE_SPEED: Record<RouteId, number> = { passe: 15, futur: 30 }
const TOP_SPEED = 36
const TUNNEL_SPEED = 22
const CHOICE_SPEED = 8

export interface JourneyStore {
  phase: Phase
  /** Temps écoulé dans la phase (s). */
  t: number
  route: RouteId | null
  /** Gare affichée (simulation), -1 avant la première. */
  station: number
  /** Temps depuis l'arrivée en gare (s). */
  stationT: number
  /** Gare demandée : différente de `station` pendant le départ vers une autre gare. */
  target: number
  /** Temps depuis le départ de la gare (s), quand `target` diffère de `station`. */
  leaveT: number
  /** Thème affiché dans la gare (index de `CATEGORIES`) et temps depuis le changement. */
  cat: number
  catT: number
  speed: number
  /** Distance totale parcourue (m) : fait défiler poteaux, anneaux, traînées. */
  distance: number
  /** Distance parcourue depuis le départ (m). */
  covered: number
  /** Position de la Porte par rapport au passager (m, négatif = devant). */
  portalZ: number
  /** 0 : regard vers l'avant ; 1 : regard vers la grande fenêtre. */
  look: number
  /** Voile blanc du passage de la Porte (0..1). */
  flash: number
  /** Voile sombre des fondus en mouvement réduit (0..1). */
  veil: number
  /** 0 : extérieur (gare, campagne) ; 1 : tunnel du temps. */
  inTunnel: boolean
  paused: boolean
  reduced: boolean
  /** Pointeur normalisé (-1..1), pour un léger regard qui suit la souris. */
  pointerX: number
  pointerY: number
}

export function createStore(reduced: boolean): JourneyStore {
  return {
    phase: 'opening',
    t: 0,
    route: null,
    station: -1,
    stationT: 0,
    target: -1,
    leaveT: 0,
    cat: 0,
    catT: 0,
    speed: 0,
    distance: 0,
    covered: 0,
    portalZ: -PORTAL_DISTANCE,
    look: 0,
    flash: 0,
    veil: 0,
    inTunnel: false,
    paused: false,
    reduced,
    pointerX: 0,
    pointerY: 0,
  }
}

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
const lerp = (a: number, b: number, k: number) => a + (b - a) * k

/** Vitesse pendant le départ : le train s'élance doucement puis accélère. */
const departureSpeed = (t: number) => TOP_SPEED * Math.pow(Math.min(1, t / TIMING.departure), 1.7)
const crossingSpeed = (t: number) => lerp(TOP_SPEED, TUNNEL_SPEED, smooth(0, TIMING.crossing, t))

/** Distance parcourue entre le départ et le passage de la Porte (intégrée une fois). */
export const PORTAL_DISTANCE = (() => {
  let d = 0
  const step = 1 / 240
  for (let t = 0; t < TIMING.departure; t += step) d += departureSpeed(t) * step
  for (let t = 0; t < TIMING.crossingPeak; t += step) d += crossingSpeed(t) * step
  return d
})()

/** Le train quitte la gare : vers une autre gare, ou vers l'arrivée après la dernière. */
export function goToStation(s: JourneyStore, target: number) {
  if (s.phase !== 'simulation' || !s.route || s.station < 0 || s.target !== s.station) return
  const t = Math.max(0, Math.min(stationCount(s.route), target))
  if (t === s.station) return
  s.target = t
  s.leaveT = 0
}

/** Change de thème dans la gare courante. */
export function setCategory(s: JourneyStore, cat: number, count: number) {
  if (s.phase !== 'simulation' || s.station < 0) return
  s.cat = ((cat % count) + count) % count
  s.catT = 0
}

/**
 * Fait avancer le voyage de `dt` secondes. Renvoie la phase suivante si la
 * phase courante est terminée (la transition est appliquée par l'appelant).
 */
export function advance(s: JourneyStore, dt: number): Phase | null {
  if (s.paused) return null
  s.t += dt
  let next: Phase | null = null

  switch (s.phase) {
    case 'opening':
      s.speed = 0
      if (s.t >= TIMING.welcome) next = 'departure'
      break
    case 'departure': {
      s.speed = departureSpeed(s.t)
      if (s.t >= TIMING.departure) next = 'crossing'
      break
    }
    case 'crossing': {
      s.speed = crossingSpeed(s.t)
      // Hausse de lumière douce, centrée sur le passage
      s.flash = Math.exp(-Math.pow((s.t - TIMING.crossingPeak) / 0.3, 2))
      if (s.t >= TIMING.crossingPeak) s.inTunnel = true
      if (s.t >= TIMING.crossing) {
        s.flash = 0
        next = 'tunnel'
      }
      break
    }
    case 'tunnel':
      s.speed = lerp(TUNNEL_SPEED, CHOICE_SPEED, smooth(0, TIMING.tunnel, s.t))
      if (s.t >= TIMING.tunnel) next = 'choice'
      break
    case 'choice':
      s.speed = CHOICE_SPEED
      break
    case 'simulation': {
      const route = s.route ?? 'passe'
      const atStation = s.station >= 0 && s.target === s.station && s.stationT > TIMING.stationIn[route]
      // Le train ralentit en gare (le tunnel défile doucement), puis repart
      const cruise = atStation ? ROUTE_SPEED[route] * 0.3 : ROUTE_SPEED[route]
      s.speed = lerp(s.speed, s.t < TIMING.lead ? lerp(CHOICE_SPEED, ROUTE_SPEED[route], smooth(0, TIMING.lead, s.t)) : cruise, 1 - Math.exp(-dt * 1.6))
      s.look = s.reduced ? (s.t > TIMING.lead * 0.5 ? 1 : 0) : smooth(0.2, 2.2, s.t)
      if (s.t < TIMING.lead) {
        s.station = -1
        s.target = -1
        break
      }
      if (s.station < 0) {
        s.station = 0
        s.target = 0
        s.stationT = 0
        s.cat = 0
        s.catT = 0
      }
      s.stationT += dt
      s.catT += dt
      if (s.target !== s.station) {
        s.leaveT += dt
        if (s.leaveT >= TIMING.stationOut) {
          if (s.target >= stationCount(route)) next = 'arrival'
          else {
            s.station = s.target
            s.stationT = 0
            s.cat = 0
            s.catT = 0
            s.leaveT = 0
          }
        }
      }
      break
    }
    case 'arrival': {
      const route = s.route ?? 'passe'
      s.speed = lerp(ROUTE_SPEED[route], 0, smooth(0, TIMING.settle, s.t))
      s.look = s.reduced ? (s.t > 0.6 ? 0 : 1) : 1 - smooth(0.4, 2.6, s.t)
      break
    }
    case 'terminus': {
      // Le temps de traversée est écoulé : le train s'arrête, le regard revient vers l'avant
      s.speed = lerp(s.speed, 0, smooth(0, TIMING.stop, s.t))
      s.look = s.reduced ? 0 : Math.max(0, s.look - dt * 0.6)
      break
    }
  }

  // Le train n'avance qu'au rythme de sa vitesse (mouvement réduit : décor presque immobile)
  s.distance += s.speed * dt * (s.reduced ? 0.18 : 1)

  // La Porte : visible pendant le départ, elle atteint le passager au passage
  if (s.phase === 'departure' || s.phase === 'crossing') {
    s.covered += s.speed * dt
    let z = Math.min(4, s.covered - PORTAL_DISTANCE)
    // Mouvement réduit : la Porte se rapproche par paliers, entre deux fondus
    if (s.reduced && s.phase === 'departure') {
      const k = s.t / TIMING.departure
      z = -PORTAL_DISTANCE * (k < 0.47 ? 1 : k < 0.78 ? 0.5 : 0.16)
    }
    s.portalZ = z
  }

  s.veil = s.reduced ? reducedVeil(s) : 0
  // Accueil : la voiture sort du noir, comme des yeux qui s'ouvrent
  if (s.phase === 'opening') s.veil = 1 - smooth(0.1, s.reduced ? 0.6 : 1.8, s.t)
  return next
}

/** Fondus au noir qui remplacent les mouvements de caméra en mode réduit. */
function reducedVeil(s: JourneyStore) {
  const dip = (center: number, width = 0.45) => Math.max(0, 1 - Math.abs(s.t - center) / width)
  if (s.phase === 'departure') {
    // Les paliers de la Porte tombent environ à 45 % et 75 % du départ
    return Math.max(dip(TIMING.departure * 0.47), dip(TIMING.departure * 0.78)) * 0.85
  }
  if (s.phase === 'opening') return 0
  if (s.phase === 'simulation') return dip(TIMING.lead * 0.5) * 0.9
  if (s.phase === 'arrival') return dip(0.6) * 0.9
  return 0
}

/** Remet le voyage à zéro (rejouer). */
export function resetStore(s: JourneyStore) {
  Object.assign(s, createStore(s.reduced), { pointerX: s.pointerX, pointerY: s.pointerY })
}

/** Entre dans une phase en remettant son temps à zéro. */
export function enter(s: JourneyStore, phase: Phase) {
  s.phase = phase
  s.t = 0
  if (phase === 'simulation') {
    s.station = -1
    s.stationT = 0
    s.target = -1
    s.leaveT = 0
    s.cat = 0
    s.catT = 0
    s.inTunnel = true
  }
  if (phase === 'choice' || phase === 'tunnel') s.inTunnel = true
}
