/**
 * Clona animada. El dibujo está en `pet/parts.tsx`; aquí se reparte en capas que se mueven
 * por separado (Reanimated, en el hilo de la interfaz):
 *
 * - Aura detrás: late, y brilla más con el ánimo, la racha y la ETAPA. Desde el Guardián
 *   tiene rayos que giran, y las formas Plus suman lo que las orbita.
 * - Cuerpo: respira, salta, da volteretas o gira; las alas aletean, los ojos parpadean y el
 *   brazo mueve la espada (que además puede girar sobre la mano).
 * - Cada forma tiene su movimiento especial (`STAGES[i].move`). Lo hace solo de vez en
 *   cuando si está feliz o tranquilo, y al tocarlo. Si está mal, solo se sacude un poco.
 * - Respeta «reducir movimiento» del sistema: entonces se dibuja quieto.
 */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  makeMutable,
  useAnimatedStyle,
  useReducedMotion,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { G } from 'react-native-svg';

import { useStrings } from '@/lib/i18n';
import { STAGES, type Aura, type Emblem, type MoodKey, type MoveKey } from '@/lib/pet';

import {
  ArmLayer,
  AURA_CENTER,
  AuraGlow,
  AuraRays,
  BodyLayer,
  canBlink,
  FaceEyes,
  grown,
  growTransform,
  hasRays,
  PetDefs,
  MIRROR,
  OrbitItems,
  PIVOTS,
  Shadow,
  STAGE_ART,
  SwordInPlace,
  swordRaised,
  WingShape,
  type StageArt,
} from './pet/parts';

/** El lienzo sobresale un 25 % por lado: así alas, saltos y espadas no se cortan. */
const EXTRA = 0.25;
const VIEWBOX = '-50 -50 300 300';

type Values = Record<
  'bob' | 'jump' | 'spin' | 'squash' | 'turn' | 'arm' | 'twirl' | 'flap' | 'blink' | 'pulse' | 'burst' | 'rays' | 'orbit',
  SharedValue<number>
>;

function makeValues(): Values {
  return {
    bob: makeMutable(0),
    jump: makeMutable(0),
    spin: makeMutable(0),
    squash: makeMutable(0),
    turn: makeMutable(1),
    arm: makeMutable(0),
    twirl: makeMutable(0),
    flap: makeMutable(0),
    blink: makeMutable(1),
    pulse: makeMutable(0),
    burst: makeMutable(0),
    rays: makeMutable(0),
    orbit: makeMutable(0),
  };
}

const T = (to: number, ms: number, easing = Easing.out(Easing.quad)) => withTiming(to, { duration: ms, easing });
const idleFlap = () => withRepeat(T(1, 1100, Easing.inOut(Easing.sin)), -1, true);
const fastFlap = (times: number) => withSequence(withRepeat(T(1, 130, Easing.inOut(Easing.sin)), times, true), idleFlap());

