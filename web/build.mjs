#!/usr/bin/env node
/**
 * Genera la web estática de MiMain en `web/dist/`, sin dependencias.
 *
 *   node build.mjs           versión para publicar: exige web/site.local.json completo
 *   node build.mjs --draft   borrador para revisar: marca lo que falta y pide no indexar
 *
 * Los textos están en content/{es,en,pt}.mjs. Los datos de quien publica (nombre, correo,
 * dominio) van en site.local.json, que no se sube a GitHub. Si existe web/riot.txt (el texto
 * de verificación de Riot), se copia a la raíz.
 */
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import en from './content/en.mjs';
import es from './content/es.mjs';
import pt from './content/pt.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'dist');
const DRAFT = process.argv.includes('--draft');
const LANGS = [es, en, pt];
const PAGES = ['home', 'privacy', 'terms'];

const RIOT_LEGAL =
  "MiMain isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.";

/* ---------- Configuración ---------- */

const exists = (p) => stat(p).then(() => true, () => false);

/** Rutas de /assets con `?v=` según su contenido: si un archivo cambia, el navegador no usa la copia vieja. */
const versions = new Map();
async function hashAssets(dir = join(ROOT, 'assets'), base = '/assets') {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    const url = `${base}/${entry.name}`;
    if (entry.isDirectory()) await hashAssets(full, url);
    else versions.set(url, `${url}?v=${createHash('sha256').update(await readFile(full)).digest('hex').slice(0, 10)}`);
  }
}
const v = (path) => versions.get(path) ?? path;

async function loadConfig() {
  const path = join(ROOT, 'site.local.json');
  const local = (await exists(path)) ? JSON.parse(await readFile(path, 'utf8')) : {};
  const config = {
    domain: '',
    operator: '',
    contactEmail: '',
    country: { es: 'Perú', en: 'Peru', pt: 'Peru' },
    updated: '2026-11-28',
    playStoreUrl: '',
    ...local,
  };
  config.domain = config.domain.replace(/\/+$/, '');

  const problems = [];
  if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/i.test(config.domain)) problems.push('domain (por ejemplo, https://mimain.tudominio.com)');
  if (!config.operator.trim()) problems.push('operator (quién responde por MiMain)');
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(config.contactEmail)) problems.push('contactEmail (un correo público de contacto)');
  if (/example\.(com|org)/i.test(config.domain + config.contactEmail)) problems.push('quedan valores de ejemplo (example.com)');
  if (config.playStoreUrl && !/^https:\/\/play\.google\.com\//.test(config.playStoreUrl)) problems.push('playStoreUrl (debe ser un enlace de play.google.com)');

  if (problems.length && !DRAFT) {
    console.error('Faltan datos en web/site.local.json (copia site.example.json y complétalo):');
    for (const p of problems) console.error(`  - ${p}`);
    console.error('Para revisar la web sin esos datos: node build.mjs --draft');
    process.exit(1);
  }
  return { ...config, problems };
}

/* ---------- Utilidades ---------- */

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const todo = (what) => `<mark class="todo">[${esc(what)}]</mark>`;

/** Reemplaza los marcadores {…} de los textos. Los datos de la configuración se escapan. */
function fill(text, c, config) {
  const email = config.contactEmail;
  const values = {
    operator: config.operator ? esc(config.operator) : todo('operator'),
    country: esc(config.country[c.lang] ?? config.country.es),
    email: email ? esc(email) : todo('contactEmail'),
    emailLink: email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : todo('contactEmail'),
    updated: esc(formatDate(config.updated, c.locale)),
    year: String(new Date().getFullYear()),
    homePath: c.paths.home,
    privacyPath: c.paths.privacy,
    termsPath: c.paths.terms,
  };
  return text.replace(/\{(\w+)\}/g, (all, key) => (key in values ? values[key] : all));
}

const plain = (html) => html.replace(/<[^>]+>/g, '');

