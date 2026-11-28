/**
 * Idioma de la app: sigue el del teléfono (expo-localization) y cambia en vivo si el
 * jugador lo cambia en los ajustes. Idiomas: español, inglés y portugués; cualquier otro
 * usa inglés. El país del teléfono elige el servidor por defecto y el idioma de Data Dragon.
 */
import { getLocales, useLocales, type Locale } from 'expo-localization';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import type { StressReason } from '../analysis';
import { ApiError, errorCase, type ErrorCase } from '../http';
import { en } from './en';
import { es, type Dict } from './es';
import { pt } from './pt';

export type { Dict };
export type Lang = 'es' | 'en' | 'pt';

const DICTS: Record<Lang, Dict> = { es, en, pt };
/** Para idiomas sin traducción: el inglés es el más entendido entre jugadores de LoL. */
const FALLBACK: Lang = 'en';

const isLang = (code: string | null | undefined): code is Lang => code === 'es' || code === 'en' || code === 'pt';

export type I18n = {
  L: Dict;
  lang: Lang;
  /** País del teléfono (ISO 3166, p. ej. «PE»), o null si no se sabe. */
  region: string | null;
  /** Etiqueta BCP 47 para `Intl` y `toLocaleString` (p. ej. «es-PE»). */
  tag: string;
  /** Idioma de los nombres de campeones en Data Dragon (p. ej. «es_MX»). */
  ddragon: string;
};

function ddragonLocale(lang: Lang, region: string | null): string {
  if (lang === 'es') return region === 'ES' ? 'es_ES' : 'es_MX';
  if (lang === 'pt') return 'pt_BR';
  return region === 'GB' ? 'en_GB' : 'en_US';
}

/** Elige el primer idioma preferido que tengamos (si el primero es francés y el segundo español, español). */
export function resolveI18n(locales: Locale[], override: Lang | null = null): I18n {
  // El país: el primero que sea un país de verdad («es-419» es «Latinoamérica», no un país).
  const region =
    locales.map((l) => l.regionCode?.toUpperCase()).find((r): r is string => !!r && /^[A-Z]{2}$/.test(r)) ?? null;
  const match = locales.find((l) => isLang(l.languageCode?.toLowerCase()));
  const lang: Lang = override ?? (match ? (match.languageCode!.toLowerCase() as Lang) : FALLBACK);
  const tag = override ?? match?.languageTag ?? 'en-US';
  return { L: DICTS[lang], lang, region, tag, ddragon: ddragonLocale(lang, region) };
}

/** Solo en desarrollo y en web: `?lang=en` para revisar otro idioma sin cambiar el sistema. */
function devOverride(): Lang | null {
  if (!__DEV__ || Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const value = new URLSearchParams(window.location.search).get('lang');
  return isLang(value) ? value : null;
}

const I18nContext = createContext<I18n>(resolveI18n(getLocales()));

export function I18nProvider({ children }: { children: ReactNode }) {
  const locales = useLocales();
  const [override] = useState(devOverride);
  const value = useMemo(() => resolveI18n(locales, override), [locales, override]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
export const useStrings = () => useContext(I18nContext).L;

/* ---------- Textos que dependen de datos ---------- */

export { errorCase, type ErrorCase };

export type ErrorInfo = { case: ErrorCase; title: string; message: string; code?: string };

/** Título, mensaje y código (si hubo respuesta HTTP) para mostrarle al jugador. */
export function errorInfo(error: unknown, L: Dict): ErrorInfo {
  const which = errorCase(error);
  const api = error instanceof ApiError ? error : undefined;
  const code = api && api.status > 0 ? L.errors.code(`HTTP ${api.status}`) : undefined;
  const seconds = api?.retryAfter ?? 60;
  const copy = L.errors[which];
  const message = typeof copy.message === 'function' ? copy.message(seconds) : copy.message;
  return { case: which, title: copy.title, message, code };
}

/** Solo el mensaje (para errores en línea, como en el login). */
export const errorText = (error: unknown, L: Dict) => errorInfo(error, L).message;

export function reasonText(r: StressReason, L: Dict): string {
  switch (r.kind) {
    case 'lossStreak':
      return L.reasons.lossStreak(r.n);
    case 'losses':
      return L.reasons.losses(r.n);
    case 'hours':
      return L.reasons.hours(r.n);
    case 'longSession':
      return L.reasons.longSession;
    case 'heavyDeaths':
      return L.reasons.heavyDeaths(r.n);
  }
}
