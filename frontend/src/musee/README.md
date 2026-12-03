# Musée du Futur 2046 — Nuit de l'Info 2026

Un musée 3D immersif en plein écran (React, TypeScript, Vite, React Three Fiber). Le visiteur part de
2026, maintient « Partir » pour ouvrir la Porte chronologique, traverse le voyage temporel jusqu'en 2046,
rencontre ARIA et explore six ailes couvrant chacune 2006–2046.

```bash
npm install
npm run dev      # développement
npm run build    # build de production
```

## Le parcours

1. **Terminal de départ (2026)** : pendant que le visiteur lit l'accueil, le musée se prépare en arrière-plan
   (état réel affiché : « Préparation du musée · X % », puis « Musée prêt »). La porte ne s'ouvre qu'une fois
   le musée prêt.
2. **Voyage temporel** : animation cinématique GSAP + tunnel 3D, sans aucun chargement pendant le trajet.
3. **Galerie d'arrivée et ARIA** : accueil en français (avec les défis Nuit de l'Info 2018 et 2020), puis
   visite guidée ou exploration libre.
4. **Grande Rotonde** : l'Hélice du progrès et six portails.
5. **Six ailes**, même chronologie : à gauche l'histoire vérifiée (2006–2016, 2016–2026), à droite les
   projections (2026–2036) et scénarios (2036–2046), toujours étiquetés.
6. **Navette (T)**, **Passeport (P)**, **Terminer la visite** : bilan d'ARIA puis retour en 2026.

## La Traversée : le voyage en train qui ouvre le musée

Le musée est une page du site Mission sous la Manche (`/musee/`). Sur la page Traversée du site, une fois
le départ donné, la carte **« Voyagez dans le temps »** y mène. La Traversée (`src/musee/traversee/`) est
branchée dans `src/musee/App.tsx` à l'étape `welcome`.

1. **Accueil automatique** : la voiture sort du noir, « Bienvenue à bord » s'affiche, puis le train part seul.
2. **Départ** : la Porte chronologique (blanche et or) approche, éclaire la voiture, le train entre dans le tunnel.
3. **Question** : « Quel temps voulez-vous découvrir ? », Voir le passé ou Voir le futur.
4. **Gares** : le passé s'arrête en 2007, 2012, 2018, 2020 et 2026 ; le futur en 2030, 2034, 2040 et 2046.
   Chaque gare présente les **six thèmes** du musée (Technologie, Santé, Environnement, Espace, Société,
   Énergie). Les flèches de part et d'autre de la gare (ou les touches gauche et droite) changent de thème ;
   la carte affiche la fiche. « Gare suivante » fait repartir le train.
5. **Temps de traversée** : le temps restant de la traversée Eurotunnel du site s'affiche en haut. Il est lu
   dans `localStorage` (`msm.journey`), avance dans le musée et y est réécrit : au retour, la traversée continue.
   - voyage fini avant la fin du temps : l'arrivée propose **Continuer vers le musée** (ARIA, les six ailes) ;
   - temps écoulé avant la fin du voyage : le train s'arrête (**Terminus**) et renvoie vers la traversée.
   Musée ouvert sans traversée en cours : aucune limite de temps.

- **Contenu modifiable** : `src/musee/data/traversee/scenes.ts`. Chaque gare liste six codes de fiches (un par
  thème) ; titre, date, résumé et objet 3D viennent de la fiche du musée. En développement, une alerte signale
  une fiche absente ou rangée dans le mauvais thème.
- **Étiquettes** : « Fait historique vérifié » (2006 à 2026), « Projection scientifique » (2026 à 2036),
  « Souvenir du futur » (scénarios imaginés 2036 à 2046).
- **États** : `opening → departure → crossing → tunnel → choice → simulation → arrival`, plus `terminus`
  (`src/musee/traversee/journey.ts`) ; une seule horloge : pause, passer, gares, rejouer.
- **Accessibilité** : clavier, focus sur l'accueil, la question, la première fiche puis l'arrivée ; son coupé
  par défaut ; mouvement réduit (fondus, caméra fixe) ; tout le texte reste lisible sans 3D.
- **Tests** : `?test=1` expose `window.__traversee` (état du voyage) et `window.__crossingReload()`.

## Contenu : 104 fiches en français

