/**
 * Lógica pura (sin red ni UI): resumen de partidas, campeón principal y
 * sugerencia de «nivel de estrés». Fácil de probar y de mover al backend después.
 */
import { percent } from './format';
import { ARENA_QUEUES, RANKED_QUEUES } from './queues';
import type { MatchDto } from './riot';

export type MatchSummary = {
  id: string;
  queueId: number;
  gameMode: string;
  endedAt: number;
  durationSec: number;
  championId: number;
  win: boolean;
  remake: boolean;
  kills: number;
  deaths: number;
  assists: number;
  cs: number;
  placement?: number;
  /** Campos para la mascota. Opcionales: Riot no siempre los envía. */
  afk?: boolean;
  killParticipation?: number;
  savedAllies?: number;
  healShield?: number;
  visionScore?: number;
};

export type RankInfo = { tier: string; division: string; lp: number; wins: number; losses: number };

export type Profile = {
  gameName: string;
  tagLine: string;
  platform: string;
  puuid: string;
  iconId: number;
  level: number;
  solo?: RankInfo;
  flex?: RankInfo;
  topMastery?: { championId: number; level: number; points: number };
  matches: MatchSummary[];
  demo?: boolean;
};

export function summarizeMatch(match: MatchDto, puuid: string): MatchSummary | null {
  const me = match.info.participants.find((p) => p.puuid === puuid);
  if (!me) return null;
  // Partidas recientes: gameDuration en segundos; muy antiguas (sin gameEndTimestamp): en ms.
  const durationSec = match.info.gameEndTimestamp
    ? match.info.gameDuration
    : Math.round(match.info.gameDuration / 1000);
  const isArena = ARENA_QUEUES.has(match.info.queueId) && !!me.placement;
  return {
    id: match.metadata.matchId,
    queueId: match.info.queueId,
    gameMode: match.info.gameMode,
    endedAt: match.info.gameEndTimestamp ?? match.info.gameCreation + durationSec * 1000,
    durationSec,
    championId: me.championId,
    win: isArena ? me.placement! <= 4 : me.win,
    remake: me.gameEndedInEarlySurrender === true || durationSec < 240,
    kills: me.kills,
    deaths: me.deaths,
    assists: me.assists,
    cs: me.totalMinionsKilled + me.neutralMinionsKilled,
    placement: isArena ? me.placement : undefined,
    afk: me.wasAfk === true,
    killParticipation: me.challenges?.killParticipation,
    savedAllies: me.challenges?.saveAllyFromDeath,
    healShield: me.challenges?.effectiveHealAndShielding,
    visionScore: me.visionScore,
  };
}

/* ---------- Campeón principal ---------- */

export type MainChampion = {
  championId: number;
  source: 'ranked' | 'mastery' | 'recent';
  games?: number;
  wins?: number;
  masteryLevel?: number;
  masteryPoints?: number;
};

/**
 * Regla del boceto: el más jugado en clasificatoria (desempate: mejor % de victorias).
 * Sin suficientes clasificatorias recientes → el de mayor maestría → el más jugado reciente.
 */
export function pickMainChampion(profile: Profile, minRankedGames = 3): MainChampion | null {
  const valid = profile.matches.filter((m) => !m.remake);
  const ranked = valid.filter((m) => RANKED_QUEUES.has(m.queueId));

  const best = (list: MatchSummary[]) => {
    const stats = new Map<number, { games: number; wins: number }>();
    for (const m of list) {
      const s = stats.get(m.championId) ?? { games: 0, wins: 0 };
      s.games += 1;
      s.wins += m.win ? 1 : 0;
      stats.set(m.championId, s);
    }
    return [...stats.entries()].sort(
      ([, a], [, b]) => b.games - a.games || b.wins / b.games - a.wins / a.games,
    )[0];
  };

  if (ranked.length >= minRankedGames) {
    const [championId, s] = best(ranked);
    return { championId, source: 'ranked', games: s.games, wins: s.wins };
  }
  if (profile.topMastery) {
    return {
      championId: profile.topMastery.championId,
      source: 'mastery',
      masteryLevel: profile.topMastery.level,
      masteryPoints: profile.topMastery.points,
    };
  }
  if (valid.length > 0) {
    const [championId, s] = best(valid);
    return { championId, source: 'recent', games: s.games, wins: s.wins };
  }
  return null;
}

/* ---------- Sesión actual y nivel de estrés ---------- */

export type SessionStats = {
  games: number;
  minutes: number;
  wins: number;
  losses: number;
  lossStreak: number;
  /**
   * Partidas de la sesión en las que moriste bastante más que en TUS partidas anteriores
   * (solo te compara contigo, nunca con otros jugadores).
   */
  heavyDeaths: number;
  /** Minutos desde que terminó la última partida (null si no hay partidas). */
  idleMinutes: number | null;
};

