import { useQuery } from '@tanstack/react-query';

import { ApiError, getJson, isTransient } from './http';
import { useI18n } from './i18n';

/**
 * Data Dragon: CDN oficial y gratuita de Riot (sin clave) con datos e imágenes por versión.
 * https://developer.riotgames.com/docs/lol#data-dragon
 */
const DD = 'https://ddragon.leagueoflegends.com';

export type ChampionInfo = { id: string; name: string; title: string };
export type StaticData = { version: string; champions: Record<number, ChampionInfo> };

/** `locale`: idioma de Data Dragon según el teléfono (es_MX, en_US, pt_BR…). */
async function fetchStaticData(locale: string): Promise<StaticData> {
  const versions = await getJson<string[]>(`${DD}/api/versions.json`, { source: 'ddragon' });
  const version = versions[0];
  if (!version) throw new ApiError(200, 'badResponse', undefined, 'ddragon');
  const json = await getJson<{ data?: Record<string, { key: string; id: string; name: string; title: string }> }>(
    `${DD}/cdn/${version}/data/${locale}/champion.json`,
    { source: 'ddragon' },
  );
  if (!json.data) throw new ApiError(200, 'badResponse', undefined, 'ddragon');
  const champions: Record<number, ChampionInfo> = {};
  for (const c of Object.values(json.data)) {
    champions[Number(c.key)] = { id: c.id, name: c.name, title: c.title };
  }
  return { version, champions };
}

export function useStaticData() {
  const { ddragon } = useI18n();
  return useQuery({
    queryKey: ['ddragon', ddragon],
    queryFn: () => fetchStaticData(ddragon),
    staleTime: 6 * 60 * 60 * 1000,
    gcTime: Infinity,
    retry: (count, error) => isTransient(error) && count < 2,
  });
}

/** Arte vertical (308×560): ideal para la tarjeta del campeón principal. */
export const championLoadingArt = (id: string, skin = 0) =>
  `${DD}/cdn/img/champion/loading/${id}_${skin}.jpg`;

/** Splash horizontal completo (1215×717). */
export const championSplashArt = (id: string, skin = 0) =>
  `${DD}/cdn/img/champion/splash/${id}_${skin}.jpg`;

export const championIcon = (version: string, id: string) =>
  `${DD}/cdn/${version}/img/champion/${id}.png`;

export const profileIcon = (version: string, iconId: number) =>
  `${DD}/cdn/${version}/img/profileicon/${iconId}.png`;

/** Emblemas de rango desde CommunityDragon (proyecto comunitario, no oficial). */
export const rankEmblem = (tier: string) =>
  `https://raw.communitydragon.org/latest/plugins/rcp-fe-lol-static-assets/global/default/images/ranked-emblem/emblem-${tier.toLowerCase()}.png`;