`src/musee/data/exhibitions/*.ts` reprend les 88 fiches du guide éditorial du projet, plus 16 fiches nouvelles
(surtout prospectives, pour équilibrer les quatre périodes). Chaque fiche affiche son **niveau de certitude**
(Fait historique vérifié · Technologie existante · Recherche en cours · Projection scientifique · Scénario
imaginé pour 2046) et se lit en six onglets : Aperçu, Fonctionnement, Impact, Limites, Perspectives, Sources.

Les défis **Nuit de l'Info** sont des innovations à part entière, intégrées aux salles :

| Défi | Fiche | Salle |
|---|---|---|
| 2018 — l'assistance numérique d'un explorateur en conditions extrêmes | T-07 · Le cockpit numérique de l'explorateur | II Technologie et IA |
| 2018 | E-07 · Du désert du Namib à la base lunaire | IV Espace et exploration |
| 2020 — suivre l'activité des surfeurs et leur exposition à leur milieu | C-07 · Les surfeurs, sentinelles de la qualité de l'eau | III Environnement et climat |
| 2020 | H-07 · Le littoral habité | VI Énergie et vie du futur |

Règles respectées : l'INSAF est citée sans nom d'équipe, classement ni prix ; SurfClean (BigEight) est
présenté comme un projet réalisé pendant l'édition 2020 et récompensé dans des défis partenaires, jamais
comme vainqueur général. Les interprétations du musée sont signalées « Lecture du musée ».

## Performances : causes identifiées et corrections

| Symptôme | Cause réelle | Correction |
|---|---|---|
| Blocage au début du voyage 2026 → 2046 | Tout le musée (2e contexte WebGL, textures procédurales dont un sol 2048² calculé pixel par pixel, centaines d'étiquettes, compilation synchrone de tous les shaders) était créé à 0,7 s du voyage, sur le fil principal | Préparation pendant l'écran d'accueil : bruit calculé dans un Web Worker, bâtiment monté par étapes en temps libre, textures envoyées au GPU par tranches de 8 ms, shaders compilés en parallèle (`compileAsync`, y compris la variante post-traitement), canvas caché en `frameloop="never"` (`src/musee/museum/preload/`) |
| Saccades pendant le voyage | 3 `setState` React par image dans la timeline GSAP | Compteur et barre écrits directement dans le DOM |
| Saccades en passant d'une zone à l'autre | ~24 lumières ponctuelles dans des groupes affichés/masqués : chaque changement du nombre de lumières visibles recompilait tous les shaders | Pool fixe de 6 lumières réelles réattribuées aux sources utiles avec fondu (`scene/LightRig.tsx`) |
| Saccades à l'approche d'une aile | Expositions montées/démontées à la volée (textures + matériaux) | Expositions montées une fois pendant la préparation, puis seulement masquées |
| Recompilation au changement de qualité | Le gouverneur coupait ombres et post-traitement | Ombres et post-traitement fixés pour la visite ; le gouverneur ne baisse que la résolution, les reflets et le MSAA |
| Vitesse irrégulière, latence | Pas de temps brut (gigue rAF, GC), amortissement du regard à 90 ms, `JSON.stringify` à chaque image, `getBoundingClientRect` à chaque mouvement de souris | Pas de temps lissé, regard à ~60 ms, accélération plus franche, comparaisons sans allocation, rectangle en cache |
| Re-rendu de toute la scène 3D | Le contexte React (étape, passeport) re-rendait tout le bâtiment | `MuseumScene` et `RoomWing` mémoïsés |

Ombres rafraîchies 7 à 8 fois par seconde (scène statique), polices Google limitées à celles utilisées.

## Paramètres d'URL (développement)

- `?quality=low|medium|high` fixe la qualité · `?journey=free` saute l'introduction d'ARIA
- `?pose=x,z,lacetDeg,tangageDeg` place la caméra · `?test=1` expose `window.__museumTest` aux tests automatisés

## Commandes

Glisser pour regarder · Z Q S D (ou W A S D sur clavier QWERTY) ou flèches pour marcher · Maj pour accélérer ·
molette pour avancer · clic au sol pour s'y rendre · Entrée pour interagir · Échap pour revenir.
Tactile : joystick et toucher. Les animations réduites sont respectées.

Fichiers obsolètes pouvant être supprimés : `src/musee/components/stages/ArrivalPreview.tsx`,
`src/musee/components/common/{EraBadge,HoloPanel,TopChronoBar}.tsx`, `src/musee/components/three/RetroPortalScene.tsx`,
`src/musee/museum/rooms/medicine/{MedicineWing.tsx,PeriodBay.tsx,Vitrine.tsx,exhibitSlots.ts,materials.ts}`.
