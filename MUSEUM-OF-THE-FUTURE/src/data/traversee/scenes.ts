import { findExhibition } from '../exhibitions'

/**
 * La Traversée : tout le texte du voyage en train, modifiable ici.
 *
 * Chaque scène renvoie à une fiche du musée (`fiche`, ex. « T-02 ») : la fiche
 * est la source de vérité (dates, faits, sources citées). Le texte ci-dessous
 * en est un résumé court, lisible pendant le passage devant la fenêtre.
 *
 * Étiquettes affichées au passager :
 *   - fait vérifié          → « Fait historique vérifié » (fiches 2006 à 2026)
 *   - projection            → « Projection scientifique » (fiches 2026 à 2036)
 *   - souvenir-du-futur     → « Souvenir du futur » (scénarios imaginés 2036 à 2046)
 */

export type RouteId = 'passe' | 'futur'
export type SceneKind = 'fait-verifie' | 'projection' | 'souvenir-du-futur'

export interface TraverseeScene {
  /** Identifiant stable de la scène. */
  id: string
  /** Code de la fiche du musée qui fait foi (référence interne). */
  fiche: string
  /** Identifiant de la fiche dans `src/data/exhibitions` (vérifié au chargement). */
  exhibitId: string
  kind: SceneKind
  /** Date ou période affichée, telle que la fiche la donne. */
  date: string
  /** Grand repère affiché sur le décor (une année). */
  year: string
  title: string
  /** Une ou deux phrases, tirées de la fiche. */
  narration: string
  /** Ce que le passager voit par la fenêtre (description pour l'accessibilité et l'équipe). */
  visual: string
  /** Objet 3D du musée réutilisé comme décor (voir `museum/rooms/visuals.tsx`). */
  model: string
}

export interface TraverseeRoute {
  id: RouteId
  label: string
  /** Indice affiché sous le bouton de choix. */
  hint: string
  span: string
  closing: string
  closingDetail: string
  scenes: TraverseeScene[]
}

export const KIND_LABEL: Record<SceneKind, string> = {
  'fait-verifie': 'Fait historique vérifié',
  projection: 'Projection scientifique',
  'souvenir-du-futur': 'Souvenir du futur',
}

/** Textes de l'interface, hors scènes. */
export const TRAVERSEE_TEXT = {
  kicker: 'Terminal de départ · Année 2026',
  title: 'La Traversée',
  lead: 'Prenez place. Ce train traverse la Porte chronologique, puis le tunnel du temps.',
  start: 'Commencer la traversée',
  departure: 'Départ. La Porte chronologique approche.',
  crossing: 'Passage de la Porte chronologique',
  tunnel: 'Tunnel du temps',
  question: 'Quel temps voulez-vous découvrir ?',
  questionHelp: 'Prenez votre temps : le train vous attend dans le tunnel.',
  arrivalKicker: 'Arrivée · Musée du Futur 2046',
  enterMuseum: 'Entrer au Musée du Futur',
  replay: 'Rejouer la traversée',
  museumPreparing: 'Le musée se prépare. Encore un instant.',
  noWebGL: 'Affichage 3D indisponible sur cet appareil : le voyage continue en texte.',
}

