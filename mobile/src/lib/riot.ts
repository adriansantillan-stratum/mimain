/**
 * Cliente de la API de Riot a través de NUESTRO proxy (Cloudflare Worker).
 * La clave de Riot nunca viaja en la app: el proxy la añade en el servidor.
 */
import { getClientId } from './clientId';
import { ApiError, getJson } from './http';

export { ApiError };

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

export const hasApi = API_URL.length > 0;

/** Dirección completa de una ruta del proxy (por ejemplo, `/rso/start`). */
export const proxyUrl = (path: string) => `${API_URL}${path}`;

/** Consulta a Riot por el proxy. Los errores llegan tipados (ver `http.ts` y `errorInfo`). */
export async function riotGet<T>(
  route: string,
  pathSegments: (string | number)[],
  query?: Record<string, string | number>,
): Promise<T> {
  if (!hasApi) throw new ApiError(0, 'noServer', undefined, 'proxy');
  const path = pathSegments.map((s) => encodeURIComponent(String(s))).join('/');
  const qs = query
    ? '?' + Object.entries(query).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')
    : '';
  return getJson<T>(`${API_URL}/v1/${route}/${path}${qs}`, {
    source: 'riot',
    headers: { 'X-MiMain-Client': await getClientId() },
  });
}

/* ---------- Tipos (solo los campos que usa la app) ---------- */

export type RiotAccount = { puuid: string; gameName: string; tagLine: string };

export type SummonerDto = { puuid: string; profileIconId: number; summonerLevel: number };

export type LeagueEntryDto = {
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
};

export type ChampionMasteryDto = {
  championId: number;
  championLevel: number;
  championPoints: number;
};

export type ParticipantDto = {
  puuid: string;
  championId: number;
  kills: number;
  deaths: number;
  assists: number;
  win: boolean;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  placement?: number;
  gameEndedInEarlySurrender?: boolean;
  /** Riot marca si el jugador estuvo AFK (lo usa la mascota). */
  wasAfk?: boolean;
  visionScore?: number;
  challenges?: {
    killParticipation?: number;
    saveAllyFromDeath?: number;
    effectiveHealAndShielding?: number;
    teamDamagePercentage?: number;
  };
};

export type MatchDto = {
  metadata: { matchId: string };
  info: {
    gameCreation: number;
    gameDuration: number;
    gameEndTimestamp?: number;
    gameMode: string;
    queueId: number;
    participants: ParticipantDto[];
  };
};
