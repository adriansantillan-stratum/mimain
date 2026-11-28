/**
 * Piezas del dibujo de Clona (SVG, lienzo de 200 × 200). Criatura ORIGINAL de MiMain:
 * no usa ni imita arte de Riot (nada de Poros, yordles, Little Legends ni campeones).
 *
 * Volumen (aspecto 3D): la luz viene de arriba a la izquierda. Cada pieza lleva un degradado
 * redondo (claro arriba, oscuro abajo), un brillo blanco y, el cuerpo, un borde de luz
 * rebotada abajo a la derecha. Todo su equipo es vegetal: alas de hojas y capa de pétalos.
 *
 * Cada función devuelve un grupo listo para una capa. `PetArt` las reparte en capas
 * animadas (alas, cuerpo, ojos, brazo y espada) o las junta en un solo SVG si no anima.
 */
import { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import type { Aura, Emblem, MoodKey } from '@/lib/pet';

export const INK = '#0B1A2A';
const GOLD_LINE = '#E2B45A';

export type Tier = 'wood' | 'iron' | 'steel' | 'gold' | 'astral' | 'storm' | 'eclipse' | 'prism';

export const MATERIAL: Record<Tier, { light: string; dark: string; edge: string }> = {
  wood: { light: '#D9A878', dark: '#8A5A33', edge: '#4A2E16' },
  iron: { light: '#D5DDE5', dark: '#6F7F8F', edge: '#2A3642' },
  steel: { light: '#F1F6FB', dark: '#8094A8', edge: '#24313E' },
  gold: { light: '#FFEFB0', dark: '#C18A2C', edge: '#6A4511' },
  astral: { light: '#E6ECFF', dark: '#4A5FC0', edge: '#18225A' },
  storm: { light: '#EADFFF', dark: '#6A3FC8', edge: '#24104F' },
  eclipse: { light: '#6B6478', dark: '#1A1622', edge: '#050308' },
  prism: { light: '#FFFFFF', dark: '#C7A6FF', edge: '#5E4596' },
};

/** Mezcla dos colores #RRGGBB (t = 0: el primero; t = 1: el segundo). */
export function mix(a: string, b: string, t: number): string {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [rgb(a), rgb(b)];
  return `#${x.map((c, i) => Math.round(c + (y[i] - c) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Piel de Clona: brillo, luz, tono base, sombra y luz rebotada del borde. */
const SKIN = { shine: '#D4FFF3', light: '#8BF2D2', base: '#2FB89B', dark: '#11806B', rim: '#7FE9CC' };
/** Apagada (triste o cansado). */
const SKIN_DIM = { shine: '#E4EFEB', light: '#A9C6BE', base: '#739A91', dark: '#46706A', rim: '#9DBDB4' };

/** Efectos de los materiales mágicos: oro (Ancestral) y las formas Plus. */
type Fx = { glow: string; gem: string; gemEdge: string; trim: string; blade: [string, string] };
const FX: Partial<Record<Tier, Fx>> = {
  gold: { glow: '#9FF3FF', gem: '#3FE0F0', gemEdge: '#0A6F7A', trim: '#FFF6D0', blade: ['#F2FDFF', '#86D3E3'] },
  astral: { glow: '#C9D6FF', gem: '#FFFFFF', gemEdge: '#4A5FC0', trim: '#C9D6FF', blade: ['#F5F8FF', '#8EA2F0'] },
  storm: { glow: '#7DF9FF', gem: '#7DF9FF', gemEdge: '#1B6B8A', trim: '#7DF9FF', blade: ['#F3EBFF', '#9B6BFF'] },
  eclipse: { glow: '#FF7A3D', gem: '#FFB347', gemEdge: '#7A2A0A', trim: '#FF7A3D', blade: ['#7A7286', '#1B1622'] },
  prism: { glow: '#FFD6F5', gem: '#FF7AD9', gemEdge: '#7A1F66', trim: '#A0FFF0', blade: ['#FFFFFF', '#FFC8EE'] },
};

const BLADE_LEN: Record<Tier, number> = {
  wood: 52,
  iron: 64,
  steel: 72,
  gold: 78,
  astral: 80,
  storm: 82,
  eclipse: 84,
  prism: 88,
};
const tipLength = (tier: Tier) => BLADE_LEN[tier] + (tier === 'wood' ? 8 : 11);
/** Escudos claros: el emblema va en oscuro para que se vea. */
const lightShield = (tier: Tier) => tier === 'gold' || tier === 'prism';

/* ---------- Cómo se ve cada etapa ---------- */

type Wing = { fill: [string, string]; stroke: string; scale: number };
type Orbit = 'stars' | 'bolts' | 'moons' | 'gems';

export type StageArt = {
  scale: number;
  leaves: [rotation: number, scale: number][];
  leaf: [base: string, tip: string];
  arms: boolean;
  sword?: Tier;
  helmet?: Tier;
  shield?: 'buckler' | 'heater';
  armor?: Tier;
  cape?: [string, string];
  hem?: string;
  capeStars?: boolean;
  wings?: Wing;
  crest?: boolean;
  halo?: boolean;
  /** Color fijo del aura (formas Plus). Sin él: turquesa, o dorado si el aura es fuerte. */
  aura?: string;
  orbit?: Orbit;
  corona?: boolean;
};

const GREEN: [string, string] = ['#3FA34D', '#A6EC7A'];
const FOUR: [number, number][] = [
  [-40, 0.7],
  [-13, 0.62],
  [13, 0.62],
  [40, 0.7],
];
const FIVE: [number, number][] = [
  [-46, 0.7],
  [-23, 0.64],
  [0, 0.72],
  [23, 0.64],
  [46, 0.7],
];

export const STAGE_ART: StageArt[] = [
  // Brote
  { scale: 0.74, leaves: [[8, 0.75]], leaf: GREEN, arms: false },
  // Aprendiz
  { scale: 0.84, leaves: [[-28, 0.8], [28, 0.8]], leaf: GREEN, arms: true, sword: 'wood' },
  // Escudero
  {
    scale: 0.92,
    leaves: [[-30, 0.6], [30, 0.6]],
    leaf: GREEN,
    arms: true,
    sword: 'iron',
    helmet: 'iron',
    shield: 'buckler',
  },
  // Guardián
  {
    scale: 0.97,
    leaves: [[-34, 0.62], [0, 0.7], [34, 0.62]],
    leaf: GREEN,
    arms: true,
    sword: 'steel',
    helmet: 'steel',
    shield: 'heater',
    armor: 'steel',
    cape: ['#B23A48', '#5C1622'],
  },
  // Ancestral
  {
    scale: 1,
    leaves: FOUR,
    leaf: ['#C18A2C', '#FFEFB0'],
    arms: true,
    sword: 'gold',
    helmet: 'gold',
    shield: 'heater',
    armor: 'gold',
    cape: ['#4A36A0', '#1A1245'],
    wings: { fill: ['#FFF6D0', '#F2C94C'], stroke: '#FFE7A0', scale: 1 },
  },
  // Astral (Plus)
  {
    scale: 1,
    leaves: FOUR,
    leaf: ['#4E64C8', '#E6ECFF'],
    arms: true,
    sword: 'astral',
    helmet: 'astral',
    shield: 'heater',
    armor: 'astral',
    cape: ['#2B3A8C', '#0B0F33'],
    hem: '#C9D6FF',
    capeStars: true,
    wings: { fill: ['#F2F5FF', '#6F86E8'], stroke: '#C9D6FF', scale: 1.06 },
    aura: '#9DB8FF',
    orbit: 'stars',
  },
  // Tormenta (Plus)
  {
    scale: 1,
    leaves: FIVE,
    leaf: ['#6A3FC0', '#7DF9FF'],
    arms: true,
    sword: 'storm',
    helmet: 'storm',
    shield: 'heater',
    armor: 'storm',
    cape: ['#5B2A9E', '#1C0B3A'],
    hem: '#7DF9FF',
    wings: { fill: ['#EDE2FF', '#7A3FE0'], stroke: '#7DF9FF', scale: 1.1 },
    crest: true,
    aura: '#8EF6FF',
    orbit: 'bolts',
  },
  // Eclipse (Plus)
  {
    scale: 1,
    leaves: FIVE,
    leaf: ['#4A1208', '#FF7A3D'],
    arms: true,
    sword: 'eclipse',
    helmet: 'eclipse',
    shield: 'heater',
    armor: 'eclipse',
    cape: ['#2A2030', '#050308'],
    hem: '#FF7A3D',
    // Alas de hojas en brasa (no oscuras): así la forma no recuerda a otros caballeros alados.
    wings: { fill: ['#FFB067', '#6A1A08'], stroke: '#FFD08A', scale: 1.12 },
    aura: '#FF7A3D',
    orbit: 'moons',
    corona: true,
  },
  // Primordial (Plus)
  {
    scale: 1.02,
    leaves: FIVE.map(([r, s]) => [r, s + 0.08] as [number, number]),
    leaf: ['#FF9AD5', '#A0FFF0'],
    arms: true,
    sword: 'prism',
    helmet: 'prism',
    shield: 'heater',
    armor: 'prism',
    cape: ['#FFF4D6', '#9C7BE8'],
    hem: '#A0FFF0',
    wings: { fill: ['#FFFFFF', '#FFB8E8'], stroke: '#A0FFF0', scale: 1.2 },
    halo: true,
    aura: '#FFD1F5',
    orbit: 'gems',
  },
];

/* ---------- Geometría compartida ---------- */

export const BODY =
  'M100 78 C 136 78, 158 106, 158 136 C 158 164, 132 176, 100 176 C 68 176, 42 164, 42 136 C 42 106, 64 78, 100 78 Z';
const LEAF = 'M0 0 C -14 -8 -16 -30 0 -44 C 16 -30 14 -8 0 0 Z';
/** Mitad derecha de la hoja, en sombra: la hoja se ve plegada por el nervio. */
const LEAF_SHADE = 'M0 0 L0 -44 C 16 -30 14 -8 0 0 Z';
/** Reflejo de luz en la mitad izquierda. */
const LEAF_SHINE = 'M-4 -9 C -8 -16 -8.5 -26 -3 -34';
const RIB = 'M0 -3 L0 -34';
const VEINS = 'M0 -4 L0 -38 M0 -14 L-7 -20 M0 -14 L7 -20 M0 -24 L-6 -30 M0 -24 L6 -30';
const HELMET = 'M52 102 C 52 72, 74 60, 100 60 C 126 60, 148 72, 148 102 Z';
const BRIM = 'M46 98 Q100 88 154 98 L154 107 Q100 97 46 107 Z';
const HEATER = 'M-21 -24 L21 -24 Q23 -2 18 10 Q11 24 0 31 Q-11 24 -18 10 Q-23 -2 -21 -24 Z';
const PAULDRON = 'M-14 5 C -14 -8, -7 -13, 0 -13 C 7 -13, 14 -8, 14 5 Q0 0 -14 5 Z';
const LAME = 'M-13 4 Q0 -1 13 4 L12 10 Q0 5 -12 10 Z';
/** Pétalo de la capa: se engancha en (0, 0) y cuelga hacia abajo. */
const PETAL = 'M0 0 C 14 10, 26 46, 18 70 C 12 86, -12 86, -18 70 C -26 46, -14 10, 0 0 Z';
const PETAL_RIB = 'M0 10 L0 70';
/** Capa de pétalos en abanico desde la espalda: [giro, escala], del centro (más lejos) hacia afuera. */
const CAPE_PETALS: [number, number][] = [
  [0, 1.05],
  [-20, 1.12],
  [20, 1.12],
  [-40, 1.25],
  [40, 1.25],
  [-62, 1.28],
  [62, 1.28],
];
const CAPE_PIVOT = { x: 100, y: 104 };
/** Ala izquierda de hojas: [giro, escala], de atrás hacia adelante. La derecha es su espejo. */
const WING_LEAVES: [number, number][] = [
  [-100, 1.15],
  [-22, 1.25],
  [-74, 1.55],
  [-48, 1.7],
];
export const MIRROR = 'translate(200 0) scale(-1 1)';
const STAR = 'M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z';
const GEM = 'M0 -5 L4 0 L0 5 L-4 0 Z';
const BOLT = 'M2 -10 L-5 1 L0 1 L-2 10 L5 -2 L0 -2 Z';
const RAYS = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
const SPARKS: [number, number, number][] = [
  [28, 58, 1],
  [172, 46, 1.2],
  [16, 128, 0.8],
  [186, 118, 0.9],
  [54, 24, 0.7],
  [150, 18, 0.8],
];
const DROP = (x: number, y: number, s = 1) =>
  `M${x} ${y} Q${x - 4 * s} ${y + 8 * s} ${x} ${y + 11 * s} Q${x + 4 * s} ${y + 8 * s} ${x} ${y} Z`;

/** Centro del aura y de lo que orbita. */
export const AURA_CENTER = { x: 100, y: 116 };

/** Puntos de giro (antes de escalar por etapa): hombro, mano, ojos, centro del cuerpo y alas. */
export const PIVOTS = {
  shoulder: { x: 150, y: 132 },
  grip: { x: 163, y: 150 },
  eyes: { x: 100, y: 124 },
  body: { x: 100, y: 130 },
  feet: { x: 100, y: 176 },
  wingL: { x: 68, y: 116 },
  wingR: { x: 132, y: 116 },
};

/** La etapa crece desde los pies: así un punto del dibujo pasa a su lugar en el lienzo. */
export const grown = (p: { x: number; y: number }, scale: number) => ({
  x: 100 + scale * (p.x - 100),
  y: 176 + scale * (p.y - 176),
});
export const growTransform = (scale: number) => `translate(100 176) scale(${scale}) translate(-100 -176)`;

export type Url = (key: string) => string;

/* ---------- Gradientes (cada SVG lleva los suyos) ---------- */

export function auraColor(art: StageArt, aura: Aura): string {
  return art.aura ?? (aura >= 2 ? '#F2C94C' : '#5FE3D6');
}

/** Brillo del aura: sube con el ánimo y la racha (0–3) y con la etapa. */
export function auraStrength(stage: number, aura: Aura): number {
  const byMood = [0, 0.55, 0.8, 1][aura];
  return Math.min(1.05, byMood * (0.55 + 0.06 * stage));
}

type DefsProps = { id: (key: string) => string; art: StageArt; dim: boolean; aura: Aura; stage: number };

export function PetDefs({ id, art, dim, aura, stage }: DefsProps) {
  const skin = dim ? SKIN_DIM : SKIN;
  const metal = MATERIAL[art.armor ?? art.helmet ?? 'iron'];
  const sword = art.sword;
  const fx = sword ? FX[sword] : undefined;
  const blade: [string, string] = fx
    ? fx.blade
    : sword
      ? [MATERIAL[sword].light, MATERIAL[sword].dark]
      : ['#FFFFFF', '#FFFFFF'];
  const glow = auraColor(art, aura);
  const strength = auraStrength(stage, aura);
  return (
    <Defs>
      {/* Cuerpo esférico: brillo arriba a la izquierda, sombra abajo a la derecha */}
      <RadialGradient id={id('body')} cx="38%" cy="30%" r="78%" fx="34%" fy="24%">
        <Stop offset="0" stopColor={skin.shine} />
        <Stop offset="0.38" stopColor={skin.light} />
        <Stop offset="0.82" stopColor={skin.base} />
        <Stop offset="1" stopColor={skin.dark} />
      </RadialGradient>
      {/* Brazos y pies: bolitas de la misma piel */}
      <RadialGradient id={id('limb')} cx="35%" cy="30%" r="80%">
        <Stop offset="0" stopColor={skin.light} />
        <Stop offset="1" stopColor={skin.dark} />
      </RadialGradient>
      <RadialGradient id={id('spec')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
        <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
      </RadialGradient>
      <RadialGradient id={id('cheek')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#FF8CA0" stopOpacity="0.6" />
        <Stop offset="1" stopColor="#FF8CA0" stopOpacity="0" />
      </RadialGradient>
      <RadialGradient id={id('shadow')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor="#000000" stopOpacity="0.5" />
        <Stop offset="0.6" stopColor="#000000" stopOpacity="0.25" />
        <Stop offset="1" stopColor="#000000" stopOpacity="0" />
      </RadialGradient>
      <LinearGradient id={id('leaf')} x1="0" y1="1" x2="0" y2="0">
        <Stop offset="0" stopColor={art.leaf[0]} />
        <Stop offset="1" stopColor={art.leaf[1]} />
      </LinearGradient>
      {/* Metal: cúpula (casco, hombreras, botas), placa pulida (escudo, peto) y banda (ala del casco) */}
      <RadialGradient id={id('dome')} cx="36%" cy="28%" r="85%">
        <Stop offset="0" stopColor={mix(metal.light, '#FFFFFF', 0.6)} />
        <Stop offset="0.3" stopColor={metal.light} />
        <Stop offset="0.78" stopColor={metal.dark} />
        <Stop offset="1" stopColor={mix(metal.dark, metal.edge, 0.6)} />
      </RadialGradient>
      <LinearGradient id={id('plate')} x1="0" y1="0" x2="0.55" y2="1">
        <Stop offset="0" stopColor={mix(metal.light, '#FFFFFF', 0.4)} />
        <Stop offset="0.46" stopColor={mix(metal.light, metal.dark, 0.35)} />
        <Stop offset="0.54" stopColor={metal.dark} />
        <Stop offset="1" stopColor={mix(metal.dark, metal.light, 0.4)} />
      </LinearGradient>
      <LinearGradient id={id('band')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor={metal.light} />
        <Stop offset="0.5" stopColor={metal.dark} />
        <Stop offset="1" stopColor={mix(metal.dark, metal.edge, 0.6)} />
      </LinearGradient>
      <LinearGradient id={id('gold')} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={MATERIAL.gold.light} />
        <Stop offset="1" stopColor={MATERIAL.gold.dark} />
      </LinearGradient>
      <RadialGradient id={id('wood')} cx="38%" cy="32%" r="80%">
        <Stop offset="0" stopColor={mix(MATERIAL.wood.light, '#FFFFFF', 0.3)} />
        <Stop offset="1" stopColor={MATERIAL.wood.dark} />
      </RadialGradient>
      {/* Hoja de la espada biselada: mitad iluminada y mitad en sombra, con el filo al medio */}
      <LinearGradient id={id('blade')} x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0" stopColor={mix(blade[0], '#FFFFFF', 0.25)} />
        <Stop offset="0.48" stopColor={blade[0]} />
        <Stop offset="0.52" stopColor={mix(blade[0], blade[1], 0.75)} />
        <Stop offset="1" stopColor={blade[1]} />
      </LinearGradient>
      {art.cape ? (
        <>
          {/* Pétalo curvo: claro al centro y oscuro en los bordes */}
          <LinearGradient id={id('cape')} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={art.cape[1]} />
            <Stop offset="0.5" stopColor={mix(art.cape[0], '#FFFFFF', 0.12)} />
            <Stop offset="1" stopColor={art.cape[1]} />
          </LinearGradient>
          {/* Sombra donde el pétalo se pega a la espalda */}
          <LinearGradient id={id('capeShade')} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#000000" stopOpacity="0.4" />
            <Stop offset="0.45" stopColor="#000000" stopOpacity="0" />
          </LinearGradient>
        </>
      ) : null}
      {art.wings ? (
        // Hoja del ala: más oscura junto al cuerpo y clara en la punta
        <LinearGradient id={id('wing')} x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor={art.wings.fill[1]} stopOpacity="0.95" />
          <Stop offset="1" stopColor={art.wings.fill[0]} stopOpacity="0.95" />
        </LinearGradient>
      ) : null}
      <RadialGradient id={id('aura')} cx="50%" cy="50%" r="50%">
        <Stop offset="0" stopColor={glow} stopOpacity={0.62 * strength} />
        <Stop offset="0.55" stopColor={glow} stopOpacity={0.3 * strength} />
        <Stop offset="1" stopColor={glow} stopOpacity="0" />
      </RadialGradient>
      <ClipPath id={id('clip')}>
        <Path d={BODY} />
      </ClipPath>
    </Defs>
  );
}

/* ---------- Aura, rayos y órbita (coordenadas del lienzo, sin escalar) ---------- */

export function AuraGlow({ u, art, aura, stage }: { u: Url; art: StageArt; aura: Aura; stage: number }) {
  if (aura === 0) return null;
  const strength = auraStrength(stage, aura);
  const color = auraColor(art, aura);
  const r = 80 + stage * 2.5;
  const { x, y } = AURA_CENTER;
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={u('aura')} />
      {art.corona ? (
        <G>
          <Circle cx={x} cy={y} r={56} fill="none" stroke={color} strokeOpacity={0.18 * strength} strokeWidth={16} />
          <Circle cx={x} cy={y} r={56} fill="none" stroke={color} strokeOpacity={0.45 * strength} strokeWidth={5} />
          <Circle cx={x} cy={y} r={50} fill="#05030A" fillOpacity={0.55} />
        </G>
      ) : null}
      {stage >= 5 && !art.corona ? (
        <Circle
          cx={x}
          cy={y}
          r={r * 0.82}
          fill="none"
          stroke={color}
          strokeOpacity={0.4 * strength}
          strokeWidth={1.6}
          strokeDasharray="2 7"
        />
      ) : null}
      {aura === 3
        ? SPARKS.map(([sx, sy, s]) => (
            <Path key={`${sx}-${sy}`} d={STAR} transform={`translate(${sx} ${sy}) scale(${s})`} fill="#FFF6D0" />
          ))
        : null}
    </G>
  );
}

/** Rayos: aparecen con aura fuerte o desde el Guardián, y se alargan con la etapa. */
export function hasRays(stage: number, aura: Aura): boolean {
  return aura > 0 && (aura >= 2 || stage >= 3);
}

export function AuraRays({ art, aura, stage }: { art: StageArt; aura: Aura; stage: number }) {
  if (!hasRays(stage, aura)) return null;
  const color = auraColor(art, aura);
  const strength = auraStrength(stage, aura);
  const outer = 84 + stage * 3.5;
  const { x, y } = AURA_CENTER;
  return (
    <G>
      {RAYS.map((deg) => (
        <Path
          key={deg}
          d={`M-5 -46 L0 ${-outer} L5 -46 Z`}
          fill={color}
          fillOpacity={(0.14 + 0.025 * stage) * strength}
          transform={`translate(${x} ${y}) rotate(${deg})`}
        />
      ))}
    </G>
  );
}

/** Lo que orbita a las formas Plus: estrellas, rayos, lunas o gemas. */
export function OrbitItems({ art, aura }: { art: StageArt; aura: Aura }) {
  if (!art.orbit || aura === 0) return null;
  const { x, y } = AURA_CENTER;
  const count = art.orbit === 'gems' ? 6 : art.orbit === 'stars' ? 5 : 3;
  const radius = 88;
  return (
    <G>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const px = x + Math.cos(a) * radius;
        const py = y + Math.sin(a) * radius * 0.9;
        const at = `translate(${px.toFixed(1)} ${py.toFixed(1)})`;
        switch (art.orbit) {
          case 'stars':
            return <Path key={i} d={STAR} transform={`${at} scale(${i % 2 ? 0.9 : 1.3})`} fill="#F5F8FF" />;
          case 'bolts':
            return (
              <Path key={i} d={BOLT} transform={`${at} rotate(${i * 40})`} fill="#7DF9FF" stroke="#E9FFFF" strokeWidth={0.8} />
            );
          case 'moons':
            return (
              <G key={i} transform={at}>
                <Circle r={6.5} fill="#120C18" stroke="#FF7A3D" strokeWidth={1.6} />
                <Circle cx={2.2} cy={-1.5} r={5.2} fill="#2A2030" />
              </G>
            );
          default:
            return (
              <Path
                key={i}
                d={GEM}
                transform={`${at} scale(1.4)`}
                fill={['#FF7AD9', '#A0FFF0', '#FFE58A'][i % 3]}
                stroke="#FFFFFF"
                strokeWidth={0.8}
              />
            );
        }
      })}
    </G>
  );
}

/** Sombra suave en el suelo (difusa en los bordes). */
export function Shadow({ u, art }: { u: Url; art: StageArt }) {
  return <Ellipse cx={100} cy={184} rx={56 * art.scale} ry={9} fill={u('shadow')} />;
}

/* ---------- Alas de hojas ---------- */

/** Ala izquierda: un abanico de hojas que sale del costado (la derecha va dentro de `MIRROR`). */
export function WingShape({ u, wing }: { u: Url; wing: Wing }) {
  const { x, y } = PIVOTS.wingL;
  return (
    <G transform={`translate(${x} ${y}) scale(${wing.scale})`}>
      {WING_LEAVES.map(([deg, sc]) => (
        <G key={deg} transform={`rotate(${deg}) scale(${sc})`}>
          <Path d={LEAF} fill={u('wing')} stroke={wing.stroke} strokeOpacity={0.85} strokeWidth={1.1} />
          <Path d={LEAF_SHADE} fill="#000000" fillOpacity={0.14} />
          <Path d={LEAF_SHINE} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={1.8} strokeLinecap="round" fill="none" />
          <Path d={VEINS} stroke={wing.stroke} strokeOpacity={0.55} strokeWidth={1} fill="none" />
        </G>
      ))}
    </G>
  );
}

/* ---------- Capa de pétalos ---------- */

function PetalCape({ u, art }: { u: Url; art: StageArt }) {
  if (!art.cape) return null;
  const edge = art.hem ?? mix(art.cape[0], '#FFFFFF', 0.45);
  return (
    <G transform={`translate(${CAPE_PIVOT.x} ${CAPE_PIVOT.y})`}>
      {CAPE_PETALS.map(([deg, sc]) => {
        // Los del centro quedan más lejos (detrás del cuerpo): más oscuros.
        const far = Math.abs(deg) <= 20 ? 0.28 : Math.abs(deg) <= 40 ? 0.12 : 0;
        return (
          <G key={deg} transform={`rotate(${deg}) scale(${sc})`}>
            <Path d={PETAL} fill={u('cape')} stroke={edge} strokeOpacity={0.85} strokeWidth={1.3} />
            <Path d={PETAL} fill={u('capeShade')} />
            <Path d={PETAL_RIB} stroke={edge} strokeOpacity={0.35} strokeWidth={1.2} />
            {far ? <Path d={PETAL} fill="#000000" fillOpacity={far} /> : null}
            {art.capeStars && Math.abs(deg) >= 40 ? (
              <Path d={STAR} transform="translate(0 60) scale(0.5)" fill="#E6ECFF" />
            ) : null}
          </G>
        );
      })}
    </G>
  );
}

/* ---------- Espada, escudo, casco y hombreras ---------- */

/** Espada con la empuñadura en (0, 0) y la hoja hacia arriba. */
function SwordShape({ tier, u }: { tier: Tier; u: Url }) {
  const L = BLADE_LEN[tier];
  const wood = tier === 'wood';
  const fx = FX[tier];
  const w = wood ? 4.5 : 5;
  const blade = wood
    ? `M${-w} -11 L${-w} ${-L} Q0 ${-L - 8} ${w} ${-L} L${w} -11 Z`
    : `M${-w} -11 L${-w} ${-L} L0 ${-L - 11} L${w} ${-L} L${w} -11 Z`;
  const fancy = !wood && tier !== 'iron';
  const guardFill = tier === 'steel' || tier === 'gold' ? u('gold') : fx ? fx.trim : MATERIAL.iron.dark;
  const guardEdge = MATERIAL[tier === 'steel' ? 'gold' : tier].edge;
  const pommel = MATERIAL[wood ? 'wood' : tier === 'iron' ? 'iron' : tier === 'steel' ? 'gold' : tier];
  return (
    <G>
      {fx ? <Path d={blade} fill="none" stroke={fx.glow} strokeOpacity={0.45} strokeWidth={7} strokeLinejoin="round" /> : null}
      <Path d={blade} fill={u('blade')} stroke={MATERIAL[tier].edge} strokeWidth={1.4} strokeLinejoin="round" />
      <Path
        d={`M${wood ? -1.5 : 0} -15 L${wood ? -1.5 : 0} ${-L + 2}`}
        stroke={wood ? 'rgba(255,255,255,0.25)' : tier === 'eclipse' ? 'rgba(255,122,61,0.8)' : 'rgba(255,255,255,0.75)'}
        strokeWidth={1.4}
      />
      {fx
        ? [24, 38, 52, ...(L > 80 ? [66] : [])].map((y) => (
            <Path key={y} d={`M0 ${-y - 3} L2.2 ${-y} L0 ${-y + 3} L-2.2 ${-y} Z`} fill={fx.gem} />
          ))
        : null}
      {fancy ? (
        <Path
          d="M-17 -12 Q-10 -17 0 -14 Q10 -17 17 -12 L15 -7 Q0 -10 -15 -7 Z"
          fill={guardFill}
          stroke={guardEdge}
          strokeWidth={1.2}
        />
      ) : (
        <Path d="M-12 -13 L12 -13 L12 -7 L-12 -7 Z" fill={MATERIAL[wood ? 'wood' : 'iron'].dark} stroke={MATERIAL[wood ? 'wood' : 'iron'].edge} strokeWidth={1.2} />
      )}
      {fx ? <Circle cx={0} cy={-10.5} r={2.2} fill={fx.gem} /> : null}
      <Path d="M-2.8 -7 L2.8 -7 L2.8 8 L-2.8 8 Z" fill={wood ? '#5A3A1E' : '#3B2A1E'} />
      <Circle cx={0} cy={10.5} r={3.6} fill={pommel.dark} stroke={pommel.edge} strokeWidth={1} />
      <Circle cx={-1.2} cy={9.3} r={1.2} fill="#FFFFFF" fillOpacity={0.7} />
    </G>
  );
}

/** ¿Lleva la espada en alto? Solo si está feliz o tranquilo; si no, la clava en el suelo. */
export const swordRaised = (mood: MoodKey) => mood === 'feliz' || mood === 'tranquilo';

/** La espada en su sitio: en la mano (en alto) o clavada en el suelo. */
export function SwordInPlace({ u, art, raised }: { u: Url; art: StageArt; raised: boolean }) {
  if (!art.sword) return null;
  const { x, y } = PIVOTS.grip;
  return (
    <G transform={raised ? `translate(${x} ${y}) rotate(22)` : `translate(180 ${186 - tipLength(art.sword)}) rotate(180)`}>
      <SwordShape tier={art.sword} u={u} />
    </G>
  );
}

function EmblemMark({ emblem, onLight }: { emblem: Emblem; onLight: boolean }) {
  switch (emblem) {
    case 'batalla': {
      const c = onLight ? '#2A1F5C' : '#F0D58A';
      return (
        <G>
          <Path d="M-9 9 L8 -8 M9 9 L-8 -8" stroke={c} strokeWidth={3} strokeLinecap="round" />
          <Path d="M-8 2 L-2 8 M2 8 L8 2" stroke={c} strokeWidth={2.4} strokeLinecap="round" />
        </G>
      );
    }
    case 'salvavidas':
      return <Path d="M0 9 C -13 0 -10 -12 0 -5 C 10 -12 13 0 0 9 Z" fill="#E84057" stroke="#7A1424" strokeWidth={1} />;
    case 'sanador':
      return (
        <Path d="M-3 -10 H3 V-3 H10 V3 H3 V10 H-3 V3 H-10 V-3 H-3 Z" fill="#2FBF71" stroke="#0E5A32" strokeWidth={1} />
      );
    case 'vigia':
      return (
        <G>
          <Path d="M-12 0 Q0 -10 12 0 Q0 10 -12 0 Z" fill="#E9FFFD" stroke="#0A6F66" strokeWidth={1.5} />
          <Circle cx={0} cy={0} r={4} fill="#0AC8B9" />
          <Circle cx={0} cy={0} r={1.6} fill={INK} />
        </G>
      );
    case 'brote':
      return (
        <G>
          <Path d="M0 9 C -9 3 -10 -8 0 -13 C 10 -8 9 3 0 9 Z" fill="#5CC46A" stroke="#2E7A3A" strokeWidth={1} />
          <Path d="M0 7 L0 -9" stroke="rgba(0,0,0,0.25)" strokeWidth={1.2} />
        </G>
      );
  }
}

/** Escudo centrado en (0, 0). */
function ShieldShape({ kind, tier, emblem, u }: { kind: 'buckler' | 'heater'; tier: Tier; emblem: Emblem; u: Url }) {
  if (kind === 'buckler') {
    return (
      <G>
        <Circle cx={0} cy={0} r={18} fill={u('wood')} stroke={u('band')} strokeWidth={3.5} />
        <Circle cx={0} cy={0} r={19.8} fill="none" stroke={MATERIAL.iron.edge} strokeWidth={1} />
        <Ellipse cx={-7} cy={-8} rx={6} ry={3.5} fill={u('spec')} transform="rotate(-35 -7 -8)" />
        {[45, 135, 225, 315].map((deg) => (
          <Circle key={deg} cx={0} cy={-14.5} r={1.5} fill={MATERIAL.iron.light} transform={`rotate(${deg})`} />
        ))}
        <G transform="scale(0.72)">
          <EmblemMark emblem={emblem} onLight={false} />
        </G>
      </G>
    );
  }
  const m = MATERIAL[tier];
  return (
    <G>
      <Path d={HEATER} fill={u('plate')} stroke={m.edge} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={HEATER} transform="scale(0.8)" fill="none" stroke={FX[tier]?.trim ?? GOLD_LINE} strokeWidth={2.2} />
      <Path d="M-15 -20 Q-16 -4 -11 6" stroke="rgba(255,255,255,0.5)" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <G transform="translate(0 1) scale(0.9)">
        <EmblemMark emblem={emblem} onLight={lightShield(tier)} />
      </G>
    </G>
  );
}

function HelmetShape({ tier, crest, u }: { tier: Tier; crest?: boolean; u: Url }) {
  const m = MATERIAL[tier];
  const fx = FX[tier];
  return (
    <G>
      {crest ? (
        <Path d="M100 30 L91 52 L99 51 L94 66 L109 44 L101 45 L106 30 Z" fill="#7DF9FF" stroke="#E9FFFF" strokeWidth={1} />
      ) : null}
      <Path d={HELMET} fill={u('dome')} stroke={m.edge} strokeWidth={1.6} />
      <Path d="M64 92 C 64 78, 76 68, 90 66" stroke="rgba(255,255,255,0.6)" strokeWidth={3} strokeLinecap="round" fill="none" />
      <Ellipse cx={84} cy={70} rx={4} ry={2.2} fill="#FFFFFF" fillOpacity={0.85} transform="rotate(-20 84 70)" />
      {tier === 'iron' ? (
        <Path d="M100 62 L100 97" stroke={m.edge} strokeOpacity={0.5} strokeWidth={2} />
      ) : (
        <Path
          d="M96 61 L104 61 L104 98 L96 98 Z"
          fill={tier === 'steel' || tier === 'gold' ? u('gold') : fx?.trim ?? GOLD_LINE}
          stroke={MATERIAL.gold.edge}
          strokeWidth={1}
        />
      )}
      <Path d={BRIM} fill={u('band')} stroke={m.edge} strokeWidth={1.4} strokeLinejoin="round" />
      {(
        [
          [60, 101],
          [80, 98.5],
          [120, 98.5],
          [140, 101],
        ] as const
      ).map(([x, y]) => (
        <Circle key={x} cx={x} cy={y} r={1.8} fill={m.light} />
      ))}
      {fx ? <Path d="M100 72 L105 79 L100 86 L95 79 Z" fill={fx.gem} stroke={fx.gemEdge} strokeWidth={1} /> : null}
    </G>
  );
}

function PauldronShape({ tier, u, side }: { tier: Tier; u: Url; side: 'left' | 'right' }) {
  const m = MATERIAL[tier];
  return (
    <G transform={side === 'left' ? 'translate(46 126) rotate(-30)' : 'translate(154 126) rotate(30)'}>
      <Path d={LAME} fill={m.dark} stroke={m.edge} strokeWidth={1.2} />
      <Path d={PAULDRON} fill={u('dome')} stroke={m.edge} strokeWidth={1.4} />
      <Path d="M-14 5 Q0 0 14 5" stroke={FX[tier]?.trim ?? GOLD_LINE} strokeWidth={2} fill="none" />
    </G>
  );
}

/* ---------- Cara (los ojos abiertos van en su propia capa para parpadear) ---------- */

/** Ánimos con los ojos abiertos: son los que parpadean. */
export const canBlink = (mood: MoodKey) => mood === 'tranquilo' || mood === 'decaido' || mood === 'triste';

const STROKE = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' };

function eye(cx: number, cy: number, ry = 10) {
  return (
    <G key={cx}>
      <Ellipse cx={cx} cy={cy} rx={8} ry={ry} fill={INK} />
      <Circle cx={cx + 2.5} cy={cy - ry * 0.35} r={2.6} fill="#FFFFFF" />
      <Circle cx={cx - 2.4} cy={cy + ry * 0.38} r={1.2} fill="#FFFFFF" fillOpacity={0.6} />
    </G>
  );
}

export function FaceEyes({ mood }: { mood: MoodKey }) {
  switch (mood) {
    case 'tranquilo':
      return <G>{[eye(82, 124), eye(118, 124)]}</G>;
    case 'decaido':
      return <G>{[eye(82, 126, 7), eye(118, 126, 7)]}</G>;
    case 'triste':
      return <G>{[eye(82, 125), eye(118, 125)]}</G>;
    default:
      return null;
  }
}

/** El resto de la cara: boca, cejas, mejillas, lágrimas y ojos cerrados. */
export function FaceRest({ mood, u }: { mood: MoodKey; u: Url }) {
  const cheeks = (
    <G>
      <Ellipse cx={70} cy={140} rx={10} ry={6.5} fill={u('cheek')} />
      <Ellipse cx={130} cy={140} rx={10} ry={6.5} fill={u('cheek')} />
    </G>
  );
  switch (mood) {
    case 'feliz':
      return (
        <G>
          <Path d="M74 126 Q82 115 90 126" {...STROKE} />
          <Path d="M110 126 Q118 115 126 126" {...STROKE} />
          <Path d="M89 139 Q100 157 111 139 Z" fill={INK} />
          {cheeks}
        </G>
      );
    case 'tranquilo':
      return (
        <G>
          <Path d="M92 142 Q100 150 108 142" {...STROKE} strokeWidth={3.5} />
          {cheeks}
        </G>
      );
    case 'decaido':
      return (
        <G>
          <Path d="M73 114 L90 114" {...STROKE} strokeWidth={3} />
          <Path d="M110 114 L127 114" {...STROKE} strokeWidth={3} />
          <Path d="M93 146 L107 146" {...STROKE} strokeWidth={3.5} />
        </G>
      );
    case 'triste':
      return (
        <G>
          <Path d="M72 112 L89 106" {...STROKE} strokeWidth={3} />
          <Path d="M111 106 L128 112" {...STROKE} strokeWidth={3} />
          <Path d="M92 149 Q100 140 108 149" {...STROKE} strokeWidth={3.5} />
          <Path d={DROP(131, 132)} fill="#7FD4FF" />
        </G>
      );
    case 'cansado':
      return (
        <G>
          <Path d="M74 123 L90 123" {...STROKE} />
          <Path d="M110 123 L126 123" {...STROKE} />
          <Path d="M76 127 Q82 131 88 127" {...STROKE} strokeWidth={2.5} />
          <Path d="M112 127 Q118 131 124 127" {...STROKE} strokeWidth={2.5} />
          <Path d="M90 146 Q95 141 100 146 Q105 151 110 146" {...STROKE} strokeWidth={3} />
          <Path d={DROP(146, 112, 1.3)} fill="#7FD4FF" />
        </G>
      );
    case 'dormido':
      return (
        <G>
          <Path d="M74 125 Q82 131 90 125" {...STROKE} strokeWidth={3.5} />
          <Path d="M110 125 Q118 131 126 125" {...STROKE} strokeWidth={3.5} />
          <Ellipse cx={100} cy={146} rx={3.5} ry={3} fill={INK} />
        </G>
      );
  }
}

/* ---------- Capas del cuerpo (coordenadas antes de escalar por etapa) ---------- */

type BodyProps = { u: Url; art: StageArt; mood: MoodKey; emblem: Emblem; renown: number; dim: boolean };

/** Todo lo que se mueve junto con el cuerpo, salvo alas, ojos, brazo derecho y espada. */
export function BodyLayer({ u, art, mood, emblem, renown, dim }: BodyProps) {
  const skin = dim ? SKIN_DIM : SKIN;
  const metal = MATERIAL[art.armor ?? art.helmet ?? 'iron'];
  const leafY = art.helmet ? 64 : 86;
  const fx = art.armor ? FX[art.armor] : undefined;
  return (
    <G>
      <PetalCape u={u} art={art} />

      {/* Pies (botas si lleva armadura) */}
      <Ellipse cx={80} cy={174} rx={14} ry={7} fill={art.armor ? u('dome') : u('limb')} />
      <Ellipse cx={120} cy={174} rx={14} ry={7} fill={art.armor ? u('dome') : u('limb')} />

      {/* Cuerpo: debajo, un borde de luz rebotada; encima, la esfera corrida hacia la luz */}
      <Path d={BODY} fill={skin.rim} />
      <G clipPath={u('clip')}>
        <Path d={BODY} transform="translate(-2.5 -3)" fill={u('body')} />
        {art.helmet ? <Ellipse cx={100} cy={110} rx={60} ry={11} fill={u('shadow')} /> : null}
      </G>
      <Ellipse cx={76} cy={102} rx={24} ry={14} fill={u('spec')} transform="rotate(-28 76 102)" />
      <Ellipse cx={71} cy={97} rx={5.5} ry={3} fill="#FFFFFF" fillOpacity={0.85} transform="rotate(-28 71 97)" />

      {art.armor ? (
        <G clipPath={u('clip')}>
          <Path d="M30 158 Q100 148 170 158 L170 190 L30 190 Z" fill={u('plate')} />
          <Path d="M44 167 Q100 158 156 167" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={2} fill="none" />
          <Path d="M30 158 Q100 148 170 158" stroke={fx?.trim ?? GOLD_LINE} strokeWidth={3.5} fill="none" />
          <Path d="M30 170 Q100 160 170 170" stroke={metal.edge} strokeOpacity={0.35} strokeWidth={1.5} fill="none" />
          {fx ? (
            <Path d="M100 156 L106 163 L100 170 L94 163 Z" fill={fx.gem} stroke={fx.gemEdge} strokeWidth={1} />
          ) : (
            <Circle cx={100} cy={162} r={3.5} fill={GOLD_LINE} />
          )}
        </G>
      ) : null}

      <FaceRest mood={mood} u={u} />
      {art.helmet ? <HelmetShape tier={art.helmet} crest={art.crest} u={u} /> : null}

      {/* Hojas: su seña de identidad (salen por el casco y cambian de color con la forma) */}
      {art.leaves.map(([deg, sc]) => (
        <G key={deg} transform={`translate(100 ${leafY}) rotate(${deg}) scale(${sc})`}>
          <Path d={LEAF} fill={u('leaf')} />
          <Path d={LEAF_SHADE} fill="#000000" fillOpacity={0.16} />
          <Path d={LEAF_SHINE} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={2} strokeLinecap="round" fill="none" />
          <Path d={RIB} stroke="#000000" strokeOpacity={0.2} strokeWidth={1.6} />
        </G>
      ))}

      {art.halo ? (
        <G>
          <Ellipse cx={100} cy={26} rx={30} ry={8} fill="none" stroke="#FFF6D0" strokeOpacity={0.5} strokeWidth={7} />
          <Ellipse cx={100} cy={26} rx={30} ry={8} fill="none" stroke="#A0FFF0" strokeWidth={2.5} />
        </G>
      ) : null}
      {/* Hojas doradas de renombre: una cada 10 niveles desde el 50, en corona sobre la cabeza */}
      {renown > 0
        ? Array.from({ length: renown }, (_, i) => {
            const offset = i - (renown - 1) / 2;
            const x = 100 + offset * 14;
            const y = (art.halo ? 14 : 26) + Math.abs(offset) * 3;
            return (
              <Path
                key={i}
                d={LEAF}
                transform={`translate(${x} ${y}) rotate(${offset * 18}) scale(0.3)`}
                fill="#FFE58A"
                stroke="#C18A2C"
                strokeWidth={2.5}
              />
            );
          })
        : null}

      {/* Brazo izquierdo, hombrera y escudo */}
      {art.arms ? <Ellipse cx={0} cy={0} rx={9} ry={14} fill={u('limb')} transform="translate(46 142) rotate(-24)" /> : null}
      {art.armor ? <PauldronShape tier={art.armor} u={u} side="left" /> : null}
      {art.shield ? (
        <G transform={art.shield === 'buckler' ? 'translate(44 152)' : 'translate(45 150) rotate(-6)'}>
          <ShieldShape kind={art.shield} tier={art.armor ?? 'iron'} emblem={emblem} u={u} />
        </G>
      ) : null}

      {mood === 'dormido' ? (
        <G>
          <SvgText x={132} y={86} fill="#C9D6FF" fontSize={16} fontWeight="bold">
            z
          </SvgText>
          <SvgText x={146} y={66} fill="#C9D6FF" fontSize={22} fontWeight="bold">
            z
          </SvgText>
        </G>
      ) : null}
    </G>
  );
}

/** Brazo derecho y su hombrera (la espada va en su propia capa, debajo de la mano). */
export function ArmLayer({ u, art, raised }: { u: Url; art: StageArt; raised: boolean }) {
  if (!art.arms) return null;
  return (
    <G>
      <Ellipse
        cx={0}
        cy={0}
        rx={9}
        ry={14}
        fill={u('limb')}
        transform={raised && art.sword ? 'translate(160 142) rotate(-25)' : 'translate(154 142) rotate(24)'}
      />
      {art.armor ? <PauldronShape tier={art.armor} u={u} side="right" /> : null}
    </G>
  );
}
