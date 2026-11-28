/**
 * Perfil FICTICIO para probar el diseño sin clave de Riot.
 * Se muestra siempre con la etiqueta «DEMO».
 */
import type { MatchSummary, Profile } from './analysis';

// [campeón, cola, victoria, K, D, A, minutos]
type Row = [number, number, boolean, number, number, number, number];

const TODAY: Row[] = [
  [103, 420, false, 4, 7, 6, 31], // Ahri
  [103, 420, false, 2, 6, 9, 27],
  [222, 420, true, 11, 3, 8, 29], // Jinx
  [103, 420, false, 5, 8, 4, 34],
];

const PREVIOUS: Row[] = [
  [103, 420, true, 9, 2, 7, 26],
  [412, 450, true, 2, 9, 27, 19], // Thresh
  [103, 420, true, 7, 4, 10, 30],
  [64, 440, false, 1, 5, 2, 33], // Lee Sin (AFK: lo usa la mascota)
  [103, 420, true, 12, 3, 6, 28],
  [222, 420, true, 8, 5, 9, 32],
  [99, 400, false, 3, 6, 11, 25], // Lux
  [103, 420, true, 6, 1, 12, 24],
  [157, 450, false, 10, 12, 8, 21], // Yasuo
  [103, 420, true, 8, 4, 5, 35],
  [81, 420, false, 4, 6, 7, 29], // Ezreal
  [103, 420, true, 10, 5, 9, 31],
  [222, 440, true, 9, 4, 6, 27],
  [103, 420, false, 0, 0, 0, 3], // remake
  [412, 420, true, 1, 4, 19, 30],
  [103, 420, true, 7, 3, 8, 26],
];

/** Índices de PREVIOUS con AFK, y campeones de apoyo (curan, salvan y dan más visión). */
const AFK_PREVIOUS = new Set([3]);
const SUPPORTS = new Set([412, 99]); // Thresh, Lux

function toMatch(row: Row, endedAt: number, i: number, afk = false): MatchSummary {
  const [championId, queueId, win, kills, deaths, assists, minutes] = row;
  const support = SUPPORTS.has(championId);
  return {
    afk,
    killParticipation: Math.min(0.9, (kills + assists) / (kills + assists + 12)),
    savedAllies: support && win ? 1 : 0,
    healShield: support ? 4200 : 600,
    visionScore: Math.round(minutes * (support ? 2.1 : 0.9)),
    id: `DEMO_${i}`,
    queueId,
    gameMode: queueId === 450 ? 'ARAM' : 'CLASSIC',
    endedAt,
    durationSec: minutes * 60,
    championId,
    win,
    remake: minutes < 4,
    kills,
    deaths,
    assists,
    cs: queueId === 450 ? 0 : Math.round(minutes * (6 + (i % 3))),
  };
}

/** `gameName` y `platform` salen de la cuenta demo guardada (nombre traducido y servidor del país). */
export function buildDemoProfile(now = Date.now(), gameName = 'Invocador', platform = 'la1'): Profile {
  const matches: MatchSummary[] = [];
  let end = now - 20 * 60 * 1000;
  TODAY.forEach((row, i) => {
    matches.push(toMatch(row, end, i));
    end -= (row[6] + 6) * 60 * 1000;
  });
  PREVIOUS.forEach((row, i) => {
    const day = 1 + Math.floor(i / 3);
    const ended = now - day * 86_400_000 - (i % 3) * 40 * 60 * 1000;
    matches.push(toMatch(row, ended, TODAY.length + i, AFK_PREVIOUS.has(i)));
  });

  return {
    gameName,
    tagLine: 'DEMO',
    platform,
    puuid: 'demo',
    iconId: 23,
    level: 187,
    solo: { tier: 'EMERALD', division: 'II', lp: 54, wins: 41, losses: 35 },
    topMastery: { championId: 103, level: 24, points: 412_350 },
    matches,
    demo: true,
  };
}