function formatDate(iso, locale) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`));
}

/** Ancho y alto de un PNG o JPEG, para reservar su espacio y que la página no salte. */
function imageSize(buf) {
  if (buf.readUInt32BE(0) === 0x89504e47) return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  return null;
}

const shots = new Map();

async function findScreenshot(name) {
  for (const ext of ['webp', 'jpg', 'png']) {
    const file = join(ROOT, 'assets', 'img', 'screens', `${name}.${ext}`);
    if (await exists(file)) {
      const size = ext === 'webp' ? null : imageSize(await readFile(file));
      return { src: `/assets/img/screens/${name}.${ext}`, size };
    }
  }
  console.warn(`Aviso: falta la captura assets/img/screens/${name}.(webp|jpg|png)`);
  return null;
}

function screenshot(name) {
  if (!shots.has(name)) shots.set(name, findScreenshot(name));
  return shots.get(name);
}

/* ---------- Partes comunes ---------- */

function head({ c, page, title, description, config }) {
  const path = c.paths[page];
  const domain = config.domain;
  const alternates = domain
    ? [
        ...LANGS.map((l) => `<link rel="alternate" hreflang="${l.htmlLang}" href="${domain}${l.paths[page]}">`),
        `<link rel="alternate" hreflang="x-default" href="${domain}${es.paths[page]}">`,
      ].join('\n')
    : '';
  const og = [
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="MiMain">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:locale" content="${c.locale.replace('-', '_')}">`,
    domain ? `<meta property="og:url" content="${domain}${path}">` : '',
  ]
    .filter(Boolean)
    .join('\n');
  // Solo en la portada en español: si el navegador está en otro idioma, lleva a /en/ o /pt/.
  const langScript = c === es && page === 'home' ? `<script src="${v('/assets/lang.js')}"></script>` : '';
  return `<!doctype html>
<html lang="${c.htmlLang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${DRAFT ? '<meta name="robots" content="noindex, nofollow">' : ''}
${domain ? `<link rel="canonical" href="${domain}${path}">` : ''}
${alternates}
${og}
<meta name="theme-color" content="#010A13">
<meta name="color-scheme" content="dark">
<link rel="icon" href="${v('/assets/img/favicon.svg')}" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/Cinzel-Bold.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="${v('/assets/style.css')}">
${langScript}
</head>`;
}

function header({ c, page }) {
  const link = (hash, label) => `<a href="${page === 'home' ? '' : c.paths.home}#${hash}">${esc(label)}</a>`;
  const langs = LANGS.map((l) => {
    const current = l === c ? ' aria-current="true"' : '';
    return `<a href="${l.paths[page]}" hreflang="${l.htmlLang}" lang="${l.htmlLang}" data-lang="${l.lang}"${current} title="${esc(l.name)}">${l.lang.toUpperCase()}</a>`;
  }).join('');
  return `<a class="skip" href="#main">${esc(c.ui.skip)}</a>
<header class="top">
  <div class="wrap top-in">
    <a class="brand" href="${c.paths.home}"><img src="${v('/assets/img/favicon.svg')}" alt="" width="34" height="34"><span>MiMain</span></a>
    <nav class="sections" aria-label="MiMain">${link('flow', c.ui.nav.flow)}${link('clona', c.ui.nav.clona)}${link('faq', c.ui.nav.faq)}</nav>
    <nav class="langs" aria-label="${esc(c.ui.language)}">${langs}</nav>
  </div>
</header>`;
}

function footer({ c, config }) {
  const contact = config.contactEmail
    ? `<a href="mailto:${esc(config.contactEmail)}">${esc(c.ui.contact)}</a>`
    : `<span>${esc(c.ui.contact)} ${todo('contactEmail')}</span>`;
  return `<footer class="foot">
  <div class="wrap">
    <nav class="foot-links" aria-label="${esc(c.ui.nav.privacy)} · ${esc(c.ui.nav.terms)}">
      <a href="${c.paths.privacy}">${esc(c.ui.nav.privacy)}</a>
      <a href="${c.paths.terms}">${esc(c.ui.nav.terms)}</a>
      ${contact}
    </nav>
    <p>${fill(c.ui.rights, c, config)}</p>
    <p class="riot" lang="en">${esc(RIOT_LEGAL)}</p>
  </div>
</footer>
<script src="${v('/assets/site.js')}"></script>`;
}

const draftBanner = (c) => (DRAFT ? `<div class="draft" role="note">${esc(c.ui.draft)}</div>` : '');

