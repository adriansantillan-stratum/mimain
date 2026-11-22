/**
 * Servidores de LoL (rutas de plataforma) y su ruta regional.
 * ACCOUNT-V1 y MATCH-V5 usan la ruta regional; LEAGUE, SUMMONER y MASTERY, la de plataforma.
 */
export type Platform = {
  id: string;
  label: string;
  /** Ruta regional para MATCH-V5. */
  matchRoute: 'americas' | 'europe' | 'asia' | 'sea';
  /** Ruta regional para ACCOUNT-V1 (no acepta `sea`). */
  accountRoute: 'americas' | 'europe' | 'asia';
  /**
   * Tag que Riot asignó por defecto en ese servidor al pasar de nombres de invocador
   * a Riot ID. Muchos jugadores lo conservan, así que se usa para autocompletar.
   */
  defaultTag: string;
};

export const PLATFORMS: Platform[] = [
  { id: 'la1', label: 'LAN', matchRoute: 'americas', accountRoute: 'americas', defaultTag: 'LAN' },
  { id: 'la2', label: 'LAS', matchRoute: 'americas', accountRoute: 'americas', defaultTag: 'LAS' },
  { id: 'na1', label: 'NA', matchRoute: 'americas', accountRoute: 'americas', defaultTag: 'NA1' },
  { id: 'br1', label: 'BR', matchRoute: 'americas', accountRoute: 'americas', defaultTag: 'BR1' },
  { id: 'euw1', label: 'EUW', matchRoute: 'europe', accountRoute: 'europe', defaultTag: 'EUW' },
  { id: 'eun1', label: 'EUNE', matchRoute: 'europe', accountRoute: 'europe', defaultTag: 'EUNE' },
  { id: 'tr1', label: 'TR', matchRoute: 'europe', accountRoute: 'europe', defaultTag: 'TR1' },
  { id: 'kr', label: 'KR', matchRoute: 'asia', accountRoute: 'asia', defaultTag: 'KR1' },
  { id: 'jp1', label: 'JP', matchRoute: 'asia', accountRoute: 'asia', defaultTag: 'JP1' },
  { id: 'oc1', label: 'OCE', matchRoute: 'sea', accountRoute: 'asia', defaultTag: 'OCE' },
];

export function getPlatform(id: string): Platform {
  return PLATFORMS.find((p) => p.id === id) ?? PLATFORMS[0];
}
