/**
 * Mimo: criatura ORIGINAL de MiMain, un espíritu-brote que se vuelve guardián.
 * No usa ni imita arte de Riot (nada de Poros, yordles, Little Legends ni campeones).
 *
 * - Etapa (sale del nivel, nunca baja): Brote → Aprendiz (espada de madera) → Escudero
 *   (casco, escudo y hierro) → Guardián (armadura, capa y acero) → Ancestral (oro, runas
 *   y alas de luz).
 * - Ánimo: la cara y la postura (espada en alto, o clavada en el suelo si está mal o cansado).
 * - Aura 0–3: el «poder» del momento. Emblema del escudo: el gesto de equipo que más repites.
 */
import { useEffect, useId, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { AURA_COPY, MOOD_COPY, STAGES, type Aura, type Emblem, type MoodKey } from '@/lib/pet';

const INK = '#0B1A2A';
const NATIVE = Platform.OS !== 'web';
const GOLD_LINE = '#E2B45A';
const RUNE = '#3FE0F0';
const RUNE_EDGE = '#0A6F7A';

type Tier = 'wood' | 'iron' | 'steel' | 'gold';
const MATERIAL: Record<Tier, { light: string; dark: string; edge: string }> = {
  wood: { light: '#D9A878', dark: '#8A5A33', edge: '#4A2E16' },
  iron: { light: '#D5DDE5', dark: '#6F7F8F', edge: '#2A3642' },
  steel: { light: '#F1F6FB', dark: '#8094A8', edge: '#24313E' },
  gold: { light: '#FFEFB0', dark: '#C18A2C', edge: '#6A4511' },
};

/* ---------- Formas (coordenadas del cuerpo, lienzo de 200 × 200) ---------- */

const BODY = 'M100 78 C 136 78, 158 106, 158 136 C 158 164, 132 176, 100 176 C 68 176, 42 164, 42 136 C 42 106, 64 78, 100 78 Z';
const LEAF = 'M0 0 C -14 -8 -16 -30 0 -44 C 16 -30 14 -8 0 0 Z';
const RIB = 'M0 -3 L0 -34';
const HELMET = 'M52 102 C 52 72, 74 60, 100 60 C 126 60, 148 72, 148 102 Z';
const BRIM = 'M46 98 Q100 88 154 98 L154 107 Q100 97 46 107 Z';
const HEATER = 'M-21 -24 L21 -24 Q23 -2 18 10 Q11 24 0 31 Q-11 24 -18 10 Q-23 -2 -21 -24 Z';
const PAULDRON = 'M-14 5 C -14 -8, -7 -13, 0 -13 C 7 -13, 14 -8, 14 5 Q0 0 -14 5 Z';
const LAME = 'M-13 4 Q0 -1 13 4 L12 10 Q0 5 -12 10 Z';
/** Capa abierta hacia los lados, con el borde ondulado (se ve por fuera del cuerpo). */
const CAPE =
  'M60 108 C 36 130, 20 158, 12 184 Q32 178 52 186 Q76 178 100 188 Q124 178 148 186 Q168 178 188 184 C 180 158, 164 130, 140 108 Z';
const HEM = 'M12 184 Q32 178 52 186 Q76 178 100 188 Q124 178 148 186 Q168 178 188 184';
/** Ala de luz que sale del costado con tres plumas hacia afuera (la derecha es su espejo). */
const WING =
  'M68 116 C 50 92, 28 72, 4 62 C 12 76, 16 84, 24 92 C 12 94, 4 100, 0 110 C 14 110, 24 112, 32 116 C 22 122, 16 130, 14 140 C 30 136, 46 136, 62 140 Z';
const FEATHERS = 'M60 112 C 44 100, 30 92, 22 92 M58 124 C 46 118, 38 116, 32 116';
const MIRROR = 'translate(200 0) scale(-1 1)';
const STAR = 'M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z';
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

type StageArt = {
  scale: number;
  leaves: [rotation: number, scale: number][];
  arms: boolean;
  sword?: Tier;
  helmet?: Tier;
  shield?: 'buckler' | 'heater';
  armor?: Tier;
  cape?: [string, string];
  wings?: boolean;
};

const STAGE_ART: StageArt[] = [
  { scale: 0.74, leaves: [[8, 0.75]], arms: false },
  { scale: 0.84, leaves: [[-28, 0.8], [28, 0.8]], arms: true, sword: 'wood' },
  { scale: 0.92, leaves: [[-30, 0.6], [30, 0.6]], arms: true, sword: 'iron', helmet: 'iron', shield: 'buckler' },
  {
    scale: 0.97,
    leaves: [[-34, 0.62], [0, 0.7], [34, 0.62]],
    arms: true,
    sword: 'steel',
    helmet: 'steel',
    shield: 'heater',
    armor: 'steel',
    cape: ['#B23A48', '#5C1622'],
  },
  {
    scale: 1,
    leaves: [[-40, 0.7], [-13, 0.62], [13, 0.62], [40, 0.7]],
    arms: true,
    sword: 'gold',
    helmet: 'gold',
    shield: 'heater',
    armor: 'gold',
    cape: ['#4A36A0', '#1A1245'],
    wings: true,
  },
];

const BLADE_LEN: Record<Tier, number> = { wood: 52, iron: 64, steel: 72, gold: 78 };
const tipLength = (tier: Tier) => BLADE_LEN[tier] + (tier === 'wood' ? 8 : 11);

type Url = (key: string) => string;

/* ---------- Piezas ---------- */

/** Espada con la empuñadura en (0, 0) y la hoja hacia arriba. */
function Sword({ tier, u }: { tier: Tier; u: Url }) {
  const L = BLADE_LEN[tier];
  const wood = tier === 'wood';
  const w = wood ? 4.5 : 5;
  const blade = wood
    ? `M${-w} -11 L${-w} ${-L} Q0 ${-L - 8} ${w} ${-L} L${w} -11 Z`
    : `M${-w} -11 L${-w} ${-L} L0 ${-L - 11} L${w} ${-L} L${w} -11 Z`;
  const guard: Tier = wood ? 'wood' : tier === 'iron' ? 'iron' : 'gold';
  const g = MATERIAL[guard];
  return (
    <G>
      {tier === 'gold' ? (
        <Path d={blade} fill="none" stroke="#9FF3FF" strokeOpacity={0.45} strokeWidth={7} strokeLinejoin="round" />
      ) : null}
      <Path d={blade} fill={u('blade')} stroke={MATERIAL[tier].edge} strokeWidth={1.4} strokeLinejoin="round" />
      <Path
        d={`M${wood ? -1.5 : 0} -15 L${wood ? -1.5 : 0} ${-L + 2}`}
        stroke={wood ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.75)'}
        strokeWidth={1.4}
      />
      {tier === 'gold'
        ? [24, 38, 52].map((y) => (
            <Path key={y} d={`M0 ${-y - 3} L2.2 ${-y} L0 ${-y + 3} L-2.2 ${-y} Z`} fill={RUNE} />
          ))
        : null}
      {guard === 'gold' ? (
        <Path
          d="M-17 -12 Q-10 -17 0 -14 Q10 -17 17 -12 L15 -7 Q0 -10 -15 -7 Z"
          fill={u('gold')}
          stroke={g.edge}
          strokeWidth={1.2}
        />
      ) : (
        <Path d="M-12 -13 L12 -13 L12 -7 L-12 -7 Z" fill={g.dark} stroke={g.edge} strokeWidth={1.2} />
      )}
      {tier === 'gold' ? <Circle cx={0} cy={-10.5} r={2.2} fill={RUNE} /> : null}
      <Path d="M-2.8 -7 L2.8 -7 L2.8 8 L-2.8 8 Z" fill={wood ? '#5A3A1E' : '#3B2A1E'} />
      <Circle cx={0} cy={10.5} r={3.6} fill={g.dark} stroke={g.edge} strokeWidth={1} />
    </G>
  );
}

function EmblemMark({ emblem, onGold }: { emblem: Emblem; onGold: boolean }) {
  switch (emblem) {
    case 'batalla': {
      const c = onGold ? '#2A1F5C' : '#F0D58A';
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
        <Path
          d="M-3 -10 H3 V-3 H10 V3 H3 V10 H-3 V3 H-10 V-3 H-3 Z"
          fill="#2FBF71"
          stroke="#0E5A32"
          strokeWidth={1}
        />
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
function Shield({ kind, tier, emblem, u }: { kind: 'buckler' | 'heater'; tier: Tier; emblem: Emblem; u: Url }) {
  if (kind === 'buckler') {
    return (
      <G>
        <Circle cx={0} cy={0} r={18} fill={u('wood')} stroke={MATERIAL.iron.dark} strokeWidth={3.5} />
        <Circle cx={0} cy={0} r={19.8} fill="none" stroke={MATERIAL.iron.edge} strokeWidth={1} />
        {[45, 135, 225, 315].map((deg) => (
          <Circle key={deg} cx={0} cy={-14.5} r={1.5} fill={MATERIAL.iron.light} transform={`rotate(${deg})`} />
        ))}
        <G transform="scale(0.72)">
          <EmblemMark emblem={emblem} onGold={false} />
        </G>
      </G>
    );
  }
  const m = MATERIAL[tier];
  return (
    <G>
      <Path d={HEATER} fill={u('metal')} stroke={m.edge} strokeWidth={1.6} strokeLinejoin="round" />
      <Path d={HEATER} transform="scale(0.8)" fill="none" stroke={tier === 'gold' ? '#FFF6D0' : GOLD_LINE} strokeWidth={2.2} />
      <Path d="M-15 -20 Q-16 -4 -11 6" stroke="rgba(255,255,255,0.5)" strokeWidth={2.5} strokeLinecap="round" fill="none" />
      <G transform="translate(0 1) scale(0.9)">
        <EmblemMark emblem={emblem} onGold={tier === 'gold'} />
      </G>
    </G>
  );
}

function Helmet({ tier, u }: { tier: Tier; u: Url }) {
  const m = MATERIAL[tier];
  return (
    <G>
      <Path d={HELMET} fill={u('metal')} stroke={m.edge} strokeWidth={1.6} />
      <Path d="M64 92 C 64 78, 76 68, 90 66" stroke="rgba(255,255,255,0.6)" strokeWidth={3} strokeLinecap="round" fill="none" />
      {tier === 'iron' ? (
        <Path d="M100 62 L100 97" stroke={m.edge} strokeOpacity={0.5} strokeWidth={2} />
      ) : (
        <Path d="M96 61 L104 61 L104 98 L96 98 Z" fill={u('gold')} stroke={MATERIAL.gold.edge} strokeWidth={1} />
      )}
      <Path d={BRIM} fill={m.dark} stroke={m.edge} strokeWidth={1.4} strokeLinejoin="round" />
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
      {tier === 'gold' ? <Path d="M100 72 L105 79 L100 86 L95 79 Z" fill={RUNE} stroke={RUNE_EDGE} strokeWidth={1} /> : null}
    </G>
  );
}

function Pauldrons({ tier, u }: { tier: Tier; u: Url }) {
  const m = MATERIAL[tier];
  const one = (transform: string) => (
    <G transform={transform}>
      <Path d={LAME} fill={m.dark} stroke={m.edge} strokeWidth={1.2} />
      <Path d={PAULDRON} fill={u('metal')} stroke={m.edge} strokeWidth={1.4} />
      <Path d="M-14 5 Q0 0 14 5" stroke={GOLD_LINE} strokeWidth={2} fill="none" />
    </G>
  );
  return (
    <G>
      {one('translate(46 126) rotate(-30)')}
      {one('translate(154 126) rotate(30)')}
    </G>
  );
}

function Face({ mood }: { mood: MoodKey }) {
  const stroke = { stroke: INK, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' };
  const eye = (cx: number, cy: number, ry = 10) => (
    <G>
      <Ellipse cx={cx} cy={cy} rx={8} ry={ry} fill={INK} />
      <Circle cx={cx + 2.5} cy={cy - ry * 0.35} r={2.6} fill="#FFFFFF" />
    </G>
  );
  const cheeks = (
    <G>
      <Ellipse cx={70} cy={140} rx={7} ry={4.5} fill="rgba(255,140,160,0.5)" />
      <Ellipse cx={130} cy={140} rx={7} ry={4.5} fill="rgba(255,140,160,0.5)" />
    </G>
  );
  switch (mood) {
    case 'feliz':
      return (
        <G>
          <Path d="M74 126 Q82 115 90 126" {...stroke} />
          <Path d="M110 126 Q118 115 126 126" {...stroke} />
          <Path d="M89 139 Q100 157 111 139 Z" fill={INK} />
          {cheeks}
        </G>
      );
    case 'tranquilo':
      return (
        <G>
          {eye(82, 124)}
          {eye(118, 124)}
          <Path d="M92 142 Q100 150 108 142" {...stroke} strokeWidth={3.5} />
          {cheeks}
        </G>
      );
    case 'decaido':
      return (
        <G>
          {eye(82, 126, 7)}
          {eye(118, 126, 7)}
          <Path d="M73 114 L90 114" {...stroke} strokeWidth={3} />
          <Path d="M110 114 L127 114" {...stroke} strokeWidth={3} />
          <Path d="M93 146 L107 146" {...stroke} strokeWidth={3.5} />
        </G>
      );
    case 'triste':
      return (
        <G>
          {eye(82, 125)}
          {eye(118, 125)}
          <Path d="M72 112 L89 106" {...stroke} strokeWidth={3} />
          <Path d="M111 106 L128 112" {...stroke} strokeWidth={3} />
          <Path d="M92 149 Q100 140 108 149" {...stroke} strokeWidth={3.5} />
          <Path d={DROP(131, 132)} fill="#7FD4FF" />
        </G>
      );
    case 'cansado':
      return (
        <G>
          <Path d="M74 123 L90 123" {...stroke} />
          <Path d="M110 123 L126 123" {...stroke} />
          <Path d="M76 127 Q82 131 88 127" {...stroke} strokeWidth={2.5} />
          <Path d="M112 127 Q118 131 124 127" {...stroke} strokeWidth={2.5} />
          <Path d="M90 146 Q95 141 100 146 Q105 151 110 146" {...stroke} strokeWidth={3} />
          <Path d={DROP(146, 112, 1.3)} fill="#7FD4FF" />
        </G>
      );
    case 'dormido':
      return (
        <G>
          <Path d="M74 125 Q82 131 90 125" {...stroke} strokeWidth={3.5} />
          <Path d="M110 125 Q118 131 126 125" {...stroke} strokeWidth={3.5} />
          <Ellipse cx={100} cy={146} rx={3.5} ry={3} fill={INK} />
        </G>
      );
  }
}

/* ---------- Mimo completo ---------- */

type Props = {
  stage: number;
  mood: MoodKey;
  aura?: Aura;
  emblem?: Emblem;
  size?: number;
  animate?: boolean;
};

export function MimoArt({ stage, mood, aura = 0, emblem = 'brote', size = 200, animate = true }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const u: Url = (key) => `url(#${key}${uid})`;
  const [bob] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);
  const index = Math.max(0, Math.min(STAGE_ART.length - 1, stage));
  const art = STAGE_ART[index];
  const dim = mood === 'triste' || mood === 'cansado';
  const body: [string, string] = dim ? ['#A9C6BE', '#4E7C73'] : ['#8BF2D2', '#16967F'];
  // Espada en alto si está bien; clavada en el suelo si está mal, cansado o dormido.
  const raised = mood === 'feliz' || mood === 'tranquilo';
  const metal = MATERIAL[art.armor ?? art.helmet ?? 'iron'];
  const sword = art.sword;
  const bladeColors: [string, string] =
    sword === 'gold' ? ['#F2FDFF', '#86D3E3'] : sword ? [MATERIAL[sword].light, MATERIAL[sword].dark] : ['#fff', '#fff'];
  const auraColor = aura >= 2 ? '#F2C94C' : '#5FE3D6';
  const leafY = art.helmet ? 64 : 86;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!animate || reduceMotion) return;
    const duration = mood === 'dormido' ? 2600 : mood === 'feliz' ? 900 : 1500;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(bob, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animate, reduceMotion, mood, bob]);

  const lift = (mood === 'dormido' ? 3 : mood === 'feliz' ? 8 : 5) * (size / 200);
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -lift] });
  const glow = bob.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] });
  const grow = `translate(100 176) scale(${art.scale}) translate(-100 -176)`;

  const swordEl = sword ? (
    <G
      transform={
        raised
          ? 'translate(163 150) rotate(22)'
          : `translate(180 ${186 - tipLength(sword)}) rotate(180)`
      }>
      <Sword tier={sword} u={u} />
    </G>
  ) : null;

  return (
    <View
      style={{ width: size, height: size }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Mimo, etapa ${STAGES[index]?.name ?? ''}, ánimo ${MOOD_COPY[mood].label.toLowerCase()}, aura ${AURA_COPY[aura].toLowerCase()}`}>
      {/* Aura: late suave junto con el balanceo */}
      {aura > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: glow }]}>
          <Svg width={size} height={size} viewBox="0 0 200 200">
            <Defs>
              <RadialGradient id={`aura${uid}`} cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={auraColor} stopOpacity={aura === 1 ? 0.3 : 0.5} />
                <Stop offset="1" stopColor={auraColor} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            {aura >= 2
              ? RAYS.map((deg) => (
                  <Path
                    key={deg}
                    d="M-5 -46 L0 -98 L5 -46 Z"
                    fill={auraColor}
                    fillOpacity={aura === 3 ? 0.32 : 0.18}
                    transform={`translate(100 116) rotate(${deg})`}
                  />
                ))
              : null}
            <Circle cx={100} cy={116} r={94} fill={`url(#aura${uid})`} />
            {aura === 3
              ? SPARKS.map(([x, y, s]) => (
                  <Path key={`${x}-${y}`} d={STAR} transform={`translate(${x} ${y}) scale(${s})`} fill="#FFF6D0" />
                ))
              : null}
          </Svg>
        </Animated.View>
      ) : null}
      <Svg width={size} height={size} viewBox="0 0 200 200" style={StyleSheet.absoluteFill}>
        <Ellipse cx={100} cy={184} rx={50 * art.scale} ry={7} fill="rgba(0,0,0,0.35)" />
      </Svg>

      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY }] }]}>
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id={`body${uid}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={body[0]} />
              <Stop offset="1" stopColor={body[1]} />
            </LinearGradient>
            <LinearGradient id={`leaf${uid}`} x1="0" y1="1" x2="0" y2="0">
              <Stop offset="0" stopColor={art.wings ? '#C18A2C' : '#3FA34D'} />
              <Stop offset="1" stopColor={art.wings ? '#FFEFB0' : '#A6EC7A'} />
            </LinearGradient>
            <LinearGradient id={`metal${uid}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={metal.light} />
              <Stop offset="1" stopColor={metal.dark} />
            </LinearGradient>
            <LinearGradient id={`gold${uid}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={MATERIAL.gold.light} />
              <Stop offset="1" stopColor={MATERIAL.gold.dark} />
            </LinearGradient>
            <LinearGradient id={`wood${uid}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={MATERIAL.wood.light} />
              <Stop offset="1" stopColor={MATERIAL.wood.dark} />
            </LinearGradient>
            <LinearGradient id={`blade${uid}`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={bladeColors[0]} />
              <Stop offset="1" stopColor={bladeColors[1]} />
            </LinearGradient>
            {art.cape ? (
              <LinearGradient id={`cape${uid}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={art.cape[0]} />
                <Stop offset="1" stopColor={art.cape[1]} />
              </LinearGradient>
            ) : null}
            {art.wings ? (
              <LinearGradient id={`wing${uid}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFF6D0" stopOpacity="0.95" />
                <Stop offset="1" stopColor="#F2C94C" stopOpacity="0.25" />
              </LinearGradient>
            ) : null}
            <ClipPath id={`clip${uid}`}>
              <Path d={BODY} />
            </ClipPath>
          </Defs>

          <G transform={grow}>
            {/* Detrás del cuerpo: alas de luz y capa */}
            {art.wings ? (
              <G>
                <Path d={WING} fill={u('wing')} stroke="#FFE7A0" strokeOpacity={0.6} strokeWidth={1.2} />
                <Path d={WING} transform={MIRROR} fill={u('wing')} stroke="#FFE7A0" strokeOpacity={0.6} strokeWidth={1.2} />
                <Path d={FEATHERS} stroke="#FFF6D0" strokeOpacity={0.7} strokeWidth={1.4} fill="none" />
                <Path d={FEATHERS} transform={MIRROR} stroke="#FFF6D0" strokeOpacity={0.7} strokeWidth={1.4} fill="none" />
              </G>
            ) : null}
            {art.cape ? (
              <G>
                <Path d={CAPE} fill={u('cape')} />
                <Path d={HEM} stroke={GOLD_LINE} strokeWidth={3} fill="none" strokeLinejoin="round" />
              </G>
            ) : null}

            {/* Pies (botas si lleva armadura) */}
            <Ellipse cx={80} cy={174} rx={14} ry={7} fill={art.armor ? metal.dark : body[1]} />
            <Ellipse cx={120} cy={174} rx={14} ry={7} fill={art.armor ? metal.dark : body[1]} />

            {/* Cuerpo */}
            <Path d={BODY} fill={u('body')} />
            <Ellipse cx={100} cy={150} rx={34} ry={20} fill="rgba(255,255,255,0.22)" />
            <Ellipse cx={78} cy={98} rx={12} ry={6} fill="rgba(255,255,255,0.35)" transform="rotate(-25 78 98)" />

            {/* Peto (recortado a la forma del cuerpo) */}
            {art.armor ? (
              <G clipPath={u('clip')}>
                <Path d="M30 158 Q100 148 170 158 L170 190 L30 190 Z" fill={u('metal')} />
                <Path d="M30 158 Q100 148 170 158" stroke={GOLD_LINE} strokeWidth={3.5} fill="none" />
                <Path d="M30 170 Q100 160 170 170" stroke={metal.edge} strokeOpacity={0.35} strokeWidth={1.5} fill="none" />
                {art.armor === 'gold' ? (
                  <Path d="M100 156 L106 163 L100 170 L94 163 Z" fill={RUNE} stroke={RUNE_EDGE} strokeWidth={1} />
                ) : (
                  <Circle cx={100} cy={162} r={3.5} fill={GOLD_LINE} />
                )}
              </G>
            ) : null}

            <Face mood={mood} />
            {art.helmet ? <Helmet tier={art.helmet} u={u} /> : null}

            {/* Hojas: su seña de identidad (salen por el casco; doradas en la etapa final) */}
            {art.leaves.map(([deg, sc]) => (
              <G key={deg} transform={`translate(100 ${leafY}) rotate(${deg}) scale(${sc})`}>
                <Path d={LEAF} fill={u('leaf')} />
                <Path d={RIB} stroke="rgba(0,0,0,0.18)" strokeWidth={2} />
              </G>
            ))}

            {/* Brazos, espada, hombreras y escudo */}
            {swordEl}
            {art.arms ? (
              <G>
                <Ellipse
                  cx={0}
                  cy={0}
                  rx={9}
                  ry={14}
                  fill={body[1]}
                  transform={raised && sword ? 'translate(160 142) rotate(-25)' : 'translate(154 142) rotate(24)'}
                />
                <Ellipse cx={0} cy={0} rx={9} ry={14} fill={body[1]} transform="translate(46 142) rotate(-24)" />
              </G>
            ) : null}
            {art.armor ? <Pauldrons tier={art.armor} u={u} /> : null}
            {art.shield ? (
              <G transform={art.shield === 'buckler' ? 'translate(44 152)' : 'translate(45 150) rotate(-6)'}>
                <Shield kind={art.shield} tier={art.armor ?? 'iron'} emblem={emblem} u={u} />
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
        </Svg>
      </Animated.View>
    </View>
  );
}
