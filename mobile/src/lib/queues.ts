/** Nombres en español de las colas más comunes (IDs de queues.json de Riot). */
const QUEUE_NAMES: Record<number, string> = {
  0: 'Personalizada',
  400: 'Normal · Reclutamiento',
  420: 'Clasificatoria Solo/Dúo',
  430: 'Normal · A ciegas',
  440: 'Clasificatoria Flexible',
  450: 'ARAM',
  480: 'Partida rápida',
  490: 'Juego rápido',
  700: 'Clash',
  720: 'Clash ARAM',
  870: 'Cooperativo vs. IA',
  880: 'Cooperativo vs. IA',
  890: 'Cooperativo vs. IA',
  900: 'ARURF',
  1020: 'Uno para todos',
  1300: 'Nexus Blitz',
  1400: 'Libro de definitivas',
  1700: 'Arena',
  1710: 'Arena',
  1900: 'URF',
  2300: 'Brawl',
  2400: 'ARAM: Caos',
};

const MODE_NAMES: Record<string, string> = {
  CLASSIC: 'Grieta del Invocador',
  ARAM: 'ARAM',
  CHERRY: 'Arena',
  URF: 'URF',
  ONEFORALL: 'Uno para todos',
  NEXUSBLITZ: 'Nexus Blitz',
  ULTBOOK: 'Libro de definitivas',
  SWIFTPLAY: 'Partida rápida',
};

export function queueName(queueId: number, gameMode: string): string {
  return QUEUE_NAMES[queueId] ?? MODE_NAMES[gameMode] ?? 'Otra modalidad';
}

export const RANKED_QUEUES = new Set([420, 440]);
export const ARENA_QUEUES = new Set([1700, 1710]);
