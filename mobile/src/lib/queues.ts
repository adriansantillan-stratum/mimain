import type { Dict } from './i18n/es';

/** Nombre de la cola en el idioma del teléfono (IDs de queues.json de Riot). */
export function queueName(queueId: number, gameMode: string, L: Dict): string {
  return L.queues.names[queueId] ?? L.queues.modes[gameMode] ?? L.queues.other;
}

export const RANKED_QUEUES = new Set([420, 440]);
export const ARENA_QUEUES = new Set([1700, 1710]);
