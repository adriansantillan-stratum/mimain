/**
 * Paleta inspirada en la estética de League of Legends (azul noche + dorado),
 * sin copiar marcos, tipografías ni logotipos propiedad de Riot Games.
 */
export const Colors = {
  bg: '#010A13',
  bgSoft: '#0A1428',
  panel: 'rgba(1, 10, 19, 0.72)',
  panelBorder: 'rgba(200, 170, 110, 0.35)',
  gold: '#C8AA6E',
  goldLight: '#F0E6D2',
  goldDark: '#785A28',
  text: '#F0E6D2',
  textDim: '#A09B8C',
  textMuted: '#5B5A56',
  hextech: '#0AC8B9',
  win: '#0AC8B9',
  loss: '#E84057',
  remake: '#5B5A56',
  verde: '#2FBF71',
  amarillo: '#F2C94C',
  rojo: '#E84057',
} as const;

export const Fonts = {
  display: 'Cinzel_700Bold',
  displayRegular: 'Cinzel_400Regular',
} as const;

export type Tier =
  | 'IRON'
  | 'BRONZE'
  | 'SILVER'
  | 'GOLD'
  | 'PLATINUM'
  | 'EMERALD'
  | 'DIAMOND'
  | 'MASTER'
  | 'GRANDMASTER'
  | 'CHALLENGER'
  | 'UNRANKED';

type TierStyle = { name: string; accent: string; deep: string };

/** Color de fondo según el nivel de Solo/Dúo (pedido en el boceto del MVP). */
export const TierStyles: Record<Tier, TierStyle> = {
  IRON: { name: 'Hierro', accent: '#7A716B', deep: '#2B2523' },
  BRONZE: { name: 'Bronce', accent: '#B06C48', deep: '#3A1E12' },
  SILVER: { name: 'Plata', accent: '#A7B6BE', deep: '#2E3A40' },
  GOLD: { name: 'Oro', accent: '#E0AE4C', deep: '#4A3410' },
  PLATINUM: { name: 'Platino', accent: '#43BFB1', deep: '#0F3A36' },
  EMERALD: { name: 'Esmeralda', accent: '#2BB673', deep: '#0B3A23' },
  DIAMOND: { name: 'Diamante', accent: '#7A93FF', deep: '#1A2260' },
  MASTER: { name: 'Maestro', accent: '#B35CF2', deep: '#35104F' },
  GRANDMASTER: { name: 'Gran Maestro', accent: '#E5484D', deep: '#4A0F14' },
  CHALLENGER: { name: 'Retador', accent: '#F4D27A', deep: '#1C4E80' },
  UNRANKED: { name: 'Sin clasificar', accent: '#3A4250', deep: '#0A1428' },
};

export function tierStyle(tier: string | undefined): TierStyle {
  const key = (tier ?? 'UNRANKED').toUpperCase() as Tier;
  return TierStyles[key] ?? TierStyles.UNRANKED;
}

/** Las divisiones no aplican a Maestro, Gran Maestro y Retador. */
export function hasDivisions(tier: string | undefined): boolean {
  return !['MASTER', 'GRANDMASTER', 'CHALLENGER', 'UNRANKED', undefined].includes(tier as Tier);
}