/** Muertes «de costumbre» = la mediana de tus partidas fuera de la sesión (sin Arena). */
function countHeavyDeaths(session: MatchSummary[], others: MatchSummary[]): number {
  const usual = others
    .filter((m) => m.placement === undefined)
    .map((m) => m.deaths)
    .sort((a, b) => a - b);
  if (usual.length < 5) return 0;
  const median = usual[Math.floor(usual.length / 2)];
  const limit = Math.max(median + 3, median * 1.5);
  return session.filter((m) => m.placement === undefined && m.deaths >= limit).length;
}

/**
 * «Sesión actual»: partidas encadenadas con pausas cortas (≤ 30 min) cuya última
 * terminó hace poco (≤ 90 min). No se reinicia a medianoche, como pasaría con «hoy».
 */
export function currentSession(
  matches: MatchSummary[],
  now = Date.now(),
  maxIdleMin = 90,
  maxGapMin = 30,
): SessionStats {
  const sorted = matches.filter((m) => !m.remake).sort((a, b) => b.endedAt - a.endedAt);
  const idleMinutes = sorted.length ? Math.max(0, Math.round((now - sorted[0].endedAt) / 60000)) : null;
  const session: MatchSummary[] = [];
  if (idleMinutes !== null && idleMinutes <= maxIdleMin) {
    session.push(sorted[0]);
    for (const older of sorted.slice(1)) {
      const newer = session[session.length - 1];
      const newerStart = newer.endedAt - newer.durationSec * 1000;
      if (newerStart - older.endedAt > maxGapMin * 60000) break;
      session.push(older);
    }
  }
  let lossStreak = 0;
  for (const m of session) {
    if (m.win) break;
    lossStreak += 1;
  }
  const wins = session.filter((m) => m.win).length;
  const inSession = new Set(session.map((m) => m.id));
  return {
    games: session.length,
    minutes: session.reduce((sum, m) => sum + m.durationSec / 60, 0),
    wins,
    losses: session.length - wins,
    lossStreak,
    heavyDeaths: countHeavyDeaths(
      session,
      sorted.filter((m) => !inSession.has(m.id)),
    ),
    idleMinutes,
  };
}

export type StressLevel = 'verde' | 'amarillo' | 'rojo';

const ORDER: Record<StressLevel, number> = { verde: 0, amarillo: 1, rojo: 2 };

/** Sugerencia automática a partir de la actividad de hoy (umbrales orientativos). */
export function suggestLevel(s: SessionStats): { level: StressLevel; reasons: string[] } {
  const reasons: string[] = [];
  let level: StressLevel = 'verde';
  const raise = (to: StressLevel, reason: string) => {
    reasons.push(reason);
    if (ORDER[to] > ORDER[level]) level = to;
  };

  if (s.lossStreak >= 3) raise('rojo', `Llevas ${s.lossStreak} derrotas seguidas.`);
  else if (s.lossStreak === 2) raise('amarillo', 'Llevas 2 derrotas seguidas.');

  if (s.losses >= 5) raise('rojo', `Sumas ${s.losses} derrotas en esta sesión.`);
  else if (s.losses >= 3) raise('amarillo', `Sumas ${s.losses} derrotas en esta sesión.`);

  const hours = s.minutes / 60;
  if (s.minutes >= 180) raise('rojo', `Llevas más de ${Math.floor(hours)} horas de juego seguidas.`);
  else if (s.minutes >= 90) raise('amarillo', 'Llevas más de hora y media de juego seguida.');

  // Señal de rendimiento, solo como pista suave: nunca sube a rojo por sí sola.
  if (s.heavyDeaths >= 2) {
    raise('amarillo', `En ${s.heavyDeaths} partidas de esta sesión moriste bastante más que de costumbre.`);
  }

  return { level, reasons };
}

/** > 0 si `a` es un nivel más alto que `b`. */
export function compareLevels(a: StressLevel, b: StressLevel): number {
  return ORDER[a] - ORDER[b];
}

/** El siguiente nivel: lo que se OFRECE (nunca se impone) cuando tus partidas sugieren más. */
export function nextLevel(level: StressLevel): StressLevel {
  return level === 'verde' ? 'amarillo' : 'rojo';
}

export const LEVEL_COPY: Record<
  StressLevel,
  { label: string; feeling: string; title: string; message: string }
> = {
  verde: {
    label: 'Verde',
    feeling: 'Tranquilo y con energía',
    title: 'Puedes seguir, a tu ritmo',
    message:
      'Qué bueno que te sientas bien. Si sigues jugando, toma agua, estírate entre partidas y no te saltes las comidas.',
  },
  amarillo: {
    label: 'Amarillo',
    feeling: 'Algo tenso o cansado',
    title: 'Buen momento para una pausa',
    message:
      'Una pausa de 10 a 15 minutos ayuda a despejarte: levántate, respira y toma agua. Si vuelves, considera una partida normal o un ARAM antes de otra clasificatoria.',
  },
  rojo: {
    label: 'Rojo',
    feeling: 'Estresado o frustrado',
    title: 'Hoy conviene parar',
    message:
      'Jugar con frustración suele traer más derrotas y malos ratos. Cerrar sesión ahora protege tu ánimo y tu LP. Mañana será otra partida.',
  },
};

export function winRate(wins: number, losses: number): number {
  return percent(wins, wins + losses);
}
