/**
 * Clona, la mascota de MiMain. Lógica pura: sin red, sin UI y sin almacenamiento.
 * (Solo usa `import type`, así se puede probar con Node sin compilar).
 *
 * Reglas:
 * - El NIVEL nunca baja: la XP solo se suma.
 * - El ÁNIMO sube y baja con lo reciente y se recupera solo con el tiempo.
 * - La XP sale sobre todo de TERMINAR partidas sin AFK y de jugar en equipo; ganar
 *   suma poco, para que el nivel no funcione como ranking de habilidad (política de Riot).
 * - Descansar cuando MiMain lo sugiere también da XP.
 */
import type { MatchSummary, StressLevel } from './analysis';

export const XP = {
  game: 10,
  win: 4,
  teamEach: 2,
  teamMax: 6,
} as const;

export type RestLevel = Exclude<StressLevel, 'verde'>;

/** XP por cumplir el descanso y tiempo mínimo hasta la siguiente partida (el texto va en i18n `rest`). */
export const REST_RULES: Record<RestLevel, { xp: number; minMs: number }> = {
  amarillo: { xp: 5, minMs: 15 * 60_000 },
  rojo: { xp: 15, minMs: 6 * 3_600_000 },
};

const MAX_EVENTS = 300;
const MAX_PROCESSED = 500;

export type MatchEvent = {
  kind: 'match';
  id: string;
  at: number;
  xp: number;
  championId: number;
  win: boolean;
  afk: boolean;
  remake: boolean;
  /** Gestos de equipo (`Gesture`). Los libros antiguos guardan la frase en español: ver `gestureOf`. */
  reasons: string[];
  /** Solo para elegir «tu mejor partida de hoy». No se muestra ni se compara con nadie. */
  score: number;
  kda: [number, number, number];
};

export type PetEvent =
  | { kind: 'born'; id: string; at: number; xp: 0; games: number }
  | MatchEvent
  | { kind: 'rest'; id: string; at: number; xp: number; level: RestLevel; kept: boolean };

export type PetLedger = {
  version: 2;
  puuid: string;
  /** Cuándo nació Clona. Solo cuentan las partidas que terminan después (salvo `countPast`). */
  bornAt: number;
  /** Solo el demo: cuenta también las partidas de antes de nacer, para tener algo que mostrar. */
  countPast?: boolean;
  /** XP acumulada. Nunca baja. */
  xp: number;
  /** Lo más reciente primero. */
  events: PetEvent[];
  /** Partidas ya contadas, para no sumarlas dos veces. */
  processed: string[];
  /** «Tomaré una pausa» pendiente de cumplir. */
  pledge?: { at: number; level: RestLevel };
};

/* ---------- XP de una partida ---------- */

/** Emblema del escudo de Clona: el gesto de equipo que más repites (estilo, no habilidad). */
export type Emblem = 'brote' | 'batalla' | 'salvavidas' | 'sanador' | 'vigia';
/** Gesto de equipo: se guarda en el libro como clave; el texto va en i18n `gestures`. */
export type Gesture = Exclude<Emblem, 'brote'>;

const TEAM_GESTURES: { key: Gesture; ok: (m: MatchSummary) => boolean }[] = [
  { key: 'batalla', ok: (m) => (m.killParticipation ?? 0) >= 0.5 },
  { key: 'salvavidas', ok: (m) => (m.savedAllies ?? 0) >= 1 },
  { key: 'sanador', ok: (m) => (m.healShield ?? 0) >= 3000 },
  { key: 'vigia', ok: (m) => m.durationSec > 0 && (m.visionScore ?? 0) / (m.durationSec / 60) >= 1.5 },
];

/** Los libros creados antes de traducir la app guardaban la frase en español. */
const LEGACY_REASONS: Record<string, Gesture> = {
  'Participaste en la mitad de los asesinatos': 'batalla',
  'Salvaste a un aliado': 'salvavidas',
  'Curaste o protegiste a tu equipo': 'sanador',
  'Diste buena visión': 'vigia',
};

export function gestureOf(reason: string): Gesture | undefined {
  if (TEAM_GESTURES.some((g) => g.key === reason)) return reason as Gesture;
  return LEGACY_REASONS[reason];
}

