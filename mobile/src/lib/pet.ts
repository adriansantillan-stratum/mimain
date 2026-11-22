/**
 * Mimo, la mascota de MiMain. Lógica pura: sin red, sin UI y sin almacenamiento.
 * (Solo usa `import type`, así se puede probar con Node sin compilar).
 *
 * Reglas (ver PROPUESTA_MASCOTA_Y_MONETIZACION.md):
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

/** XP por cumplir el descanso y tiempo mínimo hasta la siguiente partida. */
export const REST_RULES: Record<RestLevel, { xp: number; minMs: number; label: string }> = {
  amarillo: { xp: 5, minMs: 15 * 60_000, label: 'una pausa de 15 minutos' },
  rojo: { xp: 15, minMs: 6 * 3_600_000, label: 'un descanso de 6 horas' },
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
  version: 1;
  puuid: string;
  bornAt: number;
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

/** Emblema del escudo de Mimo: el gesto de equipo que más repites (estilo, no habilidad). */
export type Emblem = 'brote' | 'batalla' | 'salvavidas' | 'sanador' | 'vigia';

/** Gestos de equipo. El texto se guarda en el libro, así que no conviene cambiarlo. */
const TEAM_GESTURES: { emblem: Exclude<Emblem, 'brote'>; reason: string; ok: (m: MatchSummary) => boolean }[] = [
  {
    emblem: 'batalla',
    reason: 'Participaste en la mitad de los asesinatos',
    ok: (m) => (m.killParticipation ?? 0) >= 0.5,
  },
  { emblem: 'salvavidas', reason: 'Salvaste a un aliado', ok: (m) => (m.savedAllies ?? 0) >= 1 },
  { emblem: 'sanador', reason: 'Curaste o protegiste a tu equipo', ok: (m) => (m.healShield ?? 0) >= 3000 },
  {
    emblem: 'vigia',
    reason: 'Diste buena visión',
    ok: (m) => m.durationSec > 0 && (m.visionScore ?? 0) / (m.durationSec / 60) >= 1.5,
  },
];

export function matchXp(m: MatchSummary): { xp: number; reasons: string[] } {
  if (m.afk || m.remake) return { xp: 0, reasons: [] };
  const reasons: string[] = [];
  let team = 0;
  for (const g of TEAM_GESTURES) {
    if (g.ok(m) && team < XP.teamMax) {
      team += XP.teamEach;
      reasons.push(g.reason);
    }
  }
  return { xp: XP.game + (m.win ? XP.win : 0) + team, reasons };
}

function matchScore(m: MatchSummary): number {
  const kda = (m.kills + m.assists) / Math.max(1, m.deaths);
  return kda + 2 * (m.killParticipation ?? 0) + (m.win ? 1 : 0);
}

/* ---------- Libro de Mimo ---------- */

export function newLedger(puuid: string, now: number, games: number): PetLedger {
  return {
    version: 1,
    puuid,
    bornAt: now,
    xp: 0,
    events: [{ kind: 'born', id: 'born', at: now, xp: 0, games }],
    processed: [],
  };
}

/**
 * Suma las partidas nuevas. Devuelve el MISMO objeto si no hay nada nuevo
 * (así se sabe que no hace falta guardarlo).
 */
export function applyMatches(ledger: PetLedger, matches: MatchSummary[]): PetLedger {
  const seen = new Set(ledger.processed);
  const fresh = matches.filter((m) => !seen.has(m.id)).sort((a, b) => a.endedAt - b.endedAt);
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

/** XP total para llegar a `level`. Pasar de L a L+1 cuesta 40 + 10·(L−1). */
export function xpForLevel(level: number): number {
  const n = level - 1;
  return 40 * n + 5 * n * (n - 1);
}

export function levelInfo(xp: number) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level += 1;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: xp - floor, needed: next - floor, progress: (xp - floor) / (next - floor) };
}

