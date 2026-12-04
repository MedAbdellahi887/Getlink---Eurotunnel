# Mission sous la Manche

**Site en ligne : https://mission-sous-la-manche.onrender.com**
API : https://mission-sous-la-manche-api.onrender.com (documentation : [`/api-docs`](https://mission-sous-la-manche-api.onrender.com/api-docs))

Compagnon numérique pour une traversée Eurotunnel de 35 minutes (défi secondaire Getlink, Nuit de l'Info 2026).
Application **offline-first**, bilingue FR/EN : simulateur de traversée avec 5 événements, mini-jeux, quiz d'histoire, bibliothèque de 5 livres, et le **Musée du Futur 2046** (notre sujet principal) auquel on accède par un voyage en train dans le temps.

![Accueil](docs/captures/accueil.jpg)

**Sommaire** : [Intégration au projet principal](#intégration-au-projet-principal--le-musée-du-futur-2046) · [Les 5 événements](#les-5-événements-de-la-traversée-page--traversée-) · [Ergonomie](#ergonomie) · [Accessibilité](#accessibilité) · [Gestion du mode dégradé](#gestion-du-mode-dégradé) · [Lancer le projet](#lancer-le-projet)

> L'API Render (offre gratuite) s'endort après 15 min sans visite : la première requête peut prendre environ 50 s. Le site, lui, fonctionne sans elle.

## Intégration au projet principal : le Musée du Futur 2046
Notre sujet principal est le **Musée du Futur 2046**, publié sur https://nuitprincipalsupnum.netlify.app/. Mission sous la Manche en est la porte d'entrée pendant la traversée :
1. La carte **« Musée du Futur »** (page Explorer) et la section **« Voyagez dans le temps »** (page Traversée) ouvrent **La Traversée** (`/musee/`), un train qui remonte le temps : on choisit le passé (5 gares, 2007 à 2026) ou le futur (4 gares, 2030 à 2046), avec 6 thèmes par gare (technologie, santé, environnement, espace, société, énergie).
2. Le temps de la traversée Eurotunnel est partagé avec le train du musée (`localStorage`) : le compte à rebours continue d'une page à l'autre.
3. À l'arrivée, **« Continuer vers le musée »** ouvre le musée publié **dans la page**, sous une barre fixe « Retour à Mission sous la Manche » et « Revenir au train ».
4. **Sans réseau** (dans le tunnel), c'est la version du musée embarquée dans le site qui s'ouvre, avec un lien de retour vers le site.

| Choix de l'époque | Une gare du train |
|---|---|
| ![Choix passé ou futur](docs/captures/musee-choix.jpg) | ![Gare 2007](docs/captures/musee-gare.jpg) |

## Stack
- **Frontend** : React 19, Vite 8, TypeScript (musée), React Router, react-i18next, Framer Motion, Three.js, `idb` (IndexedDB), Service Worker généré au build.
- **Backend** : Node.js, Express, Mongoose/MongoDB Atlas, Zod (validation), helmet, CORS, rate limiting, Swagger UI.
- **Hébergement** : Render (site statique + service web), déploiement automatique à chaque `git push` sur `main`.

## Lancer le projet
```bash
npm run install:all
cp backend/.env.example backend/.env      # MONGODB_URI optionnel (repli mémoire sans MongoDB)
npm run dev:api                           # API : http://localhost:4000  (docs : /api-docs)
npm run dev:web                           # Web : http://localhost:5173 (proxy /api vers :4000)
```
Version de production (Service Worker actif, à utiliser pour tester le mode hors ligne) :
```bash
npm run start:web                         # build + http://localhost:4173
```
> Le Service Worker n'est actif que sur la version buildée (`start:web`), pas en `dev:web`.
> Pour viser l'API en ligne depuis le site local : `VITE_API_URL=https://mission-sous-la-manche-api.onrender.com/api` dans `frontend/.env`.

## Les 5 événements de la traversée (page « Traversée »)
| # | Événement | Effet |
|---|-----------|-------|
| 1 | Perturbation | Légère secousse de l'écran + notification (secousse désactivable, et coupée si `prefers-reduced-motion`) |
| 2 | Entrée dans le tunnel | Passage automatique en mode sombre (désactivable) |
| 3 | Contrôle britannique | Interface en anglais sans rechargement (désactivable) |
| 4 | Retour en France | Retour automatique en français |
| 5 | Pause en famille | Notification qui invite à jouer, faire un quiz ou lire (page Explorer) |

Chaque événement est aussi déclenchable manuellement. **Démonstration rapide** (80 s, fonctionne hors ligne) : bouton « Voir la démo en 80 s » sur l'accueil. Elle enchaîne les 5 événements sur la page Traversée et démarre toujours en français.

![Traversée pendant le tunnel, en mode sombre automatique](docs/captures/traversee-tunnel.jpg)

## Ergonomie
- **Un geste pour commencer** : depuis l'accueil, un bouton lance la traversée, un autre la démo de 80 s ; la page Explorer donne accès en un clic au musée, aux 4 mini-jeux, aux quiz et aux 5 livres.
- **État toujours visible** : badge de connexion (« En ligne », « Hors ligne · Prêt hors ligne »), étape et zone actuelles de la traversée, temps restant, notification à chaque événement.
- **Pensé pour les familles** : parties courtes, 3 niveaux de difficulté, quiz et livres en français et en anglais (on change de langue sans perdre la page lue).
- **Mobile et tablette** : barre de navigation en bas de l'écran sur téléphone, boutons d'au moins 44 px sur écran tactile, aucune page ne défile horizontalement (testé à 390, 820 et 1180 px, portrait et paysage).
- **On ne se perd pas** : bouton retour sur chaque page d'activité, retour au site depuis le musée, reprise de la lecture au dernier chapitre.
- **Aucune perte de données** : scores et progression enregistrés sur l'appareil, envoyés au serveur au retour du réseau.
- **Mode clair par défaut**, mode sombre au choix ou automatique dans le tunnel.

| Explorer | Lecteur de livres | Téléphone |
|---|---|---|
| ![Explorer](docs/captures/explorer.jpg) | ![Lecteur](docs/captures/livre.jpg) | ![Accueil sur téléphone](docs/captures/mobile-accueil.jpg) |

## Accessibilité
Chaque point ci-dessous est vérifié dans le code :
- **Contrastes** : texte principal, texte secondaire, boutons, messages d'erreur et de succès au-dessus de 4,5:1 dans les deux modes (texte/fond : 18,1:1 en clair, 21:1 en sombre ; texte secondaire : 6,4:1 en clair, 7,5:1 en sombre ; bouton principal : 6,2:1 en clair).
- **Langue** : l'attribut `lang` de la page suit le choix FR/EN (`SettingsContext.jsx`), les lecteurs d'écran prononcent donc correctement.
- **Clavier** : lien « Aller au contenu » en début de page, focus visible (`:focus-visible`), choix de l'époque du musée aux flèches du clavier.
- **Lecteurs d'écran** : les notifications et le badge de connexion sont annoncés (`aria-live`), boutons à icône avec un nom accessible (`aria-label`), icônes décoratives masquées (`aria-hidden`).
- **Mouvement** : `prefers-reduced-motion` respecté (secousse coupée, animations réduites), plus un bouton « Mouvement réduit » dans le train du musée.
- **Événements automatiques désactivables** dans les réglages : mode sombre du tunnel, passage en anglais, secousse.
- **Images** : les illustrations des livres ont un texte alternatif ; les images purement décoratives (couvertures à côté de leur titre) ont un `alt` vide.
- **Taille du texte** réglable dans le lecteur de livres.

## Gestion du mode dégradé
**Principe : le réseau est un bonus, jamais une condition.** Dans le tunnel, il n'y a pas de réseau pendant de longues minutes : tout ce qui sert au voyageur est donc embarqué dans l'appareil, et le serveur ne sert qu'à partager les scores.

| Situation | Ce que voit le voyageur | Comment c'est fait |
|---|---|---|
| Aucun réseau dès l'ouverture | Le site s'ouvre normalement, badge « Hors ligne · Prêt hors ligne » | Service Worker : les 88 fichiers du site (pages, scripts, traductions, quiz, livres, musée embarqué) sont mis en cache à la première visite |
| Le réseau tombe en cours de partie | Rien ne s'interrompt ; le badge passe à « Hors ligne » | Les scores sont toujours enregistrés d'abord sur l'appareil (IndexedDB), jamais envoyés directement |
| Réseau lent ou serveur endormi | Badge « Connexion instable », le site reste utilisable | Le serveur est testé toutes les 15 s avec un délai d'attente de 3 s : réponse en plus de 1,5 s = instable, 2 échecs = hors ligne. `navigator.onLine` seul ne suffit pas (le téléphone peut être « connecté » sans accès réel) |
| Le réseau revient | Les scores partent tout seuls, sans action | Synchronisation automatique au retour de la connexion, **idempotente** : chaque score a un `clientId`, un envoi rejoué ne crée pas de doublon |
| Pas de réseau au moment d'entrer au musée | Le musée embarqué dans le site s'ouvre à la place du musée en ligne | L'état du réseau de l'appareil est testé au clic sur « Continuer vers le musée » |
| Appareil sans 3D (WebGL) | La scène 3D laisse place à un fond simple, le reste de la page fonctionne ; dans le train du musée, un message l'explique | Détection de WebGL avant de charger la scène, et repli si son chargement échoue |
| Stockage du navigateur bloqué (navigation privée stricte) | Le site fonctionne, seuls les scores ne sont pas gardés | Chaque lecture et écriture est protégée (`try/catch`) |
| Nouvelle version du site publiée | Le site se met à jour au chargement suivant | `sw.js` n'est jamais mis en cache par l'hébergeur ; la page se recharge une fois quand le nouveau Service Worker prend la main |

Où sont gardées les données : **IndexedDB** pour les scores, la progression et la lecture ; **LocalStorage** pour le thème, la langue, les préférences et le temps de la traversée (partagé avec le train du musée).

## API REST (`/api`, documentée sur `/api-docs`)
`GET /journey/config|events|status` · `GET /activities`, `/activities/:id`, `/activities/quiz/questions`, `/activities/treasure-hunt` · `POST /scores`, `GET /scores/leaderboard` · `POST /sync`, `GET /sync/status`.
Sans MongoDB, les scores sont gardés en mémoire (`storage: "memory"` dans `/journey/status`).

## Ajouter du contenu
- **Questions de quiz** : `frontend/src/data/quiz.json` (20 par catégorie : France, Royaume-Uni, histoire commune ; FR + EN).
- **Livres** : `frontend/src/data/books.js` (fiche) et `frontend/public/books/<id>.<fr|en>.json` (texte découpé en chapitres).

## Tests effectués
- API en ligne : santé, enregistrement d'un score, classement, CORS, documentation.
- Site en ligne, connexion coupée : accueil, Explorer, Memory, quiz, livre et musée s'ouvrent ; 88 fichiers en cache.
- Démo de 80 s hors ligne : 5 événements, mode sombre, FR vers EN vers FR, 0 erreur JavaScript.
- Téléphone et tablette (écran tactile simulé, portrait et paysage) : taille des boutons, défilement horizontal, train du musée jusqu'à l'arrivée et retour au site.
- Synchronisation hors ligne vers en ligne sans doublon.

## Limites connues
- Le musée publié sur Netlify a besoin du réseau ; sans réseau, c'est la version embarquée qui s'ouvre.
- L'API gratuite s'endort après 15 min ; les scores attendent sur l'appareil pendant son réveil.
- Les mini-jeux sont des implémentations simples écrites pour le projet, pas des forks de dépôts open source.
- Livres et illustrations : domaine public (Project Gutenberg, Wikimedia Commons), sources détaillées dans `frontend/src/data/books.js`.