export function matchXp(m: MatchSummary): { xp: number; reasons: Gesture[] } {
  if (m.afk || m.remake) return { xp: 0, reasons: [] };
  const reasons: Gesture[] = [];
  let team = 0;
  for (const g of TEAM_GESTURES) {
    if (g.ok(m) && team < XP.teamMax) {
      team += XP.teamEach;
      reasons.push(g.key);
    }
  }
  return { xp: XP.game + (m.win ? XP.win : 0) + team, reasons };
}

function matchScore(m: MatchSummary): number {
  const kda = (m.kills + m.assists) / Math.max(1, m.deaths);
  return kda + 2 * (m.killParticipation ?? 0) + (m.win ? 1 : 0);
}

/* ---------- Libro de Clona ---------- */

/**
 * Clona nace como Brote, en el nivel 1 y con 0 XP: las partidas de antes de instalar la app
 * no cuentan. Solo el demo (`countPast`) crece con sus partidas de ejemplo.
 */
export function newLedger(puuid: string, now: number, opts: { countPast?: boolean; games?: number } = {}): PetLedger {
  return {
    version: 2,
    puuid,
    bornAt: now,
    countPast: opts.countPast || undefined,
    xp: 0,
    events: [{ kind: 'born', id: 'born', at: now, xp: 0, games: opts.countPast ? (opts.games ?? 0) : 0 }],
    processed: [],
  };
}

/**
 * Suma las partidas nuevas (las que terminaron después de que Clona nació). Devuelve el
 * MISMO objeto si no hay nada nuevo (así se sabe que no hace falta guardarlo).
 */
export function applyMatches(ledger: PetLedger, matches: MatchSummary[]): PetLedger {
  const seen = new Set(ledger.processed);
  const fresh = matches
    .filter((m) => !seen.has(m.id) && (ledger.countPast || m.endedAt > ledger.bornAt))
    .sort((a, b) => a.endedAt - b.endedAt);
  if (fresh.length === 0) return ledger;

  let { xp, pledge } = ledger;
  const added: PetEvent[] = [];
  for (const m of fresh) {
    const start = m.endedAt - m.durationSec * 1000;
    // La primera partida que EMPIEZA después de prometer descansar decide si se cumplió.
    if (pledge && start > pledge.at) {
      const rule = REST_RULES[pledge.level];
      const kept = start - pledge.at >= rule.minMs;
      const gain = kept ? rule.xp : 0;
      xp += gain;
      added.push({ kind: 'rest', id: `rest_${pledge.at}`, at: start, xp: gain, level: pledge.level, kept });
      pledge = undefined;
    }
    const { xp: gain, reasons } = matchXp(m);
    xp += gain;
    added.push({
      kind: 'match',
      id: m.id,
      at: m.endedAt,
      xp: gain,
      championId: m.championId,
      win: m.win,
      afk: m.afk === true,
      remake: m.remake && m.afk !== true,
      reasons,
      score: matchScore(m),
      kda: [m.kills, m.deaths, m.assists],
    });
  }

  return {
    ...ledger,
    xp,
    pledge,
    events: [...added, ...ledger.events].sort((a, b) => b.at - a.at).slice(0, MAX_EVENTS),
    processed: [...ledger.processed, ...fresh.map((m) => m.id)].slice(-MAX_PROCESSED),
  };
}

export function withPledge(ledger: PetLedger, level: RestLevel, now: number): PetLedger {
  // Si ya prometió un descanso largo (rojo), una pausa corta no lo rebaja.
  const keep = ledger.pledge?.level === 'rojo' && level === 'amarillo';
  return { ...ledger, pledge: { at: now, level: keep ? 'rojo' : level } };
}

/* ---------- Nivel y evolución (nunca bajan) ---------- */

/**
 * Nivel máximo. Con unas 15 XP por partida: nivel 50 ≈ 900 partidas y nivel 100 ≈ 3500.
 * Subirlo más adelante es fácil; bajarlo, no (le quitaría nivel a alguien).
 */
export const MAX_LEVEL = 100;

