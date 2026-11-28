#!/usr/bin/env node
/**
 * Exporta el dibujo de Clona de la app (mobile/src/components/pet/parts.tsx) a SVG estáticos
 * para la web, así la web siempre muestra el mismo arte que la app.
 *
 *   node tools/export-clona.mjs      (desde web/; necesita haber hecho `npm install` en mobile/)
 *
 * Arma el SVG igual que `PetArt` cuando está quieto, con `react-dom/server` y una versión
 * mínima de `react-native-svg` que dibuja etiquetas SVG normales.
 */
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const WEB = join(dirname(fileURLToPath(import.meta.url)), '..');
const MOBILE = join(WEB, '..', 'mobile');
const OUT = join(WEB, 'assets', 'img');
const require = createRequire(join(MOBILE, 'package.json'));
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const VIEWBOX = '-50 -50 300 300';

/**
 * Qué dibujos necesita la web. `stage` sigue el orden de STAGES en lib/pet.ts.
 * Las cinco formas comparten encuadre (el de Ancestral, la más grande) para que se note
 * cómo crece; el ícono encuadra solo el Brote.
 */
const STAGE_BOX = '-8 9 216 216';
const EXPORTS = [
  { file: 'clona-hero.svg', stage: 4, mood: 'feliz', aura: 2 },
  { file: 'clona-brote.svg', stage: 0, mood: 'feliz', aura: 0, viewBox: STAGE_BOX },
  { file: 'clona-aprendiz.svg', stage: 1, mood: 'feliz', aura: 0, viewBox: STAGE_BOX },
  { file: 'clona-escudero.svg', stage: 2, mood: 'feliz', aura: 0, viewBox: STAGE_BOX },
  { file: 'clona-guardian.svg', stage: 3, mood: 'feliz', aura: 0, viewBox: STAGE_BOX },
  { file: 'clona-ancestral.svg', stage: 4, mood: 'feliz', aura: 0, viewBox: STAGE_BOX },
  { file: 'favicon.svg', stage: 0, mood: 'feliz', aura: 0, viewBox: '44 84 110 110' },
];

async function loadParts(tmp) {
  const req = JSON.stringify(join(MOBILE, 'package.json'));
  // react-native-svg en versión web mínima: cada componente es su etiqueta SVG.
  const tags = {
    Svg: 'svg', G: 'g', Path: 'path', Circle: 'circle', Ellipse: 'ellipse', Rect: 'rect', Line: 'line',
    Polygon: 'polygon', Polyline: 'polyline', Defs: 'defs', ClipPath: 'clipPath', Mask: 'mask',
    LinearGradient: 'linearGradient', RadialGradient: 'radialGradient', Stop: 'stop', Text: 'text', TSpan: 'tspan',
  };
  const svgShim = [
    `import { createRequire } from 'node:module';`,
    `const React = createRequire(${req})('react');`,
    `const tag = (name) => (props) => React.createElement(name, props);`,
    ...Object.entries(tags).map(([name, el]) => `export const ${name} = tag('${el}');`),
    `export default Svg;`,
  ].join('\n');
  const jsxShim = [
    `import { createRequire } from 'node:module';`,
    `const rt = createRequire(${req})('react/jsx-runtime');`,
    `export const jsx = rt.jsx, jsxs = rt.jsxs, Fragment = rt.Fragment;`,
  ].join('\n');
  await writeFile(join(tmp, 'svg.mjs'), svgShim);
  await writeFile(join(tmp, 'jsx-runtime.mjs'), jsxShim);

  const source = await readFile(join(MOBILE, 'src', 'components', 'pet', 'parts.tsx'), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const js = outputText
    .replace(/from ['"]react\/jsx-runtime['"]/g, `from ${JSON.stringify(pathToFileURL(join(tmp, 'jsx-runtime.mjs')).href)}`)
    .replace(/from ['"]react-native-svg['"]/g, `from ${JSON.stringify(pathToFileURL(join(tmp, 'svg.mjs')).href)}`);
  const leftover = js.match(/from ['"](?!file:)[^'"]+['"]/);
  if (leftover) throw new Error(`parts.tsx importa algo que este script no conoce: ${leftover[0]}`);
  await writeFile(join(tmp, 'parts.mjs'), js);
  return import(pathToFileURL(join(tmp, 'parts.mjs')).href);
}

/** Igual que la rama «quieto» de PetArt.tsx. */
function clona(P, { stage, mood, aura, viewBox = VIEWBOX }, uid) {
  const h = React.createElement;
  const art = P.STAGE_ART[stage];
  const dim = mood === 'triste' || mood === 'cansado';
  const raised = P.swordRaised(mood);
  const id = (key) => `${key}${uid}`;
  const u = (key) => `url(#${key}${uid})`;
  const wing = art.wings ? h(P.WingShape, { u, wing: art.wings }) : null;
  return h(
    'svg',
    { xmlns: 'http://www.w3.org/2000/svg', viewBox, width: 300, height: 300 },
    h(P.PetDefs, { id, art, dim, aura, stage }),
    h(P.AuraGlow, { u, art, aura, stage }),
    h(P.AuraRays, { art, aura, stage }),
    h(P.Shadow, { u, art }),
    h(
      'g',
      { transform: P.growTransform(art.scale) },
      wing,
      art.wings ? h('g', { transform: P.MIRROR }, h(P.WingShape, { u, wing: art.wings })) : null,
      h(P.BodyLayer, { u, art, mood, emblem: 'brote', renown: 0, dim }),
      h(P.FaceEyes, { mood }),
      h(P.SwordInPlace, { u, art, raised }),
      h(P.ArmLayer, { u, art, raised }),
    ),
    h(P.OrbitItems, { art, aura }),
  );
}

const tmp = await mkdtemp(join(tmpdir(), 'clona-'));
try {
  const P = await loadParts(tmp);
  await mkdir(OUT, { recursive: true });
  for (const item of EXPORTS) {
    const uid = item.file.replace(/\W/g, '');
    const svg = renderToStaticMarkup(clona(P, item, uid));
    await writeFile(join(OUT, item.file), `${svg}\n`);
    console.log(`${item.file}  ${(svg.length / 1024).toFixed(1)} KB`);
  }
} finally {
  await rm(tmp, { recursive: true, force: true });
}
