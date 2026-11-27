#!/usr/bin/env node
/**
 * Générateur de site statique — Plantes Carnivores
 * Aucune dépendance : Node >= 18.
 *   node scripts/build.mjs            → construit dist/
 *   node scripts/build.mjs --strict   → idem, échoue s'il reste un lien cassé ou un défaut SEO bloquant
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const STRICT = process.argv.includes('--strict');
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));

const cfg = J('site.config.json');
const clusters = J('data/clusters.json');
const speciesList = J('data/species.json');
const productsData = J('data/products.json');
const illus = J('data/illustrations.json');
const faqData = J('data/faq.json');
const chooser = J('data/chooser.json');
const diagnostic = J('data/diagnostic.json');
const sourcesData = J('data/sources.json');

// SITE_URL prioritaire ; sinon l'adresse stable du projet (CF_PAGES_URL est propre à chaque déploiement : on ne l'utilise pas)
const SITE = (process.env.SITE_URL || cfg.fallbackUrl).replace(/\/+$/, '');
const abs = (u) => SITE + u;
const warnings = [];
const errors = [];
const warn = (m) => warnings.push(m);
const fail = (m) => errors.push(m);

/* ───────────── Utilitaires ───────────── */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const fmtDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const normUrl = (u) => (u.startsWith('/') && !u.includes('#') && !u.includes('?') && !/\.[a-z0-9]{2,5}$/i.test(u) && !u.endsWith('/') ? u + '/' : u);
const stripMd = (s) => s.replace(/:::[a-z]*[^\n]*/g, ' ').replace(/\{\{[^}]*\}\}/g, ' ').replace(/[#>*`|_]/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
const trunc = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');

/* ───────────── Assets (hash) ───────────── */
const assetMap = {};
function buildAssets() {
  const dir = path.join(ROOT, 'public/assets');
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(dir)) {
    const buf = fs.readFileSync(path.join(dir, f));
    const h = crypto.createHash('md5').update(buf).digest('hex').slice(0, 8);
    const ext = path.extname(f);
    const name = path.basename(f, ext) + '.' + h + ext;
    fs.writeFileSync(path.join(DIST, 'assets', name), buf);
    assetMap[f] = '/assets/' + name;
  }
}
const A = (f) => assetMap[f] || fail(`Asset introuvable : ${f}`) || '';

/* ───────────── Affiliation Amazon ───────────── */
const amazonUrl = (o) => {
  const base = `https://${cfg.amazon.host}`;
  if (o.asin) return `${base}/dp/${encodeURIComponent(o.asin)}?tag=${cfg.amazon.tag}`;
  return `${base}/s?k=${encodeURIComponent(o.query)}&tag=${cfg.amazon.tag}`;
};

/* ───────────── Markdown minimal ───────────── */
function link(text, u) {
  if (u.startsWith('amazon:')) {
    const q = decodeURIComponent(u.slice(7)).replace(/-/g, ' ');
    return `<a href="${esc(amazonUrl({ query: q }))}" rel="sponsored nofollow noopener" target="_blank">${text}</a>`;
  }
  if (/^https?:\/\//.test(u)) return `<a href="${u}" rel="noopener" target="_blank">${text}</a>`;
  if (u.startsWith('mailto:')) return `<a href="${u}">${text}</a>`;
  return `<a href="${normUrl(u)}">${text}</a>`;
}
function inline(s) {
  s = esc(s);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, '$1<em>$2</em>');
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => link(t, u.replace(/&amp;/g, '&')));
  return s;
}
function figure(id, captionOverride, { eager = false, cls = '' } = {}) {
  const il = illus[id];
  if (!il) { fail(`Illustration inconnue : ${id}`); return ''; }
  const cap = captionOverride || il.caption;
  return `<figure class="figure ${cls}"><img src="/illustrations/${id}.svg" alt="${esc(il.alt)}" width="${il.w}" height="${il.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`;
}
function renderMd(src, state = { ids: new Set(), toc: [] }) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let i = 0;
  const isBlockStart = (l) => /^(#{2,3} |\||[-*] |\d+\. |> |:::|\{\{)/.test(l);
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if ((m = line.match(/^:::(note|warn|tip)\s*(.*)$/))) {
      const buf = []; i++;
      while (i < lines.length && lines[i].trim() !== ':::') buf.push(lines[i++]);
      i++;
      const inner = renderMd(buf.join('\n'), { ids: state.ids, toc: [] }).html;
      out.push(`<aside class="callout callout-${m[1]}">${m[2] ? `<p class="callout-title">${inline(m[2])}</p>` : ''}${inner}</aside>`);
      continue;
    }
    if ((m = line.match(/^\{\{illus:([^}|]+)(?:\|([^}]*))?\}\}\s*$/))) { out.push(figure(m[1].trim(), m[2] && m[2].trim())); i++; continue; }
    if ((m = line.match(/^\{\{cta:([^|}]+)\|([^}]+)\}\}\s*$/))) { out.push(`<p class="cta-row"><a class="btn" href="${normUrl(m[1].trim())}">${esc(m[2].trim())}</a></p>`); i++; continue; }
    if (line.trim() === '{{contact-form}}') { out.push(contactFormHtml()); i++; continue; }
    if ((m = line.match(/^(##|###) (.+)$/))) {
      const level = m[1].length;
      let id = slugify(m[2]); let n = 2; const base = id;
      while (state.ids.has(id)) id = base + '-' + n++;
      state.ids.add(id);
      state.toc.push({ level, id, text: m[2].replace(/[*`]/g, '') });
      out.push(`<h${level} id="${id}">${inline(m[2])}</h${level}>`);
      i++; continue;
    }
    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(rows[0]);
      const body = rows.slice(/^\|[\s:|-]+\|?$/.test(rows[1] || '') ? 2 : 1).map(cells);
      out.push(`<div class="table-wrap" role="region" aria-label="Tableau" tabindex="0"><table><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c, k) => (k === 0 ? `<th scope="row">${inline(c)}</th>` : `<td>${inline(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    if (/^[-*] /.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*] /.test(lines[i])) items.push(lines[i++].replace(/^[-*] /, ''));
      out.push(`<ul>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`);
      continue;
    }
    if (/^\d+\. /.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\d+\. /, ''));
      out.push(`<ol>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</ol>`);
      continue;
    }
    if (line.startsWith('> ')) {
      const buf = [];
      while (i < lines.length && lines[i].startsWith('> ')) buf.push(lines[i++].slice(2));
      out.push(`<blockquote><p>${inline(buf.join(' '))}</p></blockquote>`);
      continue;
    }
    const buf = [line]; i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) buf.push(lines[i++]);
    out.push(`<p>${inline(buf.join(' '))}</p>`);
  }
  return { html: out.join('\n'), toc: state.toc };
}

/* ───────────── Contenu ───────────── */
function parseFrontmatter(raw, file) {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) { fail(`Frontmatter manquant : ${file}`); return null; }
  const fm = {};
  for (const l of m[1].split('\n')) {
    const k = l.match(/^([a-zA-Z_]+):\s*(.*)$/);
    if (k) fm[k[1]] = k[2].trim();
  }
  return { fm, body: m[2] };
}
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.md') ? [path.join(dir, e.name)] : []));
}
function splitSections(body) {
  // Extrait les sections « Questions fréquentes / FAQ » et « Conclusion » (H2) du corps.
  const parts = body.split(/\n(?=## )/);
  let main = [], faq = null, concl = null;
  for (const p of parts) {
    if (/^## (FAQ|Questions fréquentes)\s*\n/i.test(p + '\n')) faq = p.replace(/^## .*\n/, '');
    else if (/^## Conclusion\s*\n/i.test(p + '\n')) concl = p.replace(/^## .*\n/, '');
    else main.push(p);
  }
  return { main: main.join('\n'), faq, concl };
}
function parseFaq(text) {
  if (!text) return [];
  const items = []; let cur = null;
  for (const l of text.split('\n')) {
    const h = l.match(/^### (.+)$/);
    if (h) { cur = { q: h[1].trim(), a: [] }; items.push(cur); }
    else if (cur) cur.a.push(l);
  }
  return items.map((it) => ({ q: it.q, aMd: it.a.join('\n').trim() }));
}

const pages = new Map(); // url → page
function addPage(p) {
  if (pages.has(p.url)) { fail(`URL en double : ${p.url}`); return; }
  pages.set(p.url, p);
}

function loadContent() {
  const files = walk(path.join(ROOT, 'content'));
  for (const f of files) {
    const parsed = parseFrontmatter(fs.readFileSync(f, 'utf8'), f);
    if (!parsed) continue;
    const { fm, body } = parsed;
    const rel = path.relative(ROOT, f);
    for (const k of ['title', 'url', 'desc', 'cluster']) if (!fm[k]) fail(`Champ « ${k} » manquant : ${rel}`);
    if (!fm.url) continue;
    if (!clusters[fm.cluster]) fail(`Cluster inconnu « ${fm.cluster} » : ${rel}`);
    const sec = splitSections(body);
    addPage({
      kind: 'content', file: rel,
      url: normUrl(fm.url), title: fm.title, h1: fm.h1 || fm.title, seo: fm.seo || '', desc: fm.desc, cluster: fm.cluster,
      genus: fm.genus || '', intro: fm.intro || '', short: fm.short || '', illus: fm.illus || '',
      related: (fm.related || '').split(',').map((s) => s.trim()).filter(Boolean).map(normUrl),
      hubs: (fm.hubs || '').split(',').map((s) => s.trim()).filter(Boolean),
      products: (fm.products || '').split(',').map((s) => s.trim()).filter(Boolean),
      sources: (fm.sources || '').split(',').map((s) => s.trim()).filter(Boolean),
      pillar: fm.pillar === 'true', type: fm.type || 'article', noindex: fm.noindex === 'true', crumb: fm.crumb || '',
      order: Number(fm.order || 50), published: fm.published || cfg.published, updated: fm.updated || fm.published || cfg.published,
      bodyMd: sec.main, faq: parseFaq(sec.faq), conclMd: sec.concl,
    });
  }
}

/* ───────────── Composants HTML ───────────── */
function contactFormHtml() {
  return `<form class="contact-form" id="contact-form" data-mailto="${esc(cfg.contactEmail)}" novalidate>
<p class="muted">Ce formulaire ouvre votre application de messagerie avec le message prérempli : rien n'est enregistré sur ce site. Vous pouvez aussi écrire directement à <a href="mailto:${esc(cfg.contactEmail)}">${esc(cfg.contactEmail)}</a>.</p>
<div class="field"><label for="c-nom">Nom</label><input id="c-nom" name="nom" type="text" autocomplete="name" required></div>
<div class="field"><label for="c-email">Adresse e-mail</label><input id="c-email" name="email" type="email" autocomplete="email" required></div>
<div class="field"><label for="c-msg">Message</label><textarea id="c-msg" name="message" rows="6" required></textarea></div>
<p class="form-status" role="status" aria-live="polite"></p>
<button class="btn" type="submit">Envoyer</button></form>`;
}
const logoSvg = `<svg class="brand-mark" viewBox="0 0 40 40" width="34" height="34" aria-hidden="true" focusable="false"><rect width="40" height="40" rx="9" fill="#1f4d3a"/><path d="M20 33V17" stroke="#f6f1e4" stroke-width="2.4" stroke-linecap="round"/><path d="M20 19c-7-1-10-6-9-12 6 0 10 4 9 12z" fill="#7bb38a"/><path d="M20 19c7-1 10-6 9-12-6 0-10 4-9 12z" fill="#a8322d"/><path d="M13 7l2 3M17 7l.5 3.5M27 7l-2 3M23 7l-.5 3.5" stroke="#f6f1e4" stroke-width="1.2" stroke-linecap="round"/></svg>`;

function header(url) {
  const nav = cfg.nav.map((n) => {
    const current = n.url === url || (n.url !== '/' && url.startsWith(n.url));
    return `<li><a href="${n.url}"${current ? ' aria-current="page"' : ''}>${esc(n.label)}</a></li>`;
  }).join('');
  return `<a class="skip" href="#contenu">Aller au contenu</a>
<header class="site-header"><div class="wrap head-row">
<a class="brand" href="/" aria-label="${esc(cfg.name)} — accueil">${logoSvg}<span class="brand-name">${esc(cfg.name)}</span></a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-menu"><span class="menu-ico" aria-hidden="true"></span>Menu</button>
<div id="site-menu" class="site-menu">
<form class="search" role="search" action="/recherche/" method="get"><label class="sr-only" for="q">Rechercher sur le site</label><input id="q" name="q" type="search" placeholder="Rechercher : Dionée, eau, substrat…" autocomplete="off"><button type="submit" aria-label="Lancer la recherche"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></form>
<nav class="main-nav" aria-label="Navigation principale"><ul>${nav}</ul></nav>
</div></div></header>
<noscript><style>.site-menu{display:contents!important}.menu-btn{display:none!important}</style></noscript>`;
}
function footer() {
  const cols = Object.entries(cfg.footer).map(([t, items]) => `<div><h2 class="foot-title">${esc(t)}</h2><ul>${items.map((i) => `<li><a href="${i.url}">${esc(i.label)}</a></li>`).join('')}</ul></div>`).join('');
  return `<footer class="site-footer"><div class="wrap"><div class="foot-grid"><div class="foot-about"><a class="brand" href="/">${logoSvg}<span class="brand-name">${esc(cfg.name)}</span></a><p>${esc(cfg.tagline)}</p><p class="foot-aff">Ce site contient des liens affiliés Amazon.fr. <a href="/affiliation/">En savoir plus</a>.</p></div>${cols}</div>
<p class="foot-legal">© ${new Date().getFullYear()} ${esc(cfg.name)} — Illustrations originales, aucune photographie. Les conseils de culture sont donnés à titre informatif et varient selon les espèces et les conditions.</p></div></footer>`;
}

function clusterHome(c) { return clusters[c]?.pillar || '/'; }
function crumbsFor(p) {
  const out = [{ name: 'Accueil', url: '/' }];
  if (p.url === '/') return out;
  if (p.crumbs) { out.push(...p.crumbs); out.push({ name: p.crumb || p.title }); return out; }
  const GENUS_URL = { dionee: '/dionee/', sarracenia: '/sarracenia/', drosera: '/drosera/', nepenthes: '/nepenthes/', pinguicula: '/pinguicula/', cephalotus: '/cephalotus/', heliamphora: '/heliamphora/', utricularia: '/utricularia/' };
  const genusPage = p.genus ? pages.get(GENUS_URL[p.genus]) : null;
  if (p.genus && genusPage && genusPage.url !== p.url) {
    out.push({ name: 'Espèces', url: '/especes/' }, { name: genusPage.crumb || genusPage.title.replace(/ : guide complet.*$/i, ''), url: genusPage.url }, { name: p.crumb || p.title });
    return out;
  }
  if (p.genus && genusPage && genusPage.url === p.url) { out.push({ name: 'Espèces', url: '/especes/' }, { name: p.crumb || p.title }); return out; }
  const home = clusterHome(p.cluster);
  if (home !== p.url && clusters[p.cluster] && p.cluster !== 'guide') {
    const hp = pages.get(home);
    out.push({ name: clusters[p.cluster].label, url: home });
  }
  out.push({ name: p.crumb || p.title });
  return out;
}
function breadcrumbHtml(crumbs) {
  return `<nav class="breadcrumb" aria-label="Fil d'Ariane"><ol>${crumbs.map((c, i) => (i === crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`)).join('')}</ol></nav>`;
}
function breadcrumbLd(crumbs, url) {
  return { '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(i === crumbs.length - 1 ? url : c.url) })) };
}

function card(p, { showCluster = true } = {}) {
  const il = p.illus && illus[p.illus];
  return `<article class="card"><a class="card-link" href="${p.url}">${il ? `<img src="/illustrations/${p.illus}.svg" alt="" width="${il.w}" height="${il.h}" loading="lazy" decoding="async">` : ''}<span class="card-body">${showCluster && clusters[p.cluster] ? `<span class="tag">${esc(clusters[p.cluster].label)}</span>` : ''}<h3>${esc(p.title)}</h3><p>${esc(trunc(p.desc, 130))}</p></span></a></article>`;
}
const cardGrid = (arr, opts) => `<div class="cards">${arr.map((p) => card(p, opts)).join('')}</div>`;

function productsBlock(keys) {
  const groups = keys.map((k) => { if (!productsData[k]) { fail(`Groupe produits inconnu : ${k}`); return null; } return productsData[k]; }).filter(Boolean);
  if (!groups.length) return '';
  return `<section class="products" id="produits"><h2>Produits éventuellement utiles</h2>
<p class="affil-note">Les liens ci-dessous sont des liens affiliés Amazon.fr : leur utilisation ne coûte rien de plus et soutient le site (<a href="/affiliation/">détails</a>). Aucun prix ni avis n'est affiché ici : consultez les offres du moment directement sur Amazon.</p>
${groups.map((g) => `<h3 class="group-title">${esc(g.title)}</h3>
<p><strong>Critères à vérifier avant de choisir :</strong></p><ul>${g.criteria.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
<p><strong>Quelques produits correspondant à ces critères :</strong></p>
<div class="cards products-grid">${g.items.map((it) => `<article class="product-card"><p class="tag">${esc(it.category)}</p><h4>${esc(it.name)}</h4><p><strong>Pour quelle utilisation :</strong> ${esc(it.usage)}</p><ul class="specs">${it.features.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><div class="proscons"><div><p class="pc-title">Avantages</p><ul>${it.pros.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><p class="pc-title">Limites</p><ul>${it.cons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div><a class="btn btn-amazon" href="${esc(amazonUrl(it))}" rel="sponsored nofollow noopener" target="_blank">Voir sur Amazon<span class="sr-only"> (lien affilié, s'ouvre dans un nouvel onglet)</span></a></article>`).join('')}</div>`).join('')}
</section>`;
}
function sourcesBlock(keys) {
  if (!keys.length) return '';
  const items = keys.map((k) => { const s = sourcesData[k]; if (!s) { fail(`Source inconnue : ${k}`); return ''; } return `<li><a href="${s.url}" rel="noopener" target="_blank">${esc(s.title)}</a> — ${esc(s.org)}</li>`; }).join('');
  return `<section class="sources-block" id="sources-et-references"><h2>Sources et références</h2><ul>${items}</ul><p class="muted">Contenu reformulé et recoupé. Voir aussi notre <a href="/methode-editoriale/">méthode éditoriale</a> et la page <a href="/sources/">Sources</a>.</p></section>`;
}
function tocHtml(toc) {
  if (toc.length < 3) return '';
  let html = '<ol>'; let open = false;
  toc.forEach((t, i) => {
    if (t.level === 2) { if (open) html += '</ul></li>'; html += `<li><a href="#${t.id}">${esc(t.text)}</a>`; open = false; const next = toc[i + 1]; if (next && next.level === 3) { html += '<ul>'; open = true; } else html += '</li>'; }
    else html += `<li><a href="#${t.id}">${esc(t.text)}</a></li>`;
    if (t.level === 3 && (!toc[i + 1] || toc[i + 1].level === 2) && open) { html += '</ul></li>'; open = false; }
  });
  html += '</ol>';
  return `<nav class="toc" aria-label="Sommaire"><details open><summary>Sommaire</summary>${html}</details></nav>`;
}

/* ───────────── Mise en page ───────────── */
function ogImageFor(p) {
  if (p.illus && fs.existsSync(path.join(ROOT, `public/illustrations/og/${p.illus}.png`))) return `/illustrations/og/${p.illus}.png`;
  return '/illustrations/og/hero-plantes-carnivores.png';
}
function shell({ url, title, desc, body, ld = [], og, noindex = false, scripts = [], bodyClass = '', type = 'website' }) {
  const fullTitle = title.length > 52 || title.includes(cfg.name) ? title : `${title} | ${cfg.name}`;
  const graph = ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld })}</script>` : '';
  return `<!doctype html>
<html lang="${cfg.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(url)}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<meta name="theme-color" content="#1f4d3a">
<link rel="icon" href="/favicon/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/favicon/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.name)}" href="/rss.xml">
<meta property="og:site_name" content="${esc(cfg.name)}"><meta property="og:locale" content="${cfg.locale}"><meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${abs(url)}">
<meta property="og:image" content="${abs(og || '/illustrations/og/hero-plantes-carnivores.png')}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${A('site.css')}">
${graph}
<!-- Emplacement futur : consentement + publicité (AdSense) — voir README -->
</head><body class="${bodyClass}">
${header(url)}
<main id="contenu">${body}</main>
${footer()}
<script src="${A('app.js')}" defer></script>
${scripts.map((s) => `<script src="${A(s)}" defer></script>`).join('\n')}
</body></html>`;
}

const orgLd = { '@type': 'Organization', '@id': abs('/#organisation'), name: cfg.name, url: abs('/'), email: cfg.contactEmail, logo: { '@type': 'ImageObject', url: abs('/favicon/logo-512.png'), width: 512, height: 512 } };
const siteLd = { '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: cfg.name, inLanguage: 'fr-FR', publisher: { '@id': abs('/#organisation') }, potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: abs('/recherche/?q={search_term_string}') }, 'query-input': 'required name=search_term_string' } };

function pageMetaLine(p) {
  const hp = clusters[p.cluster];
  const dossier = hp && clusterHome(p.cluster) !== p.url && p.cluster !== 'guide' ? `<span>Dossier : <a href="${clusterHome(p.cluster)}">${esc(hp.label)}</a></span>` : '';
  return `<p class="meta">${dossier}<span>Par <a href="${cfg.author.url}">${esc(cfg.author.name)}</a></span><span>Publié le <time datetime="${p.published}">${fmtDate(p.published)}</time></span><span>Mis à jour le <time datetime="${p.updated}">${fmtDate(p.updated)}</time></span></p>`;
}

function dossierList(p) {
  const keys = p.hubs.length ? p.hubs : [p.cluster];
  const kids = [...pages.values()].filter((x) => x.kind === 'content' && x.url !== p.url && keys.includes(x.cluster) && !x.noindex).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'fr'));
  if (!kids.length) return '';
  return `<section class="dossier" id="dans-ce-dossier"><h2>Dans ce dossier</h2>${cardGrid(kids, { showCluster: false })}</section>`;
}
function relatedFor(p) {
  let rel = p.related.map((u) => pages.get(u)).filter(Boolean);
  p.related.forEach((u) => { if (!pages.has(u)) fail(`Lien « related » cassé dans ${p.url} : ${u}`); });
  if (rel.length < 3) {
    const extra = [...pages.values()].filter((x) => x.kind === 'content' && x.url !== p.url && !rel.includes(x) && ((p.genus && x.genus === p.genus) || x.cluster === p.cluster)).slice(0, 4 - rel.length);
    rel = rel.concat(extra);
  }
  return rel.slice(0, 5);
}

function renderArticle(p) {
  const state = { ids: new Set(), toc: [] };
  const body = renderMd(p.bodyMd, state);
  const faqItems = p.faq.map((f) => ({ q: f.q, aHtml: renderMd(f.aMd, { ids: new Set(), toc: [] }).html, aText: stripMd(f.aMd) }));
  const concl = p.conclMd ? renderMd(p.conclMd, { ids: new Set(), toc: [] }).html : '';
  const toc = [...state.toc];
  if (p.products.length) toc.push({ level: 2, id: 'produits', text: 'Produits éventuellement utiles' });
  if (faqItems.length) toc.push({ level: 2, id: 'faq', text: 'Questions fréquentes' });
  if (concl) toc.push({ level: 2, id: 'conclusion', text: 'Conclusion' });
  const crumbs = crumbsFor(p);
  p.crumbList = crumbs;
  const rel = relatedFor(p);
  const isLegal = p.type === 'legal';
  const html = `<div class="wrap article-wrap">
${breadcrumbHtml(crumbs)}
<article class="article ${isLegal ? 'legal' : ''}">
<header class="article-head"><h1>${esc(p.h1)}</h1>${isLegal ? '' : pageMetaLine(p)}${p.intro ? `<p class="lead">${inline(p.intro)}</p>` : ''}</header>
${p.illus ? figure(p.illus, null, { eager: true, cls: 'figure-hero' }) : ''}
${tocHtml(toc)}
${p.short ? `<aside class="callout callout-short" aria-label="En bref"><p class="callout-title">En bref</p><p>${inline(p.short)}</p></aside>` : ''}
<div class="prose">
${body.html}
</div>
${p.pillar || p.hubs.length ? dossierList(p) : ''}
${p.products.length ? productsBlock(p.products) : ''}
${faqItems.length ? `<section class="faq" id="faq"><h2>Questions fréquentes</h2>${faqItems.map((f) => `<h3>${esc(f.q)}</h3>${f.aHtml}`).join('')}</section>` : ''}
${concl ? `<section class="conclusion" id="conclusion"><h2>Conclusion</h2>${concl}</section>` : ''}
${sourcesBlock(p.sources)}
${rel.length ? `<section class="read-next" id="a-lire-ensuite"><h2>À lire ensuite</h2>${cardGrid(rel)}</section>` : ''}
</article></div>`;
  const ld = [orgLd, siteLd, breadcrumbLd(crumbs, p.url)];
  if (!isLegal) {
    ld.push({ '@type': 'Article', '@id': abs(p.url) + '#article', headline: p.h1, description: p.desc, inLanguage: 'fr-FR', datePublished: p.published, dateModified: p.updated, author: { '@type': 'Organization', name: cfg.author.name, url: abs(cfg.author.url) }, publisher: { '@id': abs('/#organisation') }, mainEntityOfPage: { '@type': 'WebPage', '@id': abs(p.url) }, image: [abs(ogImageFor(p))] });
  } else ld.push({ '@type': 'WebPage', '@id': abs(p.url), name: p.h1, description: p.desc, inLanguage: 'fr-FR', isPartOf: { '@id': abs('/#website') } });
  if (faqItems.length) ld.push({ '@type': 'FAQPage', mainEntity: faqItems.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.aText } })) });
  p.plain = stripMd([p.title, p.intro, p.short, p.bodyMd, ...p.faq.map((f) => f.q + ' ' + f.aMd)].join(' '));
  p.headings = state.toc.map((t) => t.text).join(' ; ');
  return { html: shell({ url: p.url, title: p.seo || p.title, desc: p.desc, body: html, ld, og: ogImageFor(p), noindex: p.noindex, scripts: p.url === '/contact/' ? [] : [], type: 'article' }), toc };
}

/* ───────────── Pages générées (hubs, outils, accueil) ───────────── */
function simplePage({ url, title, h1, desc, cluster = 'site', inner, crumbs, scripts = [], bodyClass = '', noindex = false, lead = '' }) {
  const p = { kind: 'generated', url, title, h1: h1 || title, desc, cluster, noindex, published: cfg.published, updated: cfg.published, headings: '', plain: '' };
  const cr = crumbs || [{ name: 'Accueil', url: '/' }, { name: title }];
  p.crumbList = cr;
  const body = `<div class="wrap article-wrap wide">${breadcrumbHtml(cr)}<header class="article-head"><h1>${esc(h1 || title)}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</header>${inner}</div>`;
  const ld = [orgLd, siteLd, breadcrumbLd(cr, url), { '@type': 'WebPage', '@id': abs(url), name: h1 || title, description: desc, inLanguage: 'fr-FR', isPartOf: { '@id': abs('/#website') } }];
  p.html = shell({ url, title, desc, body, ld, noindex, scripts, bodyClass });
  p.plain = stripMd(inner.replace(/<[^>]+>/g, ' '));
  addPage(p);
  return p;
}
const byUrl = (u) => pages.get(u);
const need = (u) => { const p = pages.get(u); if (!p) fail(`Page requise absente : ${u}`); return p; };
const list = (urls, opts) => cardGrid(urls.map(need).filter(Boolean), opts);

function speciesCard(s) {
  const lvl = { facile: 'Facile', intermediaire: 'Intermédiaire', avance: 'Avancé' };
  const il = illus[s.illus];
  const winter = { necessaire: 'Hiver frais nécessaire', non: 'Sans hivernage', selon: 'Repos léger selon l\'espèce' }[s.winter];
  return `<article class="card species-card" data-levels="${s.levels.join(' ')}" data-place="${s.place.join(' ')}" data-climate="${s.climate}" data-winter="${s.winter}"><a class="card-link" href="${s.url}">${il ? `<img src="/illustrations/${s.illus}.svg" alt="" width="${il.w}" height="${il.h}" loading="lazy" decoding="async">` : ''}<span class="card-body"><span class="tag">${s.levels.map((l) => lvl[l]).join(' à ')}</span><h3>${esc(s.name)}</h3><p class="latin">${esc(s.latin)}</p><p>${esc(s.blurb)}</p><p class="chips"><span>${s.place.map((x) => (x === 'interieur' ? 'Intérieur' : 'Extérieur')).join(' · ')}</span><span>${s.climate === 'tropical' ? 'Tropical' : 'Tempéré'}</span><span>${winter}</span></p></span></a></article>`;
}

function buildGenerated() {
  /* /especes/ */
  const filters = [['facile', 'Facile', 'level'], ['intermediaire', 'Intermédiaire', 'level'], ['avance', 'Avancé', 'level'], ['interieur', 'Intérieur', 'place'], ['exterieur', 'Extérieur', 'place'], ['tropical', 'Tropical', 'climate'], ['tempere', 'Tempéré', 'climate'], ['necessaire', 'Hiver nécessaire', 'winter'], ['non', 'Sans hivernage', 'winter']];
  const genusGuides = [...pages.values()].filter((x) => x.kind === 'content' && x.cluster === 'especes').sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'fr'));
  simplePage({
    url: '/especes/', title: 'Toutes les plantes carnivores : espèces et genres', h1: 'Toutes les plantes carnivores', cluster: 'especes',
    desc: 'Dionée, Sarracenia, Drosera, Nepenthes, Pinguicula, Cephalotus… filtrez les plantes carnivores par difficulté, lieu de culture, climat et besoin d\'hivernage.',
    lead: 'Chaque genre a ses propres besoins en eau, en substrat, en lumière et en température. Filtrez, comparez, puis ouvrez la fiche de la plante qui vous intéresse.',
    scripts: [], bodyClass: 'page-species',
    inner: `<div class="filters" role="group" aria-label="Filtres des espèces"><p class="filters-note">Cochez un ou plusieurs filtres (ils se cumulent).</p><div class="filter-row">${filters.map(([v, l, g]) => `<label class="chip-check"><input type="checkbox" data-filter-group="${g}" value="${v}"><span>${l}</span></label>`).join('')}</div><p class="filter-count" role="status" aria-live="polite"></p></div>
<div class="cards species-grid" id="species-grid">${speciesList.map(speciesCard).join('')}</div>
<p class="muted">Le repère « tropical / tempéré » est simplifié : lisez toujours la fiche du genre pour connaître les températures réelles à respecter.</p>
<h2>Les fiches détaillées</h2>${cardGrid(genusGuides)}
<h2>Pas sûr de votre choix ?</h2><p>Utilisez l'<a href="/outils/quelle-plante-carnivore/">outil « Quelle plante carnivore choisir ? »</a> ou lisez notre <a href="/choisir-plante-carnivore/">guide du choix</a>.</p>`,
  });

  /* /materiel/ */
  const matCats = [
    ['Eau', 'Mesurer et produire de l\'eau pure', ['/conductimetre-tds-plante-carnivore/', '/osmoseur-plante-carnivore/', '/eau-plantes-carnivores/']],
    ['Pots', 'Pots, soucoupes et cache-pots', ['/pot-plante-carnivore/']],
    ['Substrats', 'Tourbe, perlite, sable, sphaigne', ['/acheter-substrat-plante-carnivore/', '/tourbe-perlite-sable-sphaigne/']],
    ['Éclairage', 'Lampes LED et durée d\'éclairage', ['/lampe-led-plante-carnivore/', '/distance-duree-eclairage-plante-carnivore/']],
    ['Mesure', 'Thermomètre, hygromètre, TDS', ['/hygrometre-thermometre-plante-carnivore/', '/conductimetre-tds-plante-carnivore/']],
    ['Terrariums', 'Mini-serres, terrariums, ventilation', ['/terrarium-mini-serre-plante-carnivore/']],
    ['Accessoires', 'Arrosoir, pulvérisateur, étagère, pincettes', ['/accessoires-plantes-carnivores/']],
  ];
  simplePage({
    url: '/materiel/', title: 'Matériel pour plantes carnivores', h1: 'Matériel pour plantes carnivores', cluster: 'materiel',
    desc: 'Eau, pots, substrats, éclairage, mesure, terrariums et accessoires : le matériel utile pour cultiver des plantes carnivores, expliqué par critères.',
    lead: 'Le bon matériel dépend d\'abord de la plante et de l\'endroit où vous la cultivez. Chaque catégorie ci-dessous commence par les critères à vérifier, puis propose quelques produits correspondants.',
    inner: matCats.map(([t, d, us]) => `<section class="cat"><h2>${t}</h2><p>${d}.</p>${list([...new Set(us)])}</section>`).join('') + `<p class="affil-note">Certaines pages contiennent des liens affiliés Amazon.fr. <a href="/affiliation/">Voir la page affiliation</a>.</p>`,
  });

  /* /guides-achat/ */
  const achat = [...pages.values()].filter((x) => x.kind === 'content' && x.cluster === 'achat').sort((a, b) => a.order - b.order);
  simplePage({
    url: '/guides-achat/', title: 'Guides d\'achat plantes carnivores', h1: 'Guides d\'achat', cluster: 'achat',
    desc: 'Lampe LED, osmoseur, TDS-mètre, pots, substrats, terrarium : des guides d\'achat qui expliquent les critères avant de proposer quelques produits.',
    lead: 'Pas de « top 5 » automatique : chaque guide explique d\'abord les critères techniques, les erreurs à éviter et ce qui dépend de l\'espèce.',
    inner: cardGrid(achat, { showCluster: false }) + `<p class="affil-note">Les produits proposés renvoient vers Amazon.fr via des liens affiliés. <a href="/affiliation/">En savoir plus</a>.</p>`,
  });

  /* /comparatifs/ */
  const comps = [...pages.values()].filter((x) => x.kind === 'content' && x.cluster === 'comparatifs').sort((a, b) => a.order - b.order);
  simplePage({
    url: '/comparatifs/', title: 'Comparatifs plantes carnivores', h1: 'Comparatifs', cluster: 'comparatifs',
    desc: 'Dionée vs Sarracenia, Nepenthes vs Drosera, tourbe vs sphaigne, eau osmosée vs eau de pluie : des comparaisons éditoriales claires.',
    inner: cardGrid(comps, { showCluster: false }),
  });

  /* /blog/ */
  const posts = [...pages.values()].filter((x) => x.kind === 'content' && x.cluster === 'blog').sort((a, b) => b.published.localeCompare(a.published) || a.order - b.order);
  simplePage({
    url: '/blog/', title: 'Blog : dossiers et guides sur les plantes carnivores', h1: 'Blog', cluster: 'blog',
    desc: 'Dossiers, calendriers de culture, erreurs fréquentes et techniques : le blog des plantes carnivores renforce chaque thème du guide.',
    lead: 'Des dossiers qui complètent les guides : erreurs classiques, calendrier de culture, choix du terrarium et nouveautés botaniques utiles.',
    inner: cardGrid(posts, { showCluster: false }),
  });

  /* /faq/ */
  const faqHtml = faqData.map((f, i) => `<section class="faq-item" id="q${i + 1}"><h2>${esc(f.q)}</h2><p>${esc(f.a)}</p><p><a href="${f.link}">Lire le guide détaillé</a></p></section>`).join('');
  const faqPage = simplePage({
    url: '/faq/', title: 'FAQ plantes carnivores : réponses rapides', h1: 'FAQ — questions fréquentes', cluster: 'site',
    desc: 'Eau, lumière, substrat, nourriture, hivernage, problèmes : les réponses rapides aux questions les plus posées sur les plantes carnivores.',
    lead: 'Des réponses courtes, avec toujours un lien vers le guide complet. Les besoins variant selon les genres, gardez en tête que chaque réponse est une règle générale à nuancer.',
    inner: `<nav class="toc" aria-label="Questions"><details open><summary>Toutes les questions</summary><ol>${faqData.map((f, i) => `<li><a href="#q${i + 1}">${esc(f.q)}</a></li>`).join('')}</ol></details></nav>${faqHtml}`,
  });
  faqPage.html = faqPage.html.replace('</head>', `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqData.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) })}</script></head>`);

  /* Outils */
  const toolCards = [
    ['/outils/quelle-plante-carnivore/', 'Quelle plante carnivore choisir ?', 'Sept questions pour obtenir des pistes adaptées à votre situation.'],
    ['/ma-plante-a-un-probleme/', 'Ma plante a un problème', 'Choisissez un symptôme et recoupez les causes possibles.'],
    ['/outils/volume-pot/', 'Calculateur de volume de pot', 'Diamètre, hauteur : le volume théorique en litres.'],
    ['/outils/melange-substrat/', 'Calculateur de mélange de substrat', 'Quantités de tourbe, de perlite et de sable pour un volume donné.'],
    ['/outils/eclairage/', 'Calculateur d\'éclairage', 'Estimation pédagogique de la puissance LED et de la durée.'],
  ];
  const diagUrl = '/ma-plante-a-un-probleme/';
  simplePage({
    url: '/outils/', title: 'Outils gratuits pour plantes carnivores', h1: 'Outils gratuits', cluster: 'outils',
    desc: 'Choisir sa plante carnivore, diagnostiquer un problème, calculer un volume de pot, un mélange de substrat ou un éclairage : outils gratuits et sans inscription.',
    lead: 'Tout fonctionne dans votre navigateur : aucune donnée n\'est envoyée ni enregistrée.',
    inner: `<div class="cards">${toolCards.map(([u, t, d]) => `<article class="card"><a class="card-link" href="${u}"><span class="card-body"><span class="tag">Outil</span><h3>${esc(t)}</h3><p>${esc(d)}</p></span></a></article>`).join('')}</div>`,
  });

  const chooserForm = `<form class="tool-form" id="plant-quiz" novalidate>
<fieldset><legend>1. Où voulez-vous cultiver la plante ?</legend><div class="radio-row"><label><input type="radio" name="lieu" value="interieur" checked> Intérieur</label><label><input type="radio" name="lieu" value="exterieur"> Extérieur (jardin, balcon)</label></div></fieldset>
<fieldset><legend>2. Luminosité disponible</legend><div class="radio-row"><label><input type="radio" name="lumiere" value="1"> Faible (pas de soleil direct)</label><label><input type="radio" name="lumiere" value="2" checked> Moyenne (pièce claire, soleil indirect)</label><label><input type="radio" name="lumiere" value="3"> Forte (soleil direct plusieurs heures ou lampe puissante)</label></div></fieldset>
<fieldset><legend>3. Température de l'emplacement en hiver</legend><div class="radio-row"><label><input type="radio" name="hiver" value="chaud" checked> Chauffé (15 °C et plus)</label><label><input type="radio" name="hiver" value="frais"> Frais mais hors gel (2 à 12 °C)</label><label><input type="radio" name="hiver" value="gel"> Peut geler</label></div></fieldset>
<fieldset><legend>4. Pouvez-vous offrir un repos hivernal frais (2 à 10 °C) ?</legend><div class="radio-row"><label><input type="radio" name="repos" value="oui"> Oui</label><label><input type="radio" name="repos" value="non" checked> Non</label></div></fieldset>
<fieldset><legend>5. Votre niveau</legend><div class="radio-row"><label><input type="radio" name="niveau" value="1" checked> Débutant</label><label><input type="radio" name="niveau" value="2"> Intermédiaire</label><label><input type="radio" name="niveau" value="3"> Passionné</label></div></fieldset>
<fieldset><legend>6. Espace disponible</legend><div class="radio-row"><label><input type="radio" name="espace" value="1" checked> Petit (rebord de fenêtre)</label><label><input type="radio" name="espace" value="2"> Moyen</label><label><input type="radio" name="espace" value="3"> Grand (serre, grand balcon)</label></div></fieldset>
<fieldset><legend>7. Vous souhaitez une plante spectaculaire ?</legend><div class="radio-row"><label><input type="radio" name="wow" value="oui"> Oui</label><label><input type="radio" name="wow" value="non" checked> Peu importe</label></div></fieldset>
<button class="btn" type="submit">Voir les pistes</button></form>
<div id="quiz-result" class="tool-result" aria-live="polite" hidden></div>`;
  simplePage({
    url: '/outils/quelle-plante-carnivore/', title: 'Quelle plante carnivore choisir ? Outil gratuit', h1: 'Quelle plante carnivore choisir ?', cluster: 'outils',
    desc: 'Répondez à sept questions (lumière, lieu, hiver, niveau, espace) et obtenez des pistes de plantes carnivores adaptées à votre situation.',
    lead: 'Cet outil donne des pistes éditoriales, jamais une recommandation universelle : vérifiez toujours la fiche de la plante avant d\'acheter.',
    crumbs: [{ name: 'Accueil', url: '/' }, { name: 'Outils', url: '/outils/' }, { name: 'Quelle plante carnivore choisir ?' }],
    scripts: ['tools.js'], bodyClass: 'page-tool', inner: chooserForm + `<p class="muted">Pour approfondir : <a href="/choisir-plante-carnivore/">guide du choix</a>, <a href="/plante-carnivore-debutant/">plante carnivore pour débutant</a>, <a href="/plante-carnivore-appartement/">plante carnivore pour appartement</a>.</p>`,
  });

  const diagSelects = Object.entries(diagnostic.contexts).map(([k, c]) => `<div class="field"><label for="d-${k}">${esc(c.label)}</label><select id="d-${k}" name="${k}">${k === 'species' ? '' : '<option value="">Je ne sais pas / non précisé</option>'}${c.options.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></div>`).join('');
  simplePage({
    url: diagUrl, title: 'Ma plante carnivore a un problème : guide de diagnostic', h1: 'Que se passe-t-il avec votre plante ?', cluster: 'problemes',
    desc: 'Feuilles noires, pièges qui ne se ferment plus, pas d\'urnes, plus de mucilage : choisissez un symptôme et recoupez les causes possibles.',
    lead: 'Cet outil propose des pistes à vérifier, pas un diagnostic certain : plusieurs causes peuvent produire le même symptôme.',
    crumbs: [{ name: 'Accueil', url: '/' }, { name: 'Problèmes', url: '/problemes-plantes-carnivores/' }, { name: 'Diagnostic interactif' }],
    scripts: ['tools.js'], bodyClass: 'page-tool',
    inner: `<form class="tool-form" id="diag-form" novalidate><fieldset><legend>1. Quel est le symptôme ?</legend><div class="radio-col">${diagnostic.symptoms.map((s, i) => `<label><input type="radio" name="symptom" value="${s.id}"${i === 0 ? ' checked' : ''}> ${esc(s.label)}</label>`).join('')}</div></fieldset>
<fieldset><legend>2. Contexte (plus vous précisez, plus les pistes sont pertinentes)</legend><div class="grid-fields">${diagSelects}</div></fieldset><button class="btn" type="submit">Voir les pistes</button></form><div id="diag-result" class="tool-result" aria-live="polite" hidden></div>
<script type="application/json" id="diag-data">${JSON.stringify(diagnostic).replace(/</g, '\\u003c')}</script>
<p class="muted">Liste complète : <a href="/problemes-plantes-carnivores/">tous les problèmes de plantes carnivores</a>.</p>`,
  });

  simplePage({
    url: '/outils/volume-pot/', title: 'Calculateur de volume de pot', h1: 'Calculateur de volume de pot', cluster: 'outils',
    desc: 'Calculez le volume théorique d\'un pot rond (cylindrique ou conique) à partir de son diamètre et de sa hauteur, pour préparer la bonne quantité de substrat.',
    lead: 'Saisissez les dimensions intérieures du pot. Le résultat est un volume théorique : le substrat remplit rarement le pot jusqu\'au bord.',
    crumbs: [{ name: 'Accueil', url: '/' }, { name: 'Outils', url: '/outils/' }, { name: 'Volume de pot' }], scripts: ['tools.js'], bodyClass: 'page-tool',
    inner: `<form class="tool-form" id="pot-form" novalidate><div class="grid-fields"><div class="field"><label for="p-d">Diamètre en haut (cm)</label><input id="p-d" type="number" min="1" step="0.1" inputmode="decimal" value="12" required></div>
<div class="field"><label for="p-b">Diamètre en bas (cm) <span class="muted">— laissez vide si le pot est cylindrique</span></label><input id="p-b" type="number" min="1" step="0.1" inputmode="decimal" placeholder="optionnel"></div>
<div class="field"><label for="p-h">Hauteur (cm)</label><input id="p-h" type="number" min="1" step="0.1" inputmode="decimal" value="11" required></div>
<div class="field"><label for="p-m">Marge sous le bord (cm)</label><input id="p-m" type="number" min="0" step="0.1" inputmode="decimal" value="1.5"></div></div><button class="btn" type="submit">Calculer</button></form>
<div id="pot-result" class="tool-result" aria-live="polite" hidden></div>
<p class="muted">Étape suivante : <a href="/outils/melange-substrat/">calculer les quantités du mélange</a>. Quel pot choisir ? Voir le <a href="/pot-plante-carnivore/">guide des pots</a>.</p>`,
  });

  simplePage({
    url: '/outils/melange-substrat/', title: 'Calculateur de mélange de substrat', h1: 'Calculateur de mélange de substrat', cluster: 'outils',
    desc: 'Calculez les quantités de tourbe, de perlite et de sable pour un volume de substrat donné, avec des proportions de départ à adapter à chaque plante.',
    lead: 'Indiquez le volume total et les pourcentages souhaités. Les mélanges proposés sont des points de départ courants, pas des règles universelles.',
    crumbs: [{ name: 'Accueil', url: '/' }, { name: 'Outils', url: '/outils/' }, { name: 'Mélange de substrat' }], scripts: ['tools.js'], bodyClass: 'page-tool',
    inner: `<form class="tool-form" id="mix-form" novalidate><div class="field"><label for="m-v">Volume total souhaité (litres)</label><input id="m-v" type="number" min="0.1" step="0.1" inputmode="decimal" value="2" required></div>
<fieldset><legend>Proportions de départ</legend><div class="radio-row"><button type="button" class="btn btn-small" data-preset="50,50,0">Tourbe 50 % · perlite 50 %</button><button type="button" class="btn btn-small" data-preset="80,20,0">Tourbe 80 % · perlite 20 %</button><button type="button" class="btn btn-small" data-preset="50,0,50">Tourbe 50 % · sable 50 %</button></div></fieldset>
<div class="grid-fields"><div class="field"><label for="m-t">Tourbe blonde (%)</label><input id="m-t" type="number" min="0" max="100" step="1" inputmode="numeric" value="50"></div><div class="field"><label for="m-p">Perlite (%)</label><input id="m-p" type="number" min="0" max="100" step="1" inputmode="numeric" value="50"></div><div class="field"><label for="m-s">Sable siliceux lavé (%)</label><input id="m-s" type="number" min="0" max="100" step="1" inputmode="numeric" value="0"></div></div>
<button class="btn" type="submit">Calculer</button></form><div id="mix-result" class="tool-result" aria-live="polite" hidden></div>
<p class="muted">Les Nepenthes, Heliamphora et Cephalotus demandent d'autres mélanges (sphaigne, écorce…) : voir <a href="/quel-substrat-pour-quelle-plante-carnivore/">quel substrat pour quelle plante</a>.</p>`,
  });

  simplePage({
    url: '/outils/eclairage/', title: 'Calculateur d\'éclairage pour plantes carnivores', h1: 'Calculateur d\'éclairage', cluster: 'outils',
    desc: 'Estimez la puissance LED réelle et la durée d\'éclairage pour votre surface de culture : estimation pédagogique, à ajuster selon l\'espèce et la lampe.',
    lead: 'Estimation pédagogique : les besoins varient selon les espèces, les lampes et la température. Servez-vous-en comme point de départ.',
    crumbs: [{ name: 'Accueil', url: '/' }, { name: 'Outils', url: '/outils/' }, { name: 'Éclairage' }], scripts: ['tools.js'], bodyClass: 'page-tool',
    inner: `<form class="tool-form" id="light-form" novalidate><div class="grid-fields"><div class="field"><label for="l-l">Longueur de la zone (cm)</label><input id="l-l" type="number" min="5" step="1" inputmode="numeric" value="40" required></div><div class="field"><label for="l-w">Largeur de la zone (cm)</label><input id="l-w" type="number" min="5" step="1" inputmode="numeric" value="30" required></div><div class="field"><label for="l-n">Nombre de plantes</label><input id="l-n" type="number" min="1" step="1" inputmode="numeric" value="3" required></div><div class="field"><label for="l-h">Durée quotidienne d'éclairage (h)</label><input id="l-h" type="number" min="4" max="18" step="1" inputmode="numeric" value="14" required></div>
<div class="field"><label for="l-g">Type de plantes</label><select id="l-g"><option value="1">Dionée / Sarracenia (forte lumière)</option><option value="0.7">Drosera</option><option value="0.5">Nepenthes / Pinguicula (lumière vive filtrée)</option></select></div></div><button class="btn" type="submit">Estimer</button></form>
<div id="light-result" class="tool-result" aria-live="polite" hidden></div>
<p class="muted">Pour choisir la lampe : <a href="/lampe-led-plante-carnivore/">guide des lampes LED</a> et <a href="/distance-duree-eclairage-plante-carnivore/">distance et durée d'éclairage</a>.</p>`,
  });

  /* /recherche/ */
  simplePage({
    url: '/recherche/', title: 'Recherche', h1: 'Recherche sur le site', cluster: 'site', noindex: true,
    desc: 'Recherchez une plante, un problème, un type d\'eau, un substrat ou un matériel dans le guide des plantes carnivores.',
    crumbs: [{ name: 'Accueil', url: '/' }, { name: 'Recherche' }], scripts: ['search.js'], bodyClass: 'page-search',
    inner: `<form class="search search-big" role="search" action="/recherche/" method="get"><label class="sr-only" for="q2">Votre recherche</label><input id="q2" name="q" type="search" placeholder="Ex. : Dionée noire, eau osmosée, lampe LED…" autocomplete="off"><button type="submit" class="btn">Rechercher</button></form>
<p id="search-status" role="status" aria-live="polite" class="muted"></p><div id="search-results" class="results"></div>
<div id="search-empty"><h2>Recherches fréquentes</h2><p class="chips big"><a href="/recherche/?q=dionee">Dionée</a><a href="/recherche/?q=eau">Eau</a><a href="/recherche/?q=substrat">Substrat</a><a href="/recherche/?q=lumiere">Lumière</a><a href="/recherche/?q=hiver">Hiver</a><a href="/recherche/?q=noire">Feuilles noires</a><a href="/recherche/?q=nepenthes">Nepenthes</a><a href="/recherche/?q=led">Lampe LED</a></p></div>
<noscript><p>La recherche nécessite JavaScript. Vous pouvez parcourir le <a href="/plan-du-site/">plan du site</a>.</p></noscript>`,
  });

  /* /plan-du-site/ */
  const groups = {};
  for (const p of pages.values()) { if (p.noindex || p.url === '/' ) continue; const c = p.cluster; (groups[c] ||= []).push(p); }
  const order = Object.keys(clusters);
  simplePage({
    url: '/plan-du-site/', title: 'Plan du site', h1: 'Plan du site', cluster: 'site', desc: 'Toutes les pages du guide des plantes carnivores, classées par thème.',
    inner: order.filter((c) => groups[c]).map((c) => `<section><h2>${esc(clusters[c].label)}</h2><ul class="plain-list">${groups[c].sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'fr')).map((p) => `<li><a href="${p.url}">${esc(p.title)}</a></li>`).join('')}</ul></section>`).join(''),
  });

  /* 404 */
  const p404 = { kind: 'generated', url: '/404.html', title: 'Page introuvable', noindex: true, cluster: 'site', published: cfg.published, updated: cfg.published, plain: '', headings: '' };
  const popular = ['/dionee/', '/sarracenia/', '/nepenthes/', '/drosera/', '/pinguicula/'].map(need).filter(Boolean);
  const latest = [...pages.values()].filter((x) => x.kind === 'content' && x.cluster === 'blog').slice(0, 3);
  p404.html = shell({ url: '/404.html', title: 'Page introuvable', desc: 'Cette page n\'existe pas ou a été déplacée. Utilisez la recherche ou parcourez le guide.', noindex: true, body: `<div class="wrap article-wrap wide"><header class="article-head"><h1>Cette plante s'est cachée…</h1><p class="lead">La page que vous cherchez n'existe pas ou a changé d'adresse. Essayez la recherche ou l'un des chemins ci-dessous.</p></header>
<form class="search search-big" role="search" action="/recherche/" method="get"><label class="sr-only" for="q404">Rechercher</label><input id="q404" name="q" type="search" placeholder="Rechercher sur le site…"><button type="submit" class="btn">Rechercher</button></form>
<h2>Espèces populaires</h2>${cardGrid(popular, { showCluster: false })}
<h2>Pour débuter</h2>${list(['/bien-debuter/', '/plante-carnivore-debutant/', '/choisir-plante-carnivore/'], { showCluster: false })}
${latest.length ? `<h2>Derniers articles</h2>${cardGrid(latest, { showCluster: false })}` : ''}
<p class="cta-row"><a class="btn" href="/">Retour à l'accueil</a></p></div>` });
  pages.set('/404.html', p404);
}

/* ───────────── Accueil ───────────── */
function buildHome() {
  const steps = [
    ['Identifier la plante', '/especes/'], ['Choisir la bonne eau', '/eau-plantes-carnivores/'], ['Choisir le bon emplacement', '/choisir-plante-carnivore/'],
    ['Vérifier la lumière', '/lumiere-plantes-carnivores/'], ['Comprendre l\'arrosage', '/arrosage-plantes-carnivores/'], ['Vérifier le substrat', '/substrat-plantes-carnivores/'],
    ['Éviter les erreurs courantes', '/blog/erreurs-debutant-plantes-carnivores/'], ['Comprendre la période hivernale', '/plante-carnivore-hiver/'], ['Apprendre à la nourrir', '/nourrir-plante-carnivore/'], ['Savoir quand rempoter', '/rempotage-plantes-carnivores/'],
  ];
  const pillars = ['/plantes-carnivores/', '/entretien-plantes-carnivores/', '/choisir-plante-carnivore/', '/arrosage-plantes-carnivores/', '/eau-plantes-carnivores/', '/substrat-plantes-carnivores/', '/lumiere-plantes-carnivores/', '/rempotage-plantes-carnivores/', '/reproduction-plantes-carnivores/', '/problemes-plantes-carnivores/'];
  const genus = ['dionee', 'sarracenia', 'drosera', 'nepenthes-ventrata', 'pinguicula', 'utricularia', 'cephalotus', 'heliamphora'].map((id) => speciesList.find((s) => s.id === id)).filter(Boolean);
  const problems = ['/dionee-noire/', '/dionee-ne-ferme-plus/', '/nepenthes-sans-urnes/', '/drosera-sans-mucilage/', '/sarracenia-marron-seche/', '/plante-carnivore-jaunit/', '/plante-carnivore-pourrit-moisissure/', '/parasites-plantes-carnivores/'];
  const reads = ['/eau-robinet-plantes-carnivores/', '/dionee-arrosage/', '/substrat-dionee/', '/lampe-led-plante-carnivore/', '/dionee-hiver/', '/plante-carnivore-debutant/'];
  const home = `<section class="hero"><div class="wrap hero-grid"><div class="hero-text"><p class="eyebrow">Guide pratique en français</p><h1>Plantes carnivores : guide complet pour bien les cultiver</h1><p class="hero-sub"><strong>Espèces, entretien, arrosage, substrat, lumière, rempotage et matériel : tout pour réussir ses plantes carnivores.</strong></p>
<p>Toutes les plantes carnivores n'ont pas les mêmes besoins : une Dionée, une Sarracenia, un Nepenthes ou un Drosera ne se cultivent pas de la même façon. Ici, chaque conseil précise le genre concerné, explique les nuances et indique ce qu'il faut vérifier avant d'agir.</p>
<p class="cta-row"><a class="btn" href="/bien-debuter/">Commencer le guide débutant</a><a class="btn btn-ghost" href="/outils/quelle-plante-carnivore/">Quelle plante choisir ?</a></p></div>
<div class="hero-art">${figure('hero-plantes-carnivores', null, { eager: true, cls: 'figure-hero no-cap' })}</div></div></section>
<div class="wrap home">
<section class="block" aria-labelledby="h-debut"><h2 id="h-debut">Vous venez d'acheter votre première plante carnivore ?</h2><p>Suivez ces dix étapes, dans l'ordre. Chacune renvoie vers le guide qui répond à la question.</p><ol class="steps">${steps.map(([t, u], i) => `<li><a href="${u}"><span class="step-n">${i + 1}</span><span>${esc(t)}</span></a></li>`).join('')}</ol><p class="cta-row"><a class="btn" href="/bien-debuter/">Commencer le guide débutant</a></p></section>
<section class="block chooser" aria-labelledby="h-choisir"><h2 id="h-choisir">Quelle plante choisir ?</h2><p>Indiquez où vous comptez la cultiver et votre niveau : vous obtenez des pistes éditoriales, à vérifier ensuite sur la fiche de chaque plante.</p>
<form id="home-chooser" class="inline-form" novalidate><div class="field"><label for="hc-place">Où ?</label><select id="hc-place">${chooser.places.map((p) => `<option value="${p.id}">${esc(p.label)}</option>`).join('')}</select></div><div class="field"><label for="hc-level">Votre niveau</label><select id="hc-level">${chooser.levels.map((l) => `<option value="${l.id}">${esc(l.label)}</option>`).join('')}</select></div><button class="btn" type="submit">Voir les suggestions</button></form>
<div id="home-chooser-result" class="tool-result" aria-live="polite" hidden></div>
<script type="application/json" id="chooser-data">${JSON.stringify(chooser).replace(/</g, '\\u003c')}</script>
<p class="muted">Pour une analyse plus complète : <a href="/outils/quelle-plante-carnivore/">outil « Quelle plante carnivore choisir ? »</a>.</p></section>
<section class="block" aria-labelledby="h-genres"><h2 id="h-genres">Les grands genres de plantes carnivores</h2><div class="cards species-grid">${genus.map(speciesCard).join('')}</div><p class="cta-row"><a class="btn btn-ghost" href="/especes/">Toutes les espèces et les filtres</a></p></section>
<section class="block" aria-labelledby="h-piliers"><h2 id="h-piliers">Les dix guides essentiels</h2>${list(pillars)}</section>
<section class="block problems" aria-labelledby="h-pb"><h2 id="h-pb">Ma plante carnivore a un problème</h2><p>Feuilles noires, pièges qui ne se ferment plus, pas d'urnes : repérez le symptôme, puis les causes possibles. Le diagnostic reste toujours une piste, jamais une certitude.</p><ul class="link-grid">${problems.map((u) => { const p = pages.get(u); return p ? `<li><a href="${u}">${esc(p.title)}</a></li>` : ''; }).join('')}</ul><p class="cta-row"><a class="btn" href="/ma-plante-a-un-probleme/">Lancer le diagnostic interactif</a><a class="btn btn-ghost" href="/problemes-plantes-carnivores/">Tous les problèmes</a></p></section>
<section class="block" aria-labelledby="h-outils"><h2 id="h-outils">Outils gratuits</h2><div class="cards">${[['/outils/quelle-plante-carnivore/', 'Quelle plante carnivore choisir ?'], ['/ma-plante-a-un-probleme/', 'Ma plante a un problème'], ['/outils/volume-pot/', 'Volume de pot'], ['/outils/melange-substrat/', 'Mélange de substrat'], ['/outils/eclairage/', 'Éclairage']].map(([u, t]) => `<article class="card"><a class="card-link" href="${u}"><span class="card-body"><span class="tag">Outil</span><h3>${esc(t)}</h3></span></a></article>`).join('')}</div></section>
<section class="block" aria-labelledby="h-lire"><h2 id="h-lire">À lire en priorité</h2>${list(reads)}</section>
<section class="block" aria-labelledby="h-mat"><h2 id="h-mat">Matériel et guides d'achat</h2><p>Avant d'acheter, vérifiez les critères : nos guides expliquent d'abord ce qui compte, puis proposent quelques produits correspondants.</p>${list(['/lampe-led-plante-carnivore/', '/conductimetre-tds-plante-carnivore/', '/acheter-substrat-plante-carnivore/'], { showCluster: false })}<p class="cta-row"><a class="btn btn-ghost" href="/guides-achat/">Tous les guides d'achat</a><a class="btn btn-ghost" href="/materiel/">Le matériel</a></p></section>
<section class="block" aria-labelledby="h-faq"><h2 id="h-faq">Questions fréquentes</h2><div class="faq-mini">${faqData.slice(0, 6).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)} <a href="${f.link}">Lire le guide</a></p></details>`).join('')}</div><p class="cta-row"><a class="btn btn-ghost" href="/faq/">Toute la FAQ</a></p></section>
<section class="block trust"><h2>Un guide indépendant et transparent</h2><p>Les informations de culture sont recoupées avec des sources spécialisées, reformulées et nuancées selon le genre. Le site contient des liens affiliés Amazon.fr, signalés clairement. <a href="/methode-editoriale/">Notre méthode éditoriale</a> · <a href="/sources/">Sources</a> · <a href="/affiliation/">Affiliation</a></p></section>
</div>`;
  const p = { kind: 'generated', url: '/', title: 'Plantes carnivores : guide complet pour bien les cultiver', desc: 'Guide pratique des plantes carnivores : espèces, entretien, eau, substrat, lumière, hivernage et matériel. Conseils différenciés par genre et outils gratuits.', cluster: 'guide', published: cfg.published, updated: cfg.published, plain: '', headings: '', crumbList: [{ name: 'Accueil', url: '/' }] };
  p.html = shell({ url: '/', title: p.title + ' | ' + cfg.name, desc: p.desc, body: home, ld: [orgLd, siteLd, { '@type': 'WebPage', '@id': abs('/'), name: p.title, description: p.desc, inLanguage: 'fr-FR', isPartOf: { '@id': abs('/#website') } }], og: '/illustrations/og/hero-plantes-carnivores.png', scripts: [], bodyClass: 'page-home' });
  p.plain = 'accueil guide plantes carnivores';
  pages.set('/', p);
}

/* ───────────── Sortie ───────────── */
function write(rel, data) {
  const f = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, data);
}
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.name === 'assets') continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

function main() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  copyDir(path.join(ROOT, 'public'), DIST);
  buildAssets();
  loadContent();
  buildGenerated();
  buildHome();

  // Rendu des articles
  const outputs = new Map();
  for (const p of pages.values()) {
    if (p.kind === 'content') { const r = renderArticle(p); outputs.set(p.url, r.html); }
    else outputs.set(p.url, p.html);
  }
  for (const [url, html] of outputs) write(url === '/404.html' ? '404.html' : path.join(url, 'index.html'), html);

  // Index de recherche
  const index = [...pages.values()].filter((p) => !p.noindex && p.url !== '/404.html' && p.url !== '/recherche/').map((p) => ({ t: p.title, u: p.url, d: trunc(p.desc || '', 160), c: clusters[p.cluster]?.label || '', k: trunc(((p.headings || '') + ' ' + (p.plain || '')).slice(0, 1800), 1800) }));
  write('search-index.json', JSON.stringify(index));

  // Sitemap, robots, RSS, headers
  const indexable = [...pages.values()].filter((p) => !p.noindex && p.url !== '/404.html').sort((a, b) => a.url.localeCompare(b.url));
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map((p) => `<url><loc>${abs(p.url)}</loc><lastmod>${p.updated || cfg.published}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
  const feed = indexable.filter((p) => p.kind === 'content').sort((a, b) => b.published.localeCompare(a.published)).slice(0, 30);
  write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(cfg.name)}</title><link>${abs('/')}</link><description>${esc(cfg.tagline)}</description><language>fr-FR</language>\n${feed.map((p) => `<item><title>${esc(p.title)}</title><link>${abs(p.url)}</link><guid>${abs(p.url)}</guid><pubDate>${new Date(p.published + 'T12:00:00Z').toUTCString()}</pubDate><description>${esc(p.desc)}</description></item>`).join('\n')}\n</channel></rss>\n`);
  write('_headers', `/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/illustrations/*\n  Cache-Control: public, max-age=2592000\n/favicon/*\n  Cache-Control: public, max-age=2592000\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n`);

  /* ─── Contrôles ─── */
  const known = new Set([...pages.keys()]);
  const fileExists = (u) => fs.existsSync(path.join(DIST, u.replace(/^\//, '')));
  let linkCount = 0;
  for (const [url, html] of outputs) {
    for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)(?:[#?][^"]*)?"/g)) {
      const u = m[1]; linkCount++;
      if (u.startsWith('//')) continue;
      if (known.has(u) || fileExists(u)) continue;
      if (u === '/404.html') continue;
      fail(`Lien interne cassé dans ${url} → ${u}`);
    }
    const imgs = [...html.matchAll(/<img [^>]*>/g)];
    for (const im of imgs) if (!/alt="/.test(im[0])) fail(`Image sans ALT dans ${url}`);
    if (/<img[^>]+\.(jpe?g|png|webp|gif)/i.test(html.replace(/og:image[^>]*/g, ''))) fail(`Photographie (jpg/png/webp/gif) détectée dans ${url}`);
    const h1s = (html.match(/<h1[ >]/g) || []).length;
    if (h1s !== 1) fail(`${url} : ${h1s} balises H1`);
    for (const m of html.matchAll(/href="(https:\/\/www\.amazon\.fr[^"]+)"/g)) if (!m[1].includes(`tag=${cfg.amazon.tag}`)) fail(`Lien Amazon sans tracking ID dans ${url}`);
  }
  const titles = new Map();
  for (const p of pages.values()) {
    if (p.noindex || p.url === '/404.html') continue;
    const t = (p.seo || p.title); if (titles.has(t)) warn(`Titre en double : « ${t} » (${titles.get(t)} / ${p.url})`); titles.set(t, p.url);
    if (p.desc && (p.desc.length > 165 || p.desc.length < 60)) warn(`Description ${p.desc.length} car. : ${p.url}`);
    if ((p.title || '').length > 70) warn(`Titre long (${p.title.length}) : ${p.url}`);
  }
  const contentCount = [...pages.values()].filter((p) => p.kind === 'content').length;
  const words = [...pages.values()].filter((p) => p.kind === 'content').reduce((n, p) => n + (p.plain || '').split(/\s+/).length, 0);
  console.log(`✔ ${pages.size} pages (${contentCount} contenus éditoriaux, ≈ ${words} mots), ${linkCount} liens/assets vérifiés — SITE_URL = ${SITE}`);
  if (warnings.length) { console.log(`\n⚠ ${warnings.length} avertissement(s) :`); warnings.slice(0, 40).forEach((w) => console.log('  - ' + w)); }
  if (errors.length) { console.log(`\n✖ ${errors.length} erreur(s) :`); [...new Set(errors)].slice(0, 80).forEach((e) => console.log('  - ' + e)); if (STRICT) process.exit(1); }
}
main();