/** Ejecuta un movimiento y devuelve cuánto dura (ms). */
function runMove(v: Values, move: MoveKey | 'shake', wings: boolean): number {
  switch (move) {
    case 'shake':
      v.spin.set(withSequence(T(-6, 70), T(6, 90), T(-4, 80), T(0, 80)));
      return 340;
    case 'hop':
      v.squash.set(withSequence(T(0.12, 90), T(-0.08, 140), T(0, 170), T(0.1, 90), T(0, 180)));
      v.jump.set(withDelay(90, withSequence(T(-24, 230), T(0, 210, Easing.in(Easing.quad)))));
      return 700;
    case 'practice':
      v.arm.set(withSequence(T(-35, 160), T(18, 120), T(-28, 140), T(14, 110), T(0, 220)));
      v.jump.set(withSequence(T(-6, 160), T(0, 160)));
      return 780;
    case 'slash':
      v.arm.set(withSequence(T(-80, 260, Easing.out(Easing.cubic)), T(45, 110, Easing.in(Easing.quad)), T(0, 320)));
      v.spin.set(withSequence(T(-6, 260), T(7, 110), T(0, 320)));
      v.burst.set(withDelay(300, withSequence(T(1, 90), T(0, 500))));
      return 760;
    case 'raise':
      v.jump.set(withSequence(T(-12, 220), T(0, 260)));
      v.arm.set(withSequence(T(-40, 300), withDelay(700, T(0, 360))));
      v.burst.set(withDelay(260, withSequence(T(1, 160), T(0, 900))));
      return 1400;
    case 'hover':
      if (wings) v.flap.set(fastFlap(16));
      v.jump.set(
        withSequence(T(-30, 600, Easing.inOut(Easing.sin)), withDelay(700, T(0, 600, Easing.inOut(Easing.sin)))),
      );
      v.arm.set(withDelay(650, withSequence(T(-75, 200), T(40, 110), T(0, 300))));
      v.burst.set(withDelay(700, withSequence(T(1, 90), T(0, 600))));
      return 1950;
    case 'backflip':
      v.squash.set(withSequence(T(0.14, 140), T(-0.1, 120), T(0, 220), withDelay(260, withSequence(T(0.12, 90), T(0, 200)))));
      v.jump.set(withDelay(140, withSequence(T(-56, 300), T(0, 300, Easing.in(Easing.quad)))));
      v.spin.set(withDelay(170, withSequence(T(-360, 460, Easing.inOut(Easing.quad)), T(0, 0))));
      v.burst.set(withDelay(740, withSequence(T(1, 90), T(0, 500))));
      return 1150;
    case 'twirl':
      v.arm.set(withSequence(T(-45, 200), withDelay(820, T(0, 260))));
      v.twirl.set(withDelay(150, withSequence(T(-720, 820, Easing.inOut(Easing.cubic)), T(0, 0))));
      v.burst.set(withDelay(250, withSequence(T(1, 60), T(0.2, 80), T(1, 60), T(0.3, 90), T(1, 60), T(0, 450))));
      return 1300;
    case 'spin':
      v.turn.set(
        withSequence(
          T(-1, 170, Easing.inOut(Easing.sin)),
          T(1, 170, Easing.inOut(Easing.sin)),
          T(-1, 170, Easing.inOut(Easing.sin)),
          T(1, 170, Easing.inOut(Easing.sin)),
        ),
      );
      v.arm.set(withSequence(T(-90, 200), withDelay(500, T(0, 300))));
      v.jump.set(withSequence(T(-10, 340), T(0, 340)));
      v.burst.set(withDelay(200, withSequence(T(1, 200), T(0, 700))));
      return 1100;
    case 'ultimate':
      if (wings) v.flap.set(fastFlap(14));
      v.squash.set(withSequence(T(0.14, 140), T(-0.1, 120), T(0, 220), withDelay(840, withSequence(T(0.12, 90), T(0, 200)))));
      v.jump.set(withDelay(140, withSequence(T(-64, 340), withDelay(520, T(0, 320, Easing.in(Easing.quad))))));
      v.spin.set(withDelay(170, withSequence(T(-360, 480, Easing.inOut(Easing.quad)), T(0, 0))));
      v.arm.set(withDelay(650, withSequence(T(-60, 180), withDelay(500, T(0, 300)))));
      v.twirl.set(withDelay(700, withSequence(T(-720, 700, Easing.inOut(Easing.cubic)), T(0, 0))));
      v.burst.set(withDelay(600, withSequence(T(1, 200), withDelay(500, T(0, 800)))));
      return 1900;
  }
}

/** Movimientos que puede hacer una forma: el suyo y los de las formas anteriores que le calcen. */
function movePool(stage: number, art: StageArt): MoveKey[] {
  return STAGES.slice(0, stage + 1)
    .map((s) => s.move)
    .filter((m) => (m === 'hover' || m === 'ultimate' ? !!art.wings : m === 'hop' || m === 'backflip' || m === 'spin' || !!art.sword));
}

