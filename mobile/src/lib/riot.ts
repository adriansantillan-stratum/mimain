/**
 * Cliente de la API de Riot a través de NUESTRO proxy (Cloudflare Worker).
 * La clave de Riot nunca viaja en la app: el proxy la añade en el servidor.
 */
import { getClientId } from './clientId';

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');

export const hasApi = API_URL.length > 0;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public retryAfter?: number,
  ) {
    super(message);
  }
}

function messageFor(status: number, retryAfter?: number): string {
  switch (status) {
    case 404:
      return 'No encontramos esa cuenta o dato en este servidor.';
    case 429:
      return `Demasiadas consultas seguidas. Intenta de nuevo en ${retryAfter ?? 'unos'} segundos.`;
    case 401:
    case 403:
      return 'La clave de Riot del servidor no es válida o caducó (las claves de desarrollo duran 24 h).';
    case 500:
      return 'El servidor no tiene configurada la clave de Riot.';
    default:
      return status >= 500 ? 'Riot no responde en este momento. Intenta más tarde.' : `Error ${status}.`;
  }
}

export async function riotGet<T>(
  route: string,
  pathSegments: (string | number)[],
  query?: Record<string, string | number>,
): Promise<T> {
  if (!hasApi) throw new ApiError(0, 'No hay un servidor configurado. Usa el modo demo.');
  const path = pathSegments.map((s) => encodeURIComponent(String(s))).join('/');
  const qs = query
    ? '?' + Object.entries(query).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')
    : '';
  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1/${route}/${path}${qs}`, {
      headers: { 'X-MiMain-Client': await getClientId() },
    });
  } catch {
    throw new ApiError(0, 'Sin conexión. Revisa tu internet.');
  }
  if (!res.ok) {
    const retry = Number(res.headers.get('Retry-After')) || undefined;
    throw new ApiError(res.status, messageFor(res.status, retry), retry);
  }
  return (await res.json()) as T;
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
