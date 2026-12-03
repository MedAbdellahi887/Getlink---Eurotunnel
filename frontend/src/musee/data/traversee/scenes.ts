import { ALL_EXHIBITIONS } from '../exhibitions'
import { THEMATIC_ROOMS } from '../rooms'
import type { Exhibition, RoomId } from '../../types/museum'

/**
 * La Traversée : tout le contenu du voyage en train, modifiable ici.
 *
 * Chaque route s'arrête à plusieurs gares (une année chacune). À chaque gare,
 * les six thèmes du musée sont présents : le passager passe de l'un à l'autre
 * avec les flèches, et la carte affiche la fiche correspondante.
 *
 * Une gare liste six codes de fiches (ex. « T-02 »), un par thème, dans
 * l'ordre de `CATEGORIES`. La fiche du musée est la source de vérité : titre,
 * date, résumé et objet 3D viennent de `src/musee/data/exhibitions`.
 *
 * Étiquettes affichées au passager :
 *   - fait vérifié          → « Fait historique vérifié » (fiches 2006 à 2026)
 *   - projection            → « Projection scientifique » (fiches 2026 à 2036)
 *   - souvenir-du-futur     → « Souvenir du futur » (scénarios imaginés 2036 à 2046)
 */

export type RouteId = 'passe' | 'futur'
export type SceneKind = 'fait-verifie' | 'projection' | 'souvenir-du-futur'

/** Les six thèmes, dans l'ordre des flèches. */
export const CATEGORIES: { room: RoomId; label: string }[] = [
  { room: 'technology', label: 'Technologie' },
  { room: 'medicine', label: 'Santé' },
  { room: 'environment', label: 'Environnement' },
  { room: 'space', label: 'Espace' },
  { room: 'society', label: 'Société' },
  { room: 'energy', label: 'Énergie' },
]

export interface TraverseeStation {
  /** Identifiant stable de la gare. */
  id: string
  /** Grand repère affiché sur le décor et dans l'interface. */
  year: string
  /** Six codes de fiches, un par thème, dans l'ordre de `CATEGORIES`. */
  fiches: [string, string, string, string, string, string]
}

/** Ce que la carte affiche pour un thème d'une gare (calculé depuis la fiche). */
export interface StationItem {
  code: string
  exhibitId: string
  room: RoomId
  category: string
  color: string
  kind: SceneKind
  date: string
  title: string
  summary: string
  detail: string
  /** Objet 3D du musée réutilisé comme décor (voir `museum/rooms/visuals.tsx`). */
  model: string
}

export interface TraverseeRoute {
  id: RouteId
  label: string
  /** Indice affiché sous le bouton de choix. */
  hint: string
  span: string
  /** Phrase d'ambiance avant la première gare. */
  lead: string
  closing: string
  closingDetail: string
  stations: TraverseeStation[]
}

export const KIND_LABEL: Record<SceneKind, string> = {
  'fait-verifie': 'Fait historique vérifié',
  projection: 'Projection scientifique',
  'souvenir-du-futur': 'Souvenir du futur',
}

/** Textes de l'interface. */
export const TRAVERSEE_TEXT = {
  kicker: 'Voie 2046 · Départ immédiat',
  title: 'Bienvenue à bord',
  lead: 'Installez-vous. Ce train ne traverse pas la mer : il traverse le temps.',
  countdown: 'Départ dans un instant',
  departure: 'Départ. La Porte chronologique approche.',
  crossing: 'Passage de la Porte chronologique',
  tunnel: 'Tunnel du temps',
  question: 'Quel temps voulez-vous découvrir ?',
  questionHelp: 'Prenez votre temps : le train vous attend dans le tunnel.',
  station: 'Gare',
  nextStation: 'Gare suivante',
  lastStation: 'Arriver au musée',
  prevStation: 'Gare précédente',
  prevCategory: 'Thème précédent',
  nextCategory: 'Thème suivant',
  arrivalKicker: 'Arrivée · Musée du Futur 2046',
  enterMuseum: 'Continuer vers le musée',
  replay: 'Rejouer la traversée',
  museumPreparing: 'Le musée se prépare. Encore un instant.',
  timeLeft: 'Temps de traversée',
  timeLeftArrival: 'Il vous reste {t} de traversée : le musée vous attend.',
  terminusKicker: 'Terminus',
  terminusTitle: 'Votre traversée est terminée.',
  terminusText: 'Le train est arrivé de l’autre côté de la Manche. La simulation s’arrête ici.',
  terminusBack: 'Retour à la traversée',
  noWebGL: 'Affichage 3D indisponible sur cet appareil : le voyage continue en texte.',
}

