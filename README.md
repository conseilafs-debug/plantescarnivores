# Plantes Carnivores — site statique (Cloudflare Pages)

Guide français sur les plantes carnivores : 95 pages de contenu, 21 illustrations originales (SVG, aucune photo), 5 outils interactifs, liens affiliés Amazon.fr (tracking ID `amalys-21`). Aucun framework : un générateur Node sans dépendance (`scripts/build.mjs`) produit le dossier `dist/`.

## 1. Tester en local

```bash
node scripts/build.mjs          # génère dist/
node scripts/build.mjs --strict # idem, échoue s'il y a une erreur (liens cassés, ALT manquant, etc.)
node scripts/serve.mjs          # http://localhost:8788
```
Node 18 ou plus. Aucune installation (`npm install` inutile).

## 2. Mettre en ligne (GitHub + Cloudflare Pages)

1. Créez un dépôt GitHub vide, puis :
   ```bash
   git remote add origin https://github.com/VOTRE-COMPTE/VOTRE-DEPOT.git
   git push -u origin main
   ```
2. Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** → choisissez le dépôt.
3. Réglages de build :
   - **Production branch** : `main`
   - **Build command** : `node scripts/build.mjs`
   - **Build output directory** : `dist`
   - Variable d'environnement (facultative) : `NODE_VERSION` = `20` (un fichier `.node-version` est déjà fourni).
4. Après le premier déploiement, le site est disponible sur `https://<projet>.pages.dev`. L'URL de base (canoniques, sitemap, RSS, Open Graph) vient de la variable `SITE_URL`, sinon de `fallbackUrl` dans `site.config.json` (actuellement `https://plantescarnivores.pages.dev`).
5. **Nom de domaine** : aucun n'est configuré. Quand vous en aurez un : Pages → *Custom domains*, puis ajoutez la variable `SITE_URL` = `https://votre-domaine.fr` (sans slash final) et redéployez. Mettez aussi à jour le placeholder dans les mentions légales (voir §8).

## 3. Structure

```
content/<cluster>/<slug>.md    pages de contenu (frontmatter + markdown)
data/                          données centralisées (JSON)
  species.json                 fiches des genres (page Espèces, filtres)
  products.json                types de produits Amazon (jamais de prix)
  faq.json                     FAQ générale
  chooser.json, diagnostic.json  outils « Quelle plante ? » et « Ma plante a un problème »
  sources.json                 sources citables dans le frontmatter
  clusters.json                clusters et pages piliers
  illustrations.json           ALT et légendes (généré)
public/                        fichiers copiés tels quels (CSS, JS, SVG, favicons)
scripts/                       build.mjs, illustrations.mjs, serve.mjs
site.config.json               nom, navigation, pied de page, tracking ID, e-mail
```

## 4. Ajouter un article

Créez `content/<cluster>/mon-article.md` :

```markdown
---
title: Titre de la page
h1: Titre H1
seo: Titre SEO | Plantes Carnivores
url: /mon-article/
cluster: eau            # voir data/clusters.json
genus: dionee           # facultatif (dionee, sarracenia, drosera, nepenthes…)
desc: Meta description (120–160 caractères).
intro: Une ou deux phrases d'introduction.
short: Le bloc « En bref ».
illus: eau-plantes-carnivores   # id d'une illustration de data/illustrations.json
related: /eau-plantes-carnivores/, /arrosage-plantes-carnivores/   # 3 à 5 liens
products: conductimetres-tds     # facultatif : groupes de data/products.json
sources: icps-dionaea, rhs-guide # facultatif : clés de data/sources.json
published: 2026-11-27
updated: 2026-11-27
---
## Section
Texte… [lien Amazon](amazon:testeur tds eau)

:::tip Titre
Encadré (note, warn, tip).
:::

## Questions fréquentes
### Une question ?
La réponse (génère le balisage FAQPage).

## Conclusion
Texte.
```
Puis `node scripts/build.mjs --strict`. Les sections « Questions fréquentes » et « Conclusion » sont rendues à part, avec JSON-LD FAQPage. Le sommaire, le fil d'Ariane, les dates, « À lire ensuite », le sitemap, le RSS et la recherche sont automatiques.

## 5. Liens Amazon et tracking ID

- Le tracking ID est dans `site.config.json` → `amazon.tag` (actuellement `amalys-21`). Changez-le à cet unique endroit puis reconstruisez.
- Dans le markdown, `[texte](amazon:termes de recherche)` produit `https://www.amazon.fr/s?k=…&tag=amalys-21` avec `rel="sponsored nofollow noopener"`.
- `data/products.json` décrit des **types de produits** (nom, usage, avantages, limites, requête de recherche). Pour pointer vers un produit réel que vous avez vérifié, ajoutez un champ `"asin": "B0XXXXXXXX"` : le lien devient `/dp/<asin>?tag=…`. **N'inventez jamais d'ASIN, de prix ou d'avis.**
- Aucun prix ni note n'est affiché : ces données sont volatiles et interdites hors API Amazon.
- Page `/affiliation/` : mention obligatoire « En tant que Partenaire Amazon, nous réalisons un bénéfice sur les achats remplissant les conditions requises. »

## 6. Illustrations

Toutes les illustrations sont des SVG originaux générés par `scripts/illustrations.mjs` (aucune photographie). `node scripts/illustrations.mjs` régénère les SVG, `data/illustrations.json` (ALT + légendes), les favicons et les images Open Graph PNG (nécessite `rsvg-convert` et ImageMagick ; sinon les SVG sont tout de même produits). Pour ajouter une illustration : ajoutez un `add('mon-id', largeur, hauteur, 'ALT descriptif', 'légende', corps SVG)` dans le script.

## 7. SEO

- Un H1 par page, titres uniques, descriptions contrôlées, canonical, Open Graph, `robots.txt`, `sitemap.xml`, `rss.xml`.
- Données structurées : WebSite, Organization, Article, BreadcrumbList, FAQPage (jamais d'`aggregateRating` inventé).
- Architecture en silo : 10 piliers (`/plantes-carnivores/`, `/eau-plantes-carnivores/`…) → pages satellites, liens internes « À lire ensuite ».
- Après mise en ligne : déclarer `https://<votre-site>/sitemap.xml` dans Google Search Console.

## 8. Mentions légales et domaine

La page `/mentions-legales/` contient le texte fourni, dont le placeholder `Le site .................. est édité par…`. Remplacez les points par le nom du site/domaine dans `content/site/mentions-legales.md` quand il sera choisi.

## 9. Préparer AdSense (plus tard)

Rien n'est chargé aujourd'hui : pas de cookie, pas de mesure d'audience. Le jour où vous activez AdSense ou un outil de mesure : (1) mettez à jour `/confidentialite/` et `/cookies/` (`content/site/`), (2) ajoutez un bandeau de consentement conforme, (3) insérez le script dans `shell()` de `scripts/build.mjs` et prévoyez des emplacements dans le gabarit d'article (après l'introduction, entre deux sections), en gardant le contenu lisible sans publicité. Le site doit aussi respecter les règles du programme (contenu original, pages légales, navigation claire) : c'est déjà le cas.

## 10. Contrôles intégrés (`--strict`)

Liens internes cassés, pages requises absentes, images sans ALT ou en JPG/PNG/WebP/GIF, un seul H1 par page, lien Amazon sans tag, titres dupliqués, longueur des descriptions.