export const ROUTES: Record<RouteId, TraverseeRoute> = {
  passe: {
    id: 'passe',
    label: 'Voir le passé',
    hint: 'De 2007 à 2026 · faits vérifiés, sources citées',
    span: '2007 → 2026',
    closing: 'Vingt ans de progrès, documentés. Le musée garde la suite.',
    closingDetail: 'Chaque scène vient d’une fiche du musée, avec ses sources. Retrouvez-les dans les six ailes.',
    scenes: [
      {
        id: 'passe-smartphone',
        fiche: 'T-02',
        exhibitId: 'technology-smartphone',
        kind: 'fait-verifie',
        date: '2007 · 2008',
        year: '2007',
        title: 'Le smartphone entre dans la poche',
        narration:
          'L’ordinateur personnel quitte le bureau pour la poche : écran tactile, Internet mobile, GPS et capteurs réunis dans un seul objet.',
        visual: 'Un téléphone à écran tactile, éclairé comme une vitrine d’époque.',
        model: 'phone',
      },
      {
        id: 'passe-crispr',
        fiche: 'M-03',
        exhibitId: 'medicine-crispr',
        kind: 'fait-verifie',
        date: 'Juin 2012',
        year: '2012',
        title: 'CRISPR-Cas9, les ciseaux génétiques',
        narration:
          'Un système de défense de bactérie devient un outil universel pour modifier l’ADN.',
        visual: 'Une double hélice d’ADN entourée d’un anneau de lumière.',
        model: 'dna-cell',
      },
      {
        id: 'passe-lanceur',
        fiche: 'E-03',
        exhibitId: 'space-reusable',
        kind: 'fait-verifie',
        date: '21 décembre 2015',
        year: '2015',
        title: 'Le lanceur réutilisable',
        narration:
          'Pendant soixante ans, on jetait une fusée après chaque vol. On apprend à la faire revenir.',
        visual: 'Une fusée debout sur son pas de tir, sous un ciel de crépuscule.',
        model: 'rocket',
      },
      {
        id: 'passe-ndi-2018',
        fiche: 'T-07',
        exhibitId: 'technology-ni2018-cockpit',
        kind: 'fait-verifie',
        date: '6 et 7 décembre 2018',
        year: '2018',
        title: 'Nuit de l’Info 2018 : le cockpit de l’explorateur',
        narration:
          'Comment une application peut-elle veiller sur un humain seul, épuisé, dans un désert, sans le distraire de sa survie ?',
        visual: 'Le tableau de bord numérique d’un explorateur, lumières de veille allumées.',
        model: 'cockpit',
      },
      {
        id: 'passe-arn',
        fiche: 'M-06',
        exhibitId: 'medicine-mrna',
        kind: 'fait-verifie',
        date: '2 décembre 2020',
        year: '2020',
        title: 'Les vaccins à ARN messager',
        narration:
          'Donner aux cellules la recette d’une protéine du virus, plutôt que le virus lui-même. Première autorisation le 2 décembre 2020, au Royaume-Uni.',
        visual: 'Un brin d’ARN messager qui ondule dans la lumière.',
        model: 'mrna',
      },
      {
        id: 'passe-ndi-2020',
        fiche: 'C-07',
        exhibitId: 'environment-ni2020-surfers',
        kind: 'fait-verifie',
        date: '3 et 4 décembre 2020',
        year: '2020',
        title: 'Nuit de l’Info 2020 : les surfeurs, sentinelles de l’eau',
        narration:
          'Et si chaque session de surf devenait une donnée pour défendre l’océan ? Le sujet était porté par la Surfrider Foundation.',
        visual: 'Une vague stylisée et une planche, à marée haute.',
        model: 'surf-wave',
      },
      {
        id: 'passe-webb',
        fiche: 'E-05',
        exhibitId: 'space-jwst',
        kind: 'fait-verifie',
        date: '25 décembre 2021',
        year: '2021',
        title: 'Le télescope spatial James Webb',
        narration:
          'Un miroir de 6,5 m replié comme un origami part voir l’Univers dans l’infrarouge.',
        visual: 'Le miroir doré en nid d’abeille du télescope, déplié.',
        model: 'jwst',
      },
      {
        id: 'passe-artemis',
        fiche: 'E-09',
        exhibitId: 'space-artemis-2',
        kind: 'fait-verifie',
        date: 'Avril 2026',
        year: '2026',
        title: 'Artemis II, autour de la Lune',
        narration:
          'Quatre astronautes vont plus loin de la Terre qu’aucun humain avant eux. Le passé rejoint le présent.',
        visual: 'Une capsule habitée qui revient vers la Terre.',
        model: 'capsule',
      },
    ],
  },
  futur: {
    id: 'futur',
    label: 'Voir le futur',
    hint: 'De 2026 à 2046 · projections et souvenirs du futur',
    span: '2026 → 2046',
    closing: 'Ce futur n’est pas écrit. Le musée vous montre comment on le prépare.',
    closingDetail:
      'Les projections s’appuient sur la recherche actuelle. Les souvenirs du futur sont des scénarios imaginés, signalés comme tels.',
    scenes: [
      {
        id: 'futur-lune',
        fiche: 'E-11',
        exhibitId: 'space-lunar-landing',
        kind: 'projection',
        date: 'Entre 2026 et 2036',
        year: '2028',
        title: 'Le retour sur la surface lunaire',
        narration: 'Le premier atterrissage du programme Artemis est visé en 2028. Ce sont des dates annoncées, pas des certitudes.',
        visual: 'La Lune, ses cratères éclairés de biais.',
        model: 'moon',
      },
      {
        id: 'futur-plage',
        fiche: 'C-12',
        exhibitId: 'environment-predictive-models',
        kind: 'projection',
        date: 'Entre 2026 et 2036',
        year: '2032',
        title: 'Prévoir l’eau d’une plage comme la météo',
        narration: 'Des modèles prédictifs annoncent la qualité d’une plage à l’avance, dans le prolongement du défi de 2020.',
        visual: 'Des ondes concentriques à la surface de l’eau, lues par des capteurs.',
        model: 'waves',
      },
      {
        id: 'futur-interfaces',
        fiche: 'M-13',
        exhibitId: 'medicine-neural-interfaces',
        kind: 'projection',
        date: 'Entre 2026 et 2036',
        year: '2034',
        title: 'Écrire par la pensée',
        narration: 'En essais cliniques, des interfaces cerveau-machine permettent déjà de produire du texte. La projection : des prothèses qui s’adaptent et rendent le toucher.',
        visual: 'Un cerveau stylisé, traversé de connexions lumineuses.',
        model: 'brain',
      },
      {
        id: 'futur-base-lunaire',
        fiche: 'E-14',
        exhibitId: 'space-lunar-base',
        kind: 'souvenir-du-futur',
        date: 'Entre 2036 et 2046',
        year: '2038',
        title: 'Une base lunaire habitée en permanence',
        narration: 'Un habitat protégé par le régolithe, des équipages qui se relaient pour des séjours de plusieurs mois. Un scénario imaginé, pas une prévision.',
        visual: 'Deux dômes posés dans le régolithe, reliés par un couloir.',
        model: 'lunar-base',
      },
      {
        id: 'futur-quartier',
        fiche: 'H-12',
        exhibitId: 'energy-autonomous-district',
        kind: 'souvenir-du-futur',
        date: 'Entre 2036 et 2046',
        year: '2041',
        title: 'Le quartier qui produit son énergie',
        narration: 'Des façades productrices, des batteries de quartier et de la chaleur partagée entre voisins.',
        visual: 'Un îlot de tours végétalisées, au lever du jour.',
        model: 'city-green',
      },
      {
        id: 'futur-eau',
        fiche: 'C-17',
        exhibitId: 'environment-year-round-water',
        kind: 'souvenir-du-futur',
        date: 'Entre 2036 et 2046',
        year: '2043',
        title: 'Une eau suivie toute l’année',
        narration: 'Le prolongement imaginé du défi de 2020 : la surveillance de l’eau ne s’arrête plus à la fin de l’été.',
        visual: 'Une vague et une planche, veillées par des balises.',
        model: 'surf-wave',
      },
      {
        id: 'futur-cooperation',
        fiche: 'T-15',
        exhibitId: 'technology-human-ai',
        kind: 'souvenir-du-futur',
        date: 'Entre 2036 et 2046',
        year: '2046',
        title: 'Humains et IA, chacun son rôle',
        narration: 'L’IA prépare, vérifie et explique. L’humain fixe les objectifs et tranche.',
        visual: 'Deux anneaux entrelacés, l’un chaud, l’autre froid.',
        model: 'handshake',
      },
    ],
  },
}

/** En développement : signale toute scène dont la fiche n'existe plus. */
if (import.meta.env.DEV) {
  for (const route of Object.values(ROUTES)) {
    for (const scene of route.scenes) {
      const fiche = findExhibition(scene.exhibitId)
      if (!fiche) console.warn(`[Traversée] fiche introuvable pour la scène ${scene.id} (${scene.exhibitId})`)
      else if (fiche.code !== scene.fiche) console.warn(`[Traversée] code ${scene.fiche} différent de ${fiche.code} pour ${scene.id}`)
    }
  }
}