/** XP total para llegar a `level`. Pasar de L a L+1 cuesta 40 + 10·(L−1). */
export function xpForLevel(level: number): number {
  const n = level - 1;
  return 40 * n + 5 * n * (n - 1);
}

export function levelInfo(xp: number) {
  let level = 1;
  while (level < MAX_LEVEL && xpForLevel(level + 1) <= xp) level += 1;
  if (level >= MAX_LEVEL) return { level, current: 0, needed: 0, progress: 1, max: true };
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: xp - floor, needed: next - floor, progress: (xp - floor) / (next - floor), max: false };
}

export type StageKey =
  | 'brote'
  | 'aprendiz'
  | 'escudero'
  | 'guardian'
  | 'ancestral'
  | 'astral'
  | 'tormenta'
  | 'eclipse'
  | 'primordial';

/** Movimiento especial de cada forma (toca a Clona para verlo). */
export type MoveKey = 'hop' | 'practice' | 'slash' | 'raise' | 'hover' | 'backflip' | 'twirl' | 'spin' | 'ultimate';

/**
 * Cada etapa trae equipo y un movimiento nuevos. Se ganan con nivel, así que no se pierden.
 * `plus`: forma de MiMain Plus. Cambia solo el aspecto y los movimientos: el nivel y la XP
 * son iguales para todos, y sin Plus Clona se queda con su forma Ancestral.
 */
export const STAGES: { key: StageKey; minLevel: number; move: MoveKey; plus: boolean }[] = [
  { key: 'brote', minLevel: 1, move: 'hop', plus: false },
  { key: 'aprendiz', minLevel: 3, move: 'practice', plus: false },
  { key: 'escudero', minLevel: 6, move: 'slash', plus: false },
  { key: 'guardian', minLevel: 10, move: 'raise', plus: false },
  { key: 'ancestral', minLevel: 15, move: 'hover', plus: false },
  { key: 'astral', minLevel: 20, move: 'backflip', plus: true },
  { key: 'tormenta', minLevel: 30, move: 'twirl', plus: true },
  { key: 'eclipse', minLevel: 40, move: 'spin', plus: true },
  { key: 'primordial', minLevel: 50, move: 'ultimate', plus: true },
];

/** Última forma gratis (Ancestral). */
export const LAST_FREE_STAGE = STAGES.filter((s) => !s.plus).length - 1;

/** La etapa que alcanza el nivel (sin mirar si es de Plus). */
export function stageFor(level: number): number {
  let stage = 0;
  STAGES.forEach((s, i) => {
    if (level >= s.minLevel) stage = i;
  });
  return stage;
}

/** La forma que se ve: sin Plus, Clona se queda en la última forma gratis. */
export function visibleStage(level: number, hasPlus: boolean): number {
  const stage = stageFor(level);
  return hasPlus ? stage : Math.min(stage, LAST_FREE_STAGE);
}

/**
 * Hojas doradas de renombre: una cada 10 niveles desde el 50 (máx. 5, en el nivel 100). Gratis.
 * Son hojas y no estrellas para no parecerse a las mejoras por estrellas de las mascotas de Riot.
 */
export function renownStars(level: number): number {
  return Math.max(0, Math.min(5, Math.floor((level - 50) / 10)));
}

/* ---------- Ánimo (sube y baja) ---------- */

export type MoodKey = 'feliz' | 'tranquilo' | 'decaido' | 'triste' | 'cansado' | 'dormido';

const BASE_MOOD = 70;

/** 0–100. Cada suceso pesa al principio y se desvanece en 24 h (un AFK, en 48 h). */
export function moodScore(events: PetEvent[], now: number): number {
  let score = BASE_MOOD;
  for (const e of events) {
    const ageH = (now - e.at) / 3_600_000;
    if (ageH < 0) continue;
    let effect = 0;
    let lifeH = 24;
    if (e.kind === 'match') {
      if (e.afk) {
        effect = -35;
        lifeH = 48;
      } else if (!e.remake) {
        effect = (e.win ? 8 : -6) + e.reasons.length * 2;
      }
    } else if (e.kind === 'rest' && e.kept) {
      effect = 20;
    }
    if (effect !== 0 && ageH < lifeH) score += effect * (1 - ageH / lifeH);
  }
  return Math.round(Math.max(0, Math.min(100, score)));
}