/** Cada etapa trae equipo nuevo. El equipo se gana con nivel, así que tampoco se pierde. */
export const STAGES = [
  { minLevel: 1, name: 'Brote', gear: 'un brote recién nacido' },
  { minLevel: 3, name: 'Aprendiz', gear: 'espada de madera' },
  { minLevel: 6, name: 'Escudero', gear: 'casco, escudo y espada de hierro' },
  { minLevel: 10, name: 'Guardián', gear: 'armadura, capa y espada de acero' },
  { minLevel: 15, name: 'Ancestral', gear: 'armadura dorada, espada rúnica y alas de luz' },
] as const;

export function stageFor(level: number): number {
  let stage = 0;
  STAGES.forEach((s, i) => {
    if (level >= s.minLevel) stage = i;
  });
  return stage;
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

export const MOOD_COPY: Record<MoodKey, { label: string; message: string }> = {
  feliz: { label: 'Feliz', message: '¡Mimo está feliz! Jugar en equipo le sienta bien.' },
  tranquilo: { label: 'Tranquilo', message: 'Mimo está tranquilo y listo para lo que venga.' },
  decaido: {
    label: 'Decaído',
    message: 'Mimo está algo decaído. Una pausa corta les vendría bien a los dos.',
  },
  triste: {
    label: 'Triste',
    message: 'Mimo está triste. Hoy fue duro: descansar también suma XP.',
  },
  cansado: {
    label: 'Agotado',
    message: 'Mimo está agotado. Si paras ahora y vuelves más tarde, gana XP de descanso.',
  },
  dormido: {
    label: 'Dormido',
    message: 'Mimo duerme mientras descansas. Se despertará con tu próxima partida.',
  },
};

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

export const EMBLEMS: Record<Emblem, { name: string; detail: string }> = {
  brote: { name: 'Brote', detail: 'Todavía no repites un gesto de equipo lo suficiente.' },
  batalla: { name: 'Compañero de batalla', detail: 'Participas en los asesinatos de tu equipo.' },
  salvavidas: { name: 'Salvavidas', detail: 'Salvas aliados a tiempo.' },
  sanador: { name: 'Sanador', detail: 'Curas y proteges a tu equipo.' },
  vigia: { name: 'Vigía', detail: 'Das visión a tu equipo.' },
};

/** El gesto de equipo más repetido en tus últimas `last` partidas (mínimo 3 veces). */
export function playStyle(events: PetEvent[], last = 20): Emblem {
  const counts = new Map<Emblem, number>();
  let seen = 0;
  for (const e of events) {
    if (e.kind !== 'match' || e.afk || e.remake) continue;
    if (++seen > last) break;
    for (const r of e.reasons) {
      const g = TEAM_GESTURES.find((x) => x.reason === r);
      if (g) counts.set(g.emblem, (counts.get(g.emblem) ?? 0) + 1);
    }
  }
  let best: Emblem = 'brote';
  let max = 2;
  for (const g of TEAM_GESTURES) {
    const c = counts.get(g.emblem) ?? 0;
    if (c > max) {
      best = g.emblem;
      max = c;
    }
  }
  return best;
}

export type Aura = 0 | 1 | 2 | 3;

/** El «poder» de Mimo: sube con el buen ánimo y la racha sin AFK, y se apaga si está mal o cansado. */
export function auraLevel(mood: MoodKey, streak: number): Aura {
  if (mood !== 'feliz' && mood !== 'tranquilo') return 0;
  const base = mood === 'feliz' ? 2 : 1;
  return Math.min(3, base + (streak >= 10 ? 1 : 0)) as Aura;
}

export const AURA_COPY: Record<Aura, string> = {
  0: 'Apagada',
  1: 'Suave',
  2: 'Fuerte',
  3: 'Radiante',
};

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
    label: rule.label,
    remainingMs: Math.max(0, rule.minMs - elapsed),
  };
}