function blocks(list, c, config) {
  return list
    .map((b) =>
      Array.isArray(b)
        ? `<ul>${b.map((li) => `<li>${fill(li, c, config)}</li>`).join('')}</ul>`
        : `<p>${fill(b, c, config)}</p>`,
    )
    .join('\n');
}

/* ---------- Páginas ---------- */

async function homePage(c, config) {
  const h = c.home;
  const store = config.playStoreUrl
    ? `<a class="btn primary" href="${esc(config.playStoreUrl)}">${esc(h.hero.store)}</a>`
    : `<span class="btn soon" aria-disabled="true">${esc(h.hero.storeSoon)}</span>`;
  const testHref = config.contactEmail
    ? `mailto:${esc(config.contactEmail)}?subject=${encodeURIComponent(h.hero.testSubject)}`
    : '#';

  const steps = [];
  for (const [i, s] of h.flow.steps.entries()) {
    const shot = await screenshot(s.img);
    const dims = shot?.size ? ` width="${shot.size.width}" height="${shot.size.height}"` : '';
    const figure = shot
      ? `<figure class="phone"><img src="${v(shot.src)}" alt="${esc(s.alt)}"${dims} loading="lazy" decoding="async"></figure>`
      : `<figure class="phone empty" aria-hidden="true"></figure>`;
    steps.push(`<li class="step">${figure}<h3><span class="num">${i + 1}</span>${esc(s.h)}</h3><p>${fill(s.p, c, config)}</p></li>`);
  }

  const stages = h.clona.stages
    .map(
      (s) =>
        `<li><img src="${v(`/assets/img/clona-${s.key}.svg`)}" alt="" width="128" height="128" loading="lazy"><strong>${esc(s.name)}</strong><span>${esc(h.clona.level(s.level))}</span></li>`,
    )
    .join('');

  const principles = h.principles.items.map((p) => `<li><h3>${esc(p.h)}</h3><p>${fill(p.p, c, config)}</p></li>`).join('');
  const faq = h.faq.items
    .map((f) => `<details><summary>${esc(f.q)}</summary><p>${fill(f.a, c, config)}</p></details>`)
    .join('');

  return `${head({ c, page: 'home', title: h.title, description: h.description, config })}
<body>
${draftBanner(c)}
${header({ c, page: 'home' })}
<main id="main">
  <section class="hero">
    <div class="wrap hero-in">
      <div class="hero-text">
        <p class="kicker">${esc(h.hero.kicker)}</p>
        <h1>${esc(h.hero.h1)}</h1>
        <p class="lead">${fill(h.hero.lead, c, config)}</p>
        <div class="cta">${store}<a class="btn" href="${testHref}">${esc(h.hero.test)}</a></div>
        <p class="note">${esc(h.hero.note)}</p>
      </div>
      <div class="hero-art"><img src="${v('/assets/img/clona-hero.svg')}" alt="${esc(h.hero.artAlt)}" width="440" height="440"></div>
    </div>
  </section>

  <section id="flow" class="section">
    <div class="wrap">
      <h2>${esc(h.flow.h)}</h2>
      <p class="intro">${esc(h.flow.intro)}</p>
      <ol class="steps">${steps.join('')}</ol>
      <p class="sample">${esc(h.flow.sample)}</p>
    </div>
  </section>

  <section id="clona" class="section alt">
    <div class="wrap">
      <div class="clona-in">
        <div>
          <h2>${esc(h.clona.h)}</h2>
          <p class="intro">${esc(h.clona.lead)}</p>
          <ul class="points">${h.clona.points.map((p) => `<li>${fill(p, c, config)}</li>`).join('')}</ul>
        </div>
        <ol class="stages">${stages}</ol>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <h2>${esc(h.principles.h)}</h2>
      <ul class="cards">${principles}</ul>
    </div>
  </section>

  <section id="faq" class="section alt">
    <div class="wrap narrow">
      <h2>${esc(h.faq.h)}</h2>
      <div class="faq">${faq}</div>
    </div>
  </section>
</main>
${footer({ c, config })}
</body>
</html>
`;
}

