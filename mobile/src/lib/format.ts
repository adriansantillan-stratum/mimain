import type { Dict } from './i18n/es';

export function timeAgo(timestamp: number, L: Dict, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - timestamp) / 60000));
  if (minutes < 1) return L.time.now;
  if (minutes < 60) return L.time.minutesAgo(minutes);
  const hours = Math.round(minutes / 60);
  if (hours < 24) return L.time.hoursAgo(hours);
  const days = Math.round(hours / 24);
  if (days === 1) return L.time.yesterday;
  if (days < 30) return L.time.daysAgo(days);
  return L.time.monthsAgo(Math.round(days / 30));
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatPlayTime(minutes: number, L: Dict): string {
  if (minutes < 60) return L.time.minutes(Math.round(minutes));
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m === 0 ? L.time.hours(h) : L.time.hoursMinutes(h, m);
}

/** «hace 2 h 10 min» el mismo día; después, «ayer», «hace 5 días», «hace 1 mes». */
export function formatIdle(minutes: number, L: Dict, now = Date.now()): string {
  if (minutes < 24 * 60) return L.time.ago(formatPlayTime(minutes, L));
  return timeAgo(now - minutes * 60000, L, now);
}

export function percent(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

export function startOfLocalDay(now = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
