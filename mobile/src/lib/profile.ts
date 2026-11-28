import { useQuery } from '@tanstack/react-query';

import { summarizeMatch, type MatchSummary, type Profile, type RankInfo } from './analysis';
import { buildDemoProfile } from './demo';
import { isTransient } from './http';
import { getPlatform, PLATFORMS } from './regions';
import {
  ApiError,
  riotGet,
  type ChampionMasteryDto,
  type LeagueEntryDto,
  type MatchDto,
  type RiotAccount,
  type SummonerDto,
} from './riot';
import type { SavedAccount } from './storage';

const MATCH_COUNT = 20;

/** Las partidas terminadas no cambian: se guardan en memoria para no repetir consultas. */
const matchCache = new Map<string, MatchSummary | null>();

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  });
  await Promise.all(workers);
  return results;
}

export function lookupAccount(gameName: string, tagLine: string, platformId: string) {
  const p = getPlatform(platformId);
  return riotGet<RiotAccount>(p.accountRoute, [
    'riot', 'account', 'v1', 'accounts', 'by-riot-id', gameName, tagLine,
  ]);
}

/** Servidor donde juega la cuenta (ACCOUNT-V1 «active region»). Si falla, se usa el elegido. */
export async function detectPlatform(puuid: string, platformId: string): Promise<string | undefined> {
  try {
    const res = await riotGet<{ region?: string }>(getPlatform(platformId).accountRoute, [
      'riot', 'account', 'v1', 'region', 'by-game', 'lol', 'by-puuid', puuid,
    ]);
    const id = res.region?.toLowerCase();
    return PLATFORMS.some((p) => p.id === id) ? id : undefined;
  } catch {
    return undefined;
  }
}

async function resolveAccount(saved: SavedAccount): Promise<RiotAccount> {
  const p = getPlatform(saved.platform);
  if (saved.puuid) {
    try {
      // Por PUUID: sigue funcionando aunque el jugador cambie su Riot ID.
      return await riotGet<RiotAccount>(p.accountRoute, [
        'riot', 'account', 'v1', 'accounts', 'by-puuid', saved.puuid,
      ]);
    } catch (e) {
      // Un PUUID de otra clave de Riot no se puede descifrar (400): se busca por Riot ID.
      if (!(e instanceof ApiError) || ![400, 404].includes(e.status)) throw e;
    }
  }
  return lookupAccount(saved.gameName, saved.tagLine, saved.platform);
}

function toRank(entry?: LeagueEntryDto): RankInfo | undefined {
  if (!entry) return undefined;
  return {
    tier: entry.tier,
    division: entry.rank,
    lp: entry.leaguePoints,
    wins: entry.wins,
    losses: entry.losses,
  };
}

export async function fetchProfile(saved: SavedAccount): Promise<Profile> {
  const p = getPlatform(saved.platform);
  const account = await resolveAccount(saved);
  const puuid = account.puuid;

  const [summoner, entries, mastery, ids] = await Promise.all([
    riotGet<SummonerDto>(p.id, ['lol', 'summoner', 'v4', 'summoners', 'by-puuid', puuid]),
    riotGet<LeagueEntryDto[]>(p.id, ['lol', 'league', 'v4', 'entries', 'by-puuid', puuid]),
    riotGet<ChampionMasteryDto[]>(
      p.id,
      ['lol', 'champion-mastery', 'v4', 'champion-masteries', 'by-puuid', puuid, 'top'],
      { count: 1 },
    ).catch(() => [] as ChampionMasteryDto[]),
    riotGet<string[]>(p.matchRoute, ['lol', 'match', 'v5', 'matches', 'by-puuid', puuid, 'ids'], {
      start: 0,
      count: MATCH_COUNT,
    }),
  ]);

  let firstError: unknown;
  let failedMatches = 0;
  const matches = await mapLimit(ids, 4, async (id) => {
    if (matchCache.has(id)) return matchCache.get(id) ?? null;
    try {
      const dto = await riotGet<MatchDto>(p.matchRoute, ['lol', 'match', 'v5', 'matches', id]);
      const summary = summarizeMatch(dto, puuid);
      matchCache.set(id, summary);
      return summary;
    } catch (e) {
      firstError ??= e;
      failedMatches++;
      return null;
    }
  });
  const valid = matches.filter((m): m is MatchSummary => m !== null);
  if (valid.length === 0 && firstError) throw firstError;

  const top = mastery[0];
  return {
    gameName: account.gameName,
    tagLine: account.tagLine,
    platform: p.id,
    puuid,
    iconId: summoner.profileIconId,
    level: summoner.summonerLevel,
    solo: toRank(entries.find((e) => e.queueType === 'RANKED_SOLO_5x5')),
    flex: toRank(entries.find((e) => e.queueType === 'RANKED_FLEX_SR')),
    topMastery: top
      ? { championId: top.championId, level: top.championLevel, points: top.championPoints }
      : undefined,
    matches: valid.sort((a, b) => b.endedAt - a.endedAt),
    failedMatches,
    requestedMatches: ids.length,
  };
}

export function useProfile(saved: SavedAccount | null | undefined) {
  return useQuery({
    queryKey: ['profile', saved?.platform, saved?.gameName, saved?.tagLine, saved?.demo ?? false],
    queryFn: () =>
      saved!.demo
        ? Promise.resolve(buildDemoProfile(Date.now(), saved!.gameName, saved!.platform))
        : fetchProfile(saved!),
    enabled: !!saved,
    staleTime: 2 * 60 * 1000,
    // Solo reintenta lo pasajero (sin conexión, tiempo agotado, 5xx); nunca un 4xx.
    retry: (count, err) => isTransient(err) && count < 2,
  });
}