/**
 * `stress`: la sugerencia automática de la sesión actual (verde/amarillo/rojo).
 * `idleMinutes`: minutos desde la última partida (null si no hay ninguna).
 */
export function petMood(
  events: PetEvent[],
  now: number,
  stress: StressLevel,
  idleMinutes: number | null,
): { key: MoodKey; score: number } {
  const score = moodScore(events, now);
  if (stress === 'rojo') return { key: 'cansado', score };
  if (idleMinutes === null || idleMinutes >= 12 * 60) return { key: 'dormido', score };
  if (score >= 78) return { key: 'feliz', score };
  if (score >= 50) return { key: 'tranquilo', score };
  if (score >= 30) return { key: 'decaido', score };
  return { key: 'triste', score };
}

/** Qué está moviendo el ánimo ahora mismo (las mismas ventanas que `moodScore`). */
export function moodFactors(events: PetEvent[], now: number) {
  const f = { wins: 0, losses: 0, gestures: 0, afk: 0, rests: 0 };
  for (const e of events) {
    const ageH = (now - e.at) / 3_600_000;
    if (ageH < 0) continue;
    if (ageH >= 48) break; // lo más reciente va primero
    if (e.kind === 'match') {
      if (e.afk) f.afk += 1;
      else if (!e.remake && ageH < 24) {
        if (e.win) f.wins += 1;
        else f.losses += 1;
        f.gestures += e.reasons.length;
      }
    } else if (e.kind === 'rest' && e.kept && ageH < 24) {
      f.rests += 1;
    }
  }
  return f;
}

/* ---------- Emblema y aura (cambian con lo reciente; el equipo no) ---------- */

/** El gesto de equipo más repetido en tus últimas `last` partidas (mínimo 3 veces). */
export function playStyle(events: PetEvent[], last = 20): Emblem {
  const counts = new Map<Gesture, number>();
  let seen = 0;
  for (const e of events) {
    if (e.kind !== 'match' || e.afk || e.remake) continue;
    if (++seen > last) break;
    for (const r of e.reasons) {
      const g = gestureOf(r);
      if (g) counts.set(g, (counts.get(g) ?? 0) + 1);
    }
  }
  let best: Emblem = 'brote';
  let max = 2;
  for (const g of TEAM_GESTURES) {
    const c = counts.get(g.key) ?? 0;
    if (c > max) {
      best = g.key;
      max = c;
    }
  }
  return best;
}

export type Aura = 0 | 1 | 2 | 3;

/** El «poder» de Clona: sube con el buen ánimo y la racha sin AFK, y se apaga si está mal o cansada. */
export function auraLevel(mood: MoodKey, streak: number): Aura {
  if (mood !== 'feliz' && mood !== 'tranquilo') return 0;
  const base = mood === 'feliz' ? 2 : 1;
  return Math.min(3, base + (streak >= 10 ? 1 : 0)) as Aura;
}

/* ---------- Rachas y momentos ---------- */

/** Partidas seguidas sin AFK (los remakes ni suman ni cortan). */
export function cleanStreak(events: PetEvent[]): number {
  let n = 0;
  for (const e of events) {
    if (e.kind !== 'match') continue;
    if (e.afk) break;
    if (!e.remake) n += 1;
  }
  return n;
}

export function bestMatchSince(events: PetEvent[], since: number): MatchEvent | undefined {
  let best: MatchEvent | undefined;
  for (const e of events) {
    if (e.kind !== 'match' || e.afk || e.remake || e.at < since) continue;
    if (!best || e.score > best.score) best = e;
  }
  return best;
}

export function pledgeStatus(ledger: PetLedger, now: number) {
  if (!ledger.pledge) return null;
  const rule = REST_RULES[ledger.pledge.level];
  const elapsed = now - ledger.pledge.at;
  return {
    level: ledger.pledge.level,
    xp: rule.xp,
    remainingMs: Math.max(0, rule.minMs - elapsed),
  };
}
