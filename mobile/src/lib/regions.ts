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

/** Países (ISO 3166) y el servidor de LoL que Riot les asigna. */
const COUNTRY_PLATFORM: Record<string, string> = {};
const assign = (platform: string, countries: string) => {
  for (const c of countries.split(' ')) COUNTRY_PLATFORM[c] = platform;
};
assign('la1', 'MX GT SV HN NI CR PA BZ CU DO PR HT JM TT BS BB CO VE EC PE');
assign('la2', 'AR CL UY PY BO');
assign('na1', 'US CA');
assign('br1', 'BR');
assign('euw1', 'GB IE FR DE ES PT IT NL BE LU AT CH MT MC AD LI SM VA');
assign('eun1', 'NO SE FI DK IS PL CZ SK HU RO BG GR HR SI RS BA ME MK AL EE LV LT CY MD UA');
assign('tr1', 'TR');
assign('kr', 'KR');
assign('jp1', 'JP');
assign('oc1', 'AU NZ');

/**
 * Servidor por defecto según el país del teléfono. Si el país no tiene servidor en la
 * lista, se usa el idioma. Es solo el punto de partida: el jugador puede cambiarlo y,
 * al entrar, Riot informa su servidor real.
 */
export function platformForRegion(region: string | null, lang: string): string {
  const byCountry = region ? COUNTRY_PLATFORM[region] : undefined;
  if (byCountry) return byCountry;
  if (lang === 'pt') return 'br1';
  if (lang === 'es') return 'la1';
  return 'na1';
}
