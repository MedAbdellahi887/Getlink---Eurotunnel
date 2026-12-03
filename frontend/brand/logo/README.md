# Logo Mission sous la Manche — « Sous la ligne »

**Idée :** la mer en haut (bord ondulé), le tunnel creusé dans la masse, le phare de la navette au fond.
Fait avec la skill logo-design (3 concepts dans `concepts/`, celui-ci retenu).

## Fichiers (`final/`)
| Fichier | Usage |
|---|---|
| `msm-symbol.svg` | Master (couleur accent) |
| `msm-symbol-small.svg` | Version 16–32 px : tunnel plus large, phare plus gros, 3 vagues |
| `msm-symbol-black.svg` / `-white.svg` | Une couleur, fond clair / fond sombre |
| `msm-symbol-mono-93f1f7.svg` / `-0e6e78.svg` | Accent thème sombre / thème clair |
| `msm-symbol-app-icon.svg`, `icon-*.png`, `maskable-512.png`, `apple-touch-icon.png`, `favicon.*` | Icônes web / PWA (copiées dans `public/`) |

## Couleurs
- Accent sombre `#93F1F7` sur noir `#000000`
- Accent clair `#0E6E78` sur crème `#F4F5F1`
Toujours **une seule couleur** : le tunnel est un vrai trou, il prend la couleur du fond.

## Règles
- Espace libre autour : la hauteur du tunnel, de chaque côté.
- Taille minimale : 16 px (version small en dessous de 32 px).
- Ne pas : ajouter un contour, un dégradé, une ombre ; remplir le tunnel ; déformer ; recolorer le phare seul.
- Dans le site : composant `src/components/Logo.jsx` (currentColor).

Recherche d'antériorité de marque non faite : à vérifier avant tout dépôt.
