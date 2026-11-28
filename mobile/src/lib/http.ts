/**
 * Pedidos HTTP con errores tipados. Todo fallo termina en un `ApiError` que dice QUÉ pasó
 * (sin conexión, tiempo agotado, código 3xx/4xx/5xx o datos dañados) y DE DÓNDE vino
 * (nuestro proxy, Riot o Data Dragon). El texto para el jugador lo arma `errorInfo` (i18n).
 */

/** Quién respondió: nuestro proxy (Cloudflare), Riot (a través del proxy) o Data Dragon. */
export type ErrorSource = 'proxy' | 'riot' | 'ddragon';

/**
 * - `http`: llegó una respuesta con un código que no es 2xx.
 * - `noServer`: la app no tiene configurada la URL del proxy.
 * - `offline`: no hubo respuesta (sin internet, DNS, servidor caído).
 * - `timeout`: no respondió a tiempo.
 * - `badResponse`: llegó un 2xx, pero los datos vinieron vacíos o dañados.
 */
export type ErrorKind = 'http' | 'noServer' | 'offline' | 'timeout' | 'badResponse';

/** (Sin propiedades de parámetro: así este archivo se puede probar con Node sin compilar). */
export class ApiError extends Error {
  status: number;
  kind: ErrorKind;
  retryAfter?: number;
  source?: ErrorSource;
  /** El proxy avisó que no tiene configurada la clave de Riot. */
  missingKey: boolean;

  constructor(status: number, kind: ErrorKind = 'http', retryAfter?: number, source?: ErrorSource, missingKey = false) {
    super(kind === 'http' ? `HTTP ${status}` : kind);
    this.name = 'ApiError';
    this.status = status;
    this.kind = kind;
    this.retryAfter = retryAfter;
    this.source = source;
    this.missingKey = missingKey;
  }
}

const TIMEOUT_MS = 15_000;

/**
 * ¿Quién generó el error? El proxy responde `{ "error": "…" }`; Riot, `{ "status": { … } }`.
 * Una página HTML (error del borde de Cloudflare) cuenta como del proxy.
 */
function classify(body: string, requested: ErrorSource): { source: ErrorSource; missingKey: boolean } {
  if (requested !== 'riot') return { source: requested, missingKey: false };
  try {
    const json = JSON.parse(body) as { error?: unknown; status?: unknown };
    if (typeof json.error === 'string') return { source: 'proxy', missingKey: json.error.includes('RIOT_API_KEY') };
    if (json.status) return { source: 'riot', missingKey: false };
  } catch {
    // No es JSON.
  }
  return { source: 'proxy', missingKey: false };
}

/** GET que devuelve JSON o lanza un `ApiError` con el caso exacto. */
export async function getJson<T>(
  url: string,
  {
    source,
    headers,
    timeoutMs = TIMEOUT_MS,
    post,
  }: {
    source: ErrorSource;
    headers?: Record<string, string>;
    timeoutMs?: number;
    /** Si se indica, hace POST con este objeto como JSON. */
    post?: unknown;
  },
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const init: RequestInit =
    post === undefined
      ? { headers, signal: controller.signal }
      : {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(post),
          signal: controller.signal,
        };
  try {
    let res: Response;
    try {
      res = await fetch(url, init);
    } catch {
      throw new ApiError(0, controller.signal.aborted ? 'timeout' : 'offline', undefined, source);
    }
    let body: string;
    try {
      body = await res.text();
    } catch {
      throw new ApiError(res.status, controller.signal.aborted ? 'timeout' : 'badResponse', undefined, source);
    }
    if (!res.ok) {
      const retryAfter = Number(res.headers.get('Retry-After')) || undefined;
      const who = classify(body, source);
      throw new ApiError(res.status, 'http', retryAfter, who.source, who.missingKey);
    }
    try {
      const data = JSON.parse(body) as T;
      if (data === null || data === undefined) throw new Error('vacío');
      return data;
    } catch {
      throw new ApiError(res.status, 'badResponse', undefined, source);
    }
  } finally {
    clearTimeout(timer);
  }
}

export type ErrorCase =
  | 'offline'
  | 'timeout'
  | 'noServer'
  | 'redirect'
  | 'badRequest'
  | 'badKey'
  | 'notFound'
  | 'outdated'
  | 'tooManyDevice'
  | 'tooManyRiot'
  | 'client'
  | 'noKey'
  | 'riotError'
  | 'unreachable'
  | 'maintenance'
  | 'riotSlow'
  | 'server'
  | 'staticData'
  | 'badResponse'
  | 'unexpected';

/**
 * Qué pasó, según el tipo de fallo, el código HTTP y quién respondió. Cada caso tiene su
 * título y mensaje en `errors` de cada idioma:
 * - Sin respuesta: sin conexión o tiempo agotado. 2xx con datos vacíos o dañados: `badResponse`.
 * - 3xx: redirección inesperada (fetch sigue las normales, así que una 3xx aquí es rara).
 * - 4xx: del proxy, la app quedó vieja (pide algo que ya no se permite); de Riot, 400 consulta
 *   mala, 401/403 clave inválida o caducada, 404 no existe, 408 tiempo agotado, 429 límite.
 * - 5xx: 500 sin clave (proxy) o error interno (Riot), 502 no llega a Riot, 503 mantenimiento,
 *   504 Riot lento.
 */
export function errorCase(error: unknown): ErrorCase {
  if (!(error instanceof ApiError)) return 'unexpected';
  if (error.kind !== 'http') return error.kind;
  const { status, source } = error;
  if (status >= 300 && status < 400) return 'redirect';
  if (source === 'ddragon') return 'staticData';
  if (status === 429) return source === 'proxy' ? 'tooManyDevice' : 'tooManyRiot';
  if (status === 408) return 'timeout';
  if (status >= 400 && status < 500) {
    if (source === 'proxy') return 'outdated';
    if (status === 400) return 'badRequest';
    if (status === 401 || status === 403) return 'badKey';
    if (status === 404) return 'notFound';
    return 'client';
  }
  if (error.missingKey) return 'noKey';
  if (status === 500) return source === 'riot' ? 'riotError' : 'server';
  if (status === 502) return 'unreachable';
  if (status === 503) return 'maintenance';
  if (status === 504) return 'riotSlow';
  if (status >= 500) return 'server';
  return 'unexpected';
}

/** ¿Vale la pena reintentar solo? Sí ante fallos pasajeros; no ante 4xx ni falta de configuración. */
export function isTransient(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.kind === 'noServer') return false;
  if (error.kind !== 'http') return true;
  return error.status === 408 || (error.status >= 500 && !error.missingKey);
}
