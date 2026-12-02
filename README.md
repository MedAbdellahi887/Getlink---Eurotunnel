# Mission sous la Manche

Compagnon numérique pour une traversée Eurotunnel de 35 minutes (défi secondaire Getlink – Nuit de l'Info 2026).
Application **offline-first**, bilingue FR/EN : simulateur de traversée avec 5 événements, mini-jeux, quiz d'histoire, documentaires illustrés.

## Stack
- **Frontend** : React 18, Vite, React Router, react-i18next, Framer Motion, `idb` (IndexedDB), Service Worker généré au build.
- **Backend** : Node.js, Express, Mongoose/MongoDB, Zod (validation), helmet, CORS, rate limiting, Swagger UI.

## Lancer le projet
```bash
npm run install:all
cp backend/.env.example backend/.env      # MONGODB_URI optionnel (repli mémoire sans MongoDB)
npm run dev:api                           # API : http://localhost:4000  — docs : /api-docs
npm run dev:web                           # Web : http://localhost:5173 (proxy /api → :4000)
```
Version de production (Service Worker actif, à utiliser pour tester le mode hors ligne) :
```bash
npm run start:web                         # build + http://localhost:4173
```
> Le Service Worker n'est actif que sur la version buildée (`start:web`), pas en `dev:web`.

## Les 5 événements de la traversée (page « Traversée »)
| # | Événement | Effet |
|---|-----------|-------|
| 1 | Perturbation | Vibration CSS légère (désactivée si `prefers-reduced-motion`) + notification |
| 2 | Entrée dans le tunnel | Passage automatique en mode sombre (désactivable) |
| 3 | Contrôle britannique | Interface en anglais sans rechargement (désactivable) |
| 4 | Retour en France | Retour automatique en français |
| 5 | Pause en famille | Quiz, mini-jeu, activité familiale, défi bilingue |

Chaque événement est aussi déclenchable manuellement. **Démonstration rapide** (80 s, fonctionne hors ligne) : bouton « Démonstration rapide » sur l'accueil ou la page Traversée. Elle enchaîne les 5 événements, un quiz, puis un documentaire, et démarre toujours en français.

## Hors ligne
- Service Worker : pages, JS/CSS, illustrations, traductions, quiz et documentaires précachés.
- IndexedDB : scores, progression, lecture ; LocalStorage : thème, langue, préférences.
- Détection réelle de l'API (ping avec délai d'attente), pas seulement `navigator.onLine`.
- Synchronisation des scores au retour du réseau, idempotente via `clientId` (pas de doublons).
- Le backend n'est jamais nécessaire pour utiliser le site.

## API REST (`/api`, documentée sur `/api-docs`)
`GET /journey/config|events|status` · `GET /activities`, `/activities/:id`, `/activities/quiz/questions`, `/activities/treasure-hunt` · `POST /scores`, `GET /scores/leaderboard` · `POST /sync`, `GET /sync/status`.
Sans MongoDB, les scores sont gardés en mémoire (`storage: "memory"` dans `/journey/status`).

## Ajouter du contenu
- **Questions de quiz** : `frontend/src/data/quiz.json` (20 par catégorie : France, Royaume-Uni, histoire commune ; FR + EN).
- **Documentaires** : `frontend/src/data/docs.js`.
- **Contenu du projet principal** : le document `main-project` est volontairement **non publié** (`draft: true`) tant que le texte n'a pas été fourni. Renseigner ses sections puis passer `draft: false`.

## Tests effectués
API (toutes les routes, validation, doublons), build de production, traversée en mode démo **hors ligne réel** (thème sombre, FR→EN→FR, pause famille, quiz, documentaire, 0 erreur JS), synchronisation hors ligne → en ligne.

## Limites connues
- Les images sont des illustrations SVG embarquées (aucune photo externe, aucune licence à gérer). Remplaçables par des photos libres de droits avec crédits.
- Les mini-jeux sont des implémentations simples écrites pour le projet, pas des forks de dépôts open source.
