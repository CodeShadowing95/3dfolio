# Portfolio · Patrick NAMEGNI

**Développeur Full-Stack** · Next.js, React, Node.js, three.js

🔗 **[patrktech.com](https://patrktech.com)** · version anglaise : [patrktech.com/en](https://patrktech.com/en/)

Le code source de mon portfolio. On y trouve mes projets (missions clients, projets personnels, tests techniques), mon parcours, ma stack et un formulaire de contact. Le site est entièrement statique, bilingue (FR/EN) et pensé pour se charger vite, même avec ses scènes 3D.

---

## Points clés

- **Rendu 100 % statique** : Next.js (App Router) en `output: "export"`, chaque page est pré-générée en HTML. Il n'y a ni serveur ni base de données à maintenir.
- **3D sans sacrifier la performance** : les scènes React Three Fiber (noyau du hero, globe du parcours, ciel étoilé) sont chargées à la demande, hors du bundle principal, et seulement lorsqu'elles deviennent visibles.
- **Bilingue** : le français sur `/` et l'anglais sur `/en/`, avec des balises `hreflang` sur chaque page. La langue du navigateur est détectée au premier passage, et le choix explicite du visiteur est toujours prioritaire.
- **Pages projet générées** : `/project/[id]/` est construit à partir d'une seule source de données (`src/constants`). Chaque page présente une vidéo de démonstration, une galerie, le contexte, les objectifs, les résultats et la stack.
- **Étude de cas** : récit détaillé d'une optimisation de pipeline CI (`/etude-de-cas/build-ci/`).
- **Accessibilité** : navigation au clavier, `aria-label`, respect de `prefers-reduced-motion`.
- **Mesure d'audience respectueuse** : Umami, sans cookie, avec des événements nommés (téléchargement du CV, clics projet, contact).
- **SEO** : `sitemap.xml` et `robots.txt` générés, métadonnées et image de partage Open Graph.

## Stack

| Domaine | Outils |
|---|---|
| Framework | Next.js 16 (App Router, export statique), React 19 |
| 3D & animation | three.js, React Three Fiber, drei, Framer Motion |
| Style | Tailwind CSS 4 |
| Formulaire | EmailJS |
| Qualité | ESLint 9 (`eslint-config-next`) |
| CI/CD | GitHub Actions → déploiement FTP sur Hostinger |

## Démarrage

Prérequis : Node.js 22 ou plus récent.

```bash
npm ci
cp .env.example .env.local   # renseigner les clés EmailJS
npm run dev                  # http://localhost:3000
```

| Script | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production → dossier `out/` |
| `npm start` | Sert `out/` en local pour vérifier le build |
| `npm run lint` | Analyse ESLint de `src/` |

### Variables d'environnement

| Variable | Usage |
|---|---|
| `NEXT_PUBLIC_EMAILJS_SERVICE_ID` | Service EmailJS du formulaire de contact |
| `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID` | Modèle d'e-mail |
| `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY` | Clé publique EmailJS |

## Structure

```
src/
├── app/            Routes Next.js : (fr) et (en), sitemap, robots, 404
├── views/          Pages complètes (accueil, page projet, étude de cas, Labo IA)
├── components/     Sections de l'accueil et composants partagés
│   ├── canvas/     Scènes 3D chargées à la demande
│   └── workdetail/ Briques de la page projet (galerie, icônes, réseaux)
├── constants/      Contenu du site : projets, expériences, stack
├── i18n/           Dictionnaires FR/EN, chemins localisés, traduction des projets
├── hooks/          Hooks utilitaires (media queries, viewport, montage)
└── utils/          Animations, suivi d'audience, personnalisation de visite
public/
├── assets/         Images, logos et vidéos des projets
└── cv/             CV téléchargeables (FR/EN)
```

Pour ajouter un projet, il suffit d'ajouter une entrée dans `src/constants/index.js` (et sa traduction dans `src/constants/projects.en.js`). La carte, le filtre et la page `/project/<id>/` sont générés automatiquement.

## Déploiement

1. **CI** (`.github/workflows/ci.yml`) : lint et build à chaque push et pull request sur `main`.
2. **Déploiement** (`.github/workflows/deploy.yml`) : lancé quand la CI réussit sur `main`, il construit `out/` puis l'envoie par FTP sur Hostinger (avec une nouvelle tentative automatique en cas de coupure).
3. `public/.htaccess` règle le cache : HTML toujours revalidé, fichiers `_next/static` en cache pendant un an.

Secrets GitHub requis : `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY` (ces noms historiques sont convertis en `NEXT_PUBLIC_*` au build), `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD`.

## Contact

Disponible pour un CDI. Le plus simple est le [formulaire de contact du site](https://patrktech.com/#contact).

---

© Patrick NAMEGNI. Le code est consultable librement. Les textes, visuels et vidéos des projets restent la propriété de leurs auteurs et clients.