type Props = {
  stage: number;
  mood: MoodKey;
  aura?: Aura;
  emblem?: Emblem;
  /** Estrellas de renombre (0–5). */
  renown?: number;
  size?: number;
  /** false: dibujo quieto (miniaturas). */
  animate?: boolean;
  /** Hace su movimiento especial solo, de vez en cuando. */
  moves?: boolean;
  /** Tocarlo hace su movimiento especial. */
  interactive?: boolean;
};

export function PetArt({
  stage,
  mood,
  aura = 0,
  emblem = 'brote',
  renown = 0,
  size = 200,
  animate = true,
  moves = false,
  interactive = false,
}: Props) {
  const L = useStrings();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (key: string) => `${key}${uid}`;
  const u = (key: string) => `url(#${key}${uid})`;
  const reduceMotion = useReducedMotion();
  const [v] = useState(makeValues);
  const busyUntil = useRef(0);

  const index = Math.max(0, Math.min(STAGE_ART.length - 1, stage));
  const art = STAGE_ART[index];
  const dim = mood === 'triste' || mood === 'cansado';
  const raised = swordRaised(mood);
  const live = animate && !reduceMotion;
  const wings = !!art.wings && !dim && mood !== 'dormido';
  const rays = hasRays(index, aura);
  const orbit = !!art.orbit && aura > 0;
  const blinks = canBlink(mood);
  const signature = STAGES[index].move;
  const active = mood === 'feliz' || mood === 'tranquilo';

  // Pivotes en píxeles, respecto del centro del lienzo.
  const k = size / 200;
  const at = (p: { x: number; y: number }) => ({ dx: (p.x - 100) * k, dy: (p.y - 100) * k });
  const s = art.scale;
  const body = at(grown(PIVOTS.body, s));
  const feet = at(grown(PIVOTS.feet, s));
  const eyes = at(grown(PIVOTS.eyes, s));
  const shoulder = at(grown(PIVOTS.shoulder, s));
  const grip = at(grown(PIVOTS.grip, s));
  const wingL = at(grown(PIVOTS.wingL, s));
  const wingR = at(grown(PIVOTS.wingR, s));
  const auraC = at(AURA_CENTER);
  const shadowC = at({ x: 100, y: 184 });
  const lift = mood === 'dormido' ? 3 : mood === 'feliz' ? 8 : 5;

  // Bucles de reposo: respirar, latir, girar rayos y órbita, aletear.
  useEffect(() => {
    if (!live) return;
    const bobMs = mood === 'dormido' ? 2600 : mood === 'feliz' ? 900 : 1500;
    v.bob.set(withRepeat(T(1, bobMs, Easing.inOut(Easing.sin)), -1, true));
    v.pulse.set(withRepeat(T(1, 1700 - aura * 250, Easing.inOut(Easing.sin)), -1, true));
    if (rays) v.rays.set(withRepeat(T(360, Math.max(9000, 26000 - index * 2000), Easing.linear), -1, false));
    if (orbit) v.orbit.set(withRepeat(T(360, 11000 - index * 600, Easing.linear), -1, false));
    if (wings) v.flap.set(idleFlap());
    return () => {
      for (const sv of Object.values(v)) cancelAnimation(sv);
      v.bob.set(0);
      v.jump.set(0);
      v.spin.set(0);
      v.squash.set(0);
      v.turn.set(1);
      v.arm.set(0);
      v.twirl.set(0);
      v.flap.set(0);
      v.blink.set(1);
      v.burst.set(0);
    };
  }, [live, mood, aura, index, rays, orbit, wings, v]);

  // Parpadeo (solo con los ojos abiertos).
  useEffect(() => {
    if (!live || !blinks) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(() => {
        v.blink.set(withSequence(T(0.1, 70), T(1, 120)));
        next();
      }, 2200 + Math.random() * 3300);
    };
    next();
    return () => clearTimeout(timer);
  }, [live, blinks, v]);

  // Movimiento especial por su cuenta, más seguido cuanto mejor está.
  useEffect(() => {
    if (!live || !moves || !active) return;
    const [base, spread] = mood === 'feliz' ? [3800, 2400] : [7000, 4000];
    const pool = movePool(index, art);
    let timer: ReturnType<typeof setTimeout>;
    const next = (first: boolean) => {
      timer = setTimeout(
        () => {
          if (Date.now() >= busyUntil.current) {
            const move = Math.random() < 0.55 ? signature : pool[Math.floor(Math.random() * pool.length)];
            busyUntil.current = Date.now() + runMove(v, move, wings);
          }
          next(false);
        },
        (first ? 1400 : base) + Math.random() * spread,
      );
    };
    next(true);
    return () => clearTimeout(timer);
  }, [live, moves, active, mood, index, art, signature, wings, v]);

  function onTap() {
    if (!live || Date.now() < busyUntil.current) return;
    busyUntil.current = Date.now() + runMove(v, active ? signature : 'shake', wings);
  }

  /* ---------- Estilos animados (worklets) ---------- */

  const bodyStyle = useAnimatedStyle(() => {
    const sq = v.squash.get();
    return {
      transform: [
        { translateY: (v.jump.get() - lift * v.bob.get()) * k },
        { translateX: body.dx },
        { translateY: body.dy },
        { rotate: `${v.spin.get()}deg` },
        { translateX: -body.dx },
        { translateY: -body.dy },
        { translateY: feet.dy },
        { scaleX: (1 + sq) * v.turn.get() },
        { scaleY: 1 - sq },
        { translateY: -feet.dy },
      ],
    };
  });
  const eyesStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: eyes.dy }, { scaleY: v.blink.get() }, { translateY: -eyes.dy }],
  }));
  const armStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shoulder.dx },
      { translateY: shoulder.dy },
      { rotate: `${v.arm.get()}deg` },
      { translateX: -shoulder.dx },
      { translateY: -shoulder.dy },
    ],
  }));
  const twirlStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: grip.dx },
      { translateY: grip.dy },
      { rotate: `${v.twirl.get()}deg` },
      { translateX: -grip.dx },
      { translateY: -grip.dy },
    ],
  }));
  const wingLStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: wingL.dx },
      { translateY: wingL.dy },
      { rotate: `${-8 + 22 * v.flap.get()}deg` },
      { translateX: -wingL.dx },
      { translateY: -wingL.dy },
    ],
  }));
  const wingRStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: wingR.dx },
      { translateY: wingR.dy },
      { rotate: `${8 - 22 * v.flap.get()}deg` },
      { translateX: -wingR.dx },
      { translateY: -wingR.dy },
    ],
  }));
  const auraStyle = useAnimatedStyle(() => {
    const scale = 1 + 0.035 * v.pulse.get() + 0.16 * v.burst.get();
    return {
      opacity: Math.min(1, 0.78 + 0.22 * v.pulse.get() + 0.3 * v.burst.get()),
      transform: [{ translateY: auraC.dy }, { scale }, { translateY: -auraC.dy }],
    };
  });
  const raysStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, 0.8 + 0.2 * v.pulse.get() + 0.4 * v.burst.get()),
    transform: [{ translateY: auraC.dy }, { rotate: `${v.rays.get()}deg` }, { translateY: -auraC.dy }],
  }));
  const orbitStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, 0.85 + 0.3 * v.burst.get()),
    transform: [{ translateY: auraC.dy }, { rotate: `${v.orbit.get()}deg` }, { translateY: -auraC.dy }],
  }));
  const shadowStyle = useAnimatedStyle(() => {
    const air = Math.max(0, -v.jump.get());
    return {
      opacity: Math.max(0.35, 1 - air / 80),
      transform: [{ translateY: shadowC.dy }, { scaleX: Math.max(0.5, 1 - air / 110) }, { translateY: -shadowC.dy }],
    };
  });

  /* ---------- Dibujo ---------- */

  const e = size * (1 + 2 * EXTRA);
  const canvas = { position: 'absolute' as const, left: -size * EXTRA, top: -size * EXTRA, width: e, height: e };
  const defs = <PetDefs id={id} art={art} dim={dim} aura={aura} stage={index} />;
  const grow = growTransform(s);
  const stageName = L.stages[STAGES[index].key].name;
  const label = L.pet.a11y(stageName, L.moods[mood].label.toLowerCase(), L.auras[aura].toLowerCase());

  const layer = (key: string, style: object | undefined, content: ReactNode, scaled = true) => (
    <Animated.View key={key} pointerEvents="none" style={[canvas, style]}>
      <Svg width={e} height={e} viewBox={VIEWBOX}>
        {defs}
        {scaled ? <G transform={grow}>{content}</G> : content}
      </Svg>
    </Animated.View>
  );

  const drawing = live ? (
    <>
      {aura > 0 ? layer('aura', auraStyle, <AuraGlow u={u} art={art} aura={aura} stage={index} />, false) : null}
      {rays ? layer('rays', raysStyle, <AuraRays art={art} aura={aura} stage={index} />, false) : null}
      {layer('shadow', shadowStyle, <Shadow u={u} art={art} />, false)}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, bodyStyle]}>
        {art.wings ? layer('wingL', wingLStyle, <WingShape u={u} wing={art.wings} />) : null}
        {art.wings ? layer('wingR', wingRStyle, <G transform={MIRROR}><WingShape u={u} wing={art.wings} /></G>) : null}
        {layer('body', undefined, <BodyLayer u={u} art={art} mood={mood} emblem={emblem} renown={renown} dim={dim} />)}
        {blinks ? layer('eyes', eyesStyle, <FaceEyes mood={mood} />) : null}
        {art.arms ? (
          <Animated.View pointerEvents="none" style={[canvas, raised ? armStyle : undefined]}>
            {art.sword ? (
              <Animated.View style={[StyleSheet.absoluteFill, raised ? twirlStyle : undefined]}>
                <Svg width={e} height={e} viewBox={VIEWBOX}>
                  {defs}
                  <G transform={grow}>
                    <SwordInPlace u={u} art={art} raised={raised} />
                  </G>
                </Svg>
              </Animated.View>
            ) : null}
            <Svg width={e} height={e} viewBox={VIEWBOX} style={StyleSheet.absoluteFill}>
              {defs}
              <G transform={grow}>
                <ArmLayer u={u} art={art} raised={raised} />
              </G>
            </Svg>
          </Animated.View>
        ) : null}
      </Animated.View>
      {orbit ? layer('orbit', orbitStyle, <OrbitItems art={art} aura={aura} />, false) : null}
    </>
  ) : (
    // Quieto: todo en un solo SVG (más liviano para las miniaturas).
    <View pointerEvents="none" style={canvas}>
      <Svg width={e} height={e} viewBox={VIEWBOX}>
        {defs}
        <AuraGlow u={u} art={art} aura={aura} stage={index} />
        <AuraRays art={art} aura={aura} stage={index} />
        <Shadow u={u} art={art} />
        <G transform={grow}>
          {art.wings ? <WingShape u={u} wing={art.wings} /> : null}
          {art.wings ? (
            <G transform={MIRROR}>
              <WingShape u={u} wing={art.wings} />
            </G>
          ) : null}
          <BodyLayer u={u} art={art} mood={mood} emblem={emblem} renown={renown} dim={dim} />
          <FaceEyes mood={mood} />
          <SwordInPlace u={u} art={art} raised={raised} />
          <ArmLayer u={u} art={art} raised={raised} />
        </G>
        <OrbitItems art={art} aura={aura} />
      </Svg>
    </View>
  );

  if (interactive) {
    return (
      <Pressable
        onPress={onTap}
        style={{ width: size, height: size }}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={L.pet.tapA11y}>
        {drawing}
      </Pressable>
    );
  }
  return (
    <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={label}>
      {drawing}
    </View>
  );
}