export const ROUTES: Record<RouteId, TraverseeRoute> = {
  passe: {
    id: 'passe',
    label: 'Voir le passé',
    hint: 'De 2007 à 2026 · 5 gares, 6 thèmes à chaque gare',
    span: '2007 → 2026',
    lead: 'Le tunnel se réchauffe. Les années défilent à rebours.',
    closing: 'Vingt ans de progrès, documentés. Le musée garde la suite.',
    closingDetail: 'Chaque thème vient d’une fiche du musée, avec ses sources. Retrouvez-les dans les six ailes.',
    stations: [
      // Technologie, Santé, Environnement, Espace, Société, Énergie
      { id: 'passe-2007', year: '2007', fiches: ['T-02', 'M-01', 'C-03', 'E-02', 'S-03', 'H-03'] },
      { id: 'passe-2012', year: '2012', fiches: ['T-03', 'M-03', 'C-02', 'E-03', 'S-01', 'H-01'] },
      { id: 'passe-2018', year: '2018', fiches: ['T-07', 'M-08', 'C-05', 'E-07', 'S-14', 'H-05'] },
      { id: 'passe-2020', year: '2020', fiches: ['T-11', 'M-06', 'C-07', 'E-06', 'S-04', 'H-07'] },
      { id: 'passe-2026', year: '2026', fiches: ['T-05', 'M-07', 'C-08', 'E-09', 'S-05', 'H-08'] },
    ],
  },
  futur: {
    id: 'futur',
    label: 'Voir le futur',
    hint: 'De 2030 à 2046 · 4 gares, 6 thèmes à chaque gare',
    span: '2030 → 2046',
    lead: 'Le tunnel se refroidit. Les années s’ouvrent devant vous.',
    closing: 'Ce futur n’est pas écrit. Le musée vous montre comment on le prépare.',
    closingDetail:
      'Les projections s’appuient sur la recherche actuelle. Les souvenirs du futur sont des scénarios imaginés, signalés comme tels.',
    stations: [
      { id: 'futur-2030', year: '2030', fiches: ['T-12', 'M-11', 'C-11', 'E-11', 'S-09', 'H-10'] },
      { id: 'futur-2034', year: '2034', fiches: ['T-18', 'M-13', 'C-12', 'E-13', 'S-10', 'H-11'] },
      { id: 'futur-2040', year: '2040', fiches: ['T-16', 'M-14', 'C-15', 'E-14', 'S-11', 'H-13'] },
      { id: 'futur-2046', year: '2046', fiches: ['T-15', 'M-17', 'C-17', 'E-16', 'S-12', 'H-12'] },
    ],
  },
}

/* ------------------------------------------------------------------ */
/* Lecture des fiches                                                  */
/* ------------------------------------------------------------------ */

let byCode: Map<string, Exhibition> | null = null
/** La fiche du musée qui porte ce code (ex. « T-02 »). */
function exhibit(code: string) {
  if (!byCode) byCode = new Map(ALL_EXHIBITIONS.filter((e) => e.code).map((e) => [e.code as string, e]))
  return byCode.get(code) ?? null
}

/** Premier énoncé d'un texte (pour la deuxième ligne de la carte). */
function firstSentence(text?: string) {
  if (!text) return ''
  const m = text.match(/^.*?[.!?](\s|$)/)
  return (m ? m[0] : text).trim()
}

const roomColor = (room: RoomId) => THEMATIC_ROOMS.find((r) => r.id === room)?.accentColor ?? 'currentColor'

/** La fiche d'un thème d'une gare, prête à afficher. */
export function stationItem(route: RouteId, station: number, cat: number): StationItem | null {
  const st = ROUTES[route].stations[station]
  if (!st) return null
  const code = st.fiches[cat]
  const e = exhibit(code)
  const c = CATEGORIES[cat]
  if (!e) return null
  const kind: SceneKind = e.period === '2036-2046' ? 'souvenir-du-futur' : e.period === '2026-2036' ? 'projection' : 'fait-verifie'
  return {
    code,
    exhibitId: e.id,
    room: c.room,
    category: c.label,
    color: roomColor(c.room),
    kind,
    date: e.yearLabel,
    title: e.title,
    summary: e.summary,
    detail: firstSentence(e.impact),
    model: e.visual ?? 'globe',
  }
}

export const stationCount = (route: RouteId) => ROUTES[route].stations.length

// En développement : chaque gare doit avoir ses six fiches, chacune dans le bon thème.
if (import.meta.env.DEV) {
  for (const route of Object.values(ROUTES)) {
    for (const st of route.stations) {
      st.fiches.forEach((code, i) => {
        const e = exhibit(code)
        if (!e) console.warn(`[Traversée] fiche ${code} introuvable (gare ${st.id})`)
        else if (e.roomId !== CATEGORIES[i].room) console.warn(`[Traversée] fiche ${code} n'est pas dans le thème ${CATEGORIES[i].label} (gare ${st.id})`)
      })
    }
  }
}