function legalPage(c, config, page) {
  const doc = c[page];
  const summary = doc.summary
    ? `<aside class="summary"><h2>${esc(c.ui.summary)}</h2><ul>${doc.summary.map((s) => `<li>${fill(s, c, config)}</li>`).join('')}</ul></aside>`
    : '';
  const toc = doc.sections.map((s) => `<li><a href="#${s.id}">${esc(plain(s.h).replace(/^\d+\.\s*/, ''))}</a></li>`).join('');
  const sections = doc.sections
    .map((s) => `<section id="${s.id}"><h2>${esc(s.h)}</h2>\n${blocks(s.blocks, c, config)}</section>`)
    .join('\n');
  return `${head({ c, page, title: `${doc.title} · MiMain`, description: doc.description, config })}
<body>
${draftBanner(c)}
${header({ c, page })}
<main id="main" class="wrap doc">
  <a class="back" href="${c.paths.home}">← ${esc(c.ui.back)}</a>
  <h1>${esc(doc.title)}</h1>
  <p class="updated">${fill(c.ui.updated, c, config)}</p>
  ${blocks(doc.intro, c, config)}
  ${summary}
  <nav class="toc" aria-label="${esc(c.ui.contents)}"><h2>${esc(c.ui.contents)}</h2><ol>${toc}</ol></nav>
  ${sections}
</main>
${footer({ c, config })}
</body>
</html>
`;
}

function notFoundPage(config) {
  const links = LANGS.map((l) => `<a class="btn" href="${l.paths.home}" lang="${l.htmlLang}">${esc(l.name)}</a>`).join('');
  return `${head({ c: en, page: 'home', title: '404 · MiMain', description: 'Page not found.', config }).replace(/<link rel="(canonical|alternate)"[^>]*>\n?/g, '')}
<body>
<main id="main" class="wrap doc lost">
  <img src="${v('/assets/img/clona-brote.svg')}" alt="" width="160" height="160">
  <h1>404</h1>
  <p lang="es">Esta página no existe.</p>
  <p lang="en">This page doesn't exist.</p>
  <p lang="pt-BR">Esta página não existe.</p>
  <div class="cta">${links}</div>
</main>
</body>
</html>
`;
}

/* ---------- Archivos extra ---------- */

function headersFile() {
  return `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; img-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Frame-Options: DENY
  # no-transform: que Cloudflare no inserte scripts en las páginas (por ejemplo, el de Web Analytics).
  Cache-Control: public, max-age=0, must-revalidate, no-transform

# Las páginas piden cada archivo con ?v= según su contenido, así que se puede guardar mucho tiempo.
/assets/*
  ! Cache-Control
  Cache-Control: public, max-age=31536000, immutable
`;
}

function robotsFile(config) {
  if (DRAFT) return 'User-agent: *\nDisallow: /\n';
  return `User-agent: *\nAllow: /\n\nSitemap: ${config.domain}/sitemap.xml\n`;
}

function sitemapFile(config) {
  const urls = LANGS.flatMap((l) => PAGES.map((p) => `  <url><loc>${config.domain}${l.paths[p]}</loc><lastmod>${config.updated}</lastmod></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/* ---------- Construcción ---------- */

async function write(path, content) {
  const file = join(OUT, path.replace(/^\//, ''), path.endsWith('/') ? 'index.html' : '');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}

const config = await loadConfig();
await hashAssets();
await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
await cp(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });

for (const c of LANGS) {
  await write(c.paths.home, await homePage(c, config));
  await write(c.paths.privacy, legalPage(c, config, 'privacy'));
  await write(c.paths.terms, legalPage(c, config, 'terms'));
}
await writeFile(join(OUT, '404.html'), notFoundPage(config));
await writeFile(join(OUT, '_headers'), headersFile());
await writeFile(join(OUT, 'robots.txt'), robotsFile(config));
if (!DRAFT) await writeFile(join(OUT, 'sitemap.xml'), sitemapFile(config));

const riot = join(ROOT, 'riot.txt');
if (await exists(riot)) {
  const text = (await readFile(riot, 'utf8')).trim();
  await writeFile(join(OUT, 'riot.txt'), text);
  console.log('riot.txt copiado a la raíz.');
}

console.log(`Web generada en web/dist${DRAFT ? ' (borrador)' : ''}.`);
if (DRAFT && config.problems.length) console.log(`Faltan: ${config.problems.join('; ')}.`);
