/**
 * MiMain · proxy de la API de Riot (Cloudflare Workers, plan gratuito).
 *
 * - Guarda la clave de Riot como secreto (`RIOT_API_KEY`): nunca viaja en la app.
 * - Solo deja pasar los endpoints que usa la app (lista blanca), para no
 *   funcionar como un proxy abierto ni como «data broker» (políticas de Riot).
 * - No procesa el JSON: lo transmite tal cual para gastar el mínimo de CPU.
 * - Limita las consultas por instalación de la app y por IP, para que nadie pueda
 *   gastar la cuota de la clave de Riot de todos (ver `checkLimits`).
 * - «Entrar con Riot» (RSO) vive en `rso.ts` y solo se activa con las credenciales de Riot.
 */

import { handleRso, rsoEnabled, type RsoEnv } from './rso';

/** Binding de Rate Limiting de Workers (límite aproximado, por ubicación de Cloudflare). */
interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface Env extends RsoEnv {
  RIOT_API_KEY?: string;
  /** Límite por instalación de la app (cabecera `X-MiMain-Client`). */
  CLIENT_LIMIT?: RateLimiter;
  /** Límite por IP, más alto: en redes móviles muchas personas comparten IP (CGNAT). */
  IP_LIMIT?: RateLimiter;
}

const PLATFORMS = new Set([
  'br1', 'eun1', 'euw1', 'jp1', 'kr', 'la1', 'la2', 'me1', 'na1', 'oc1', 'ru', 'sg2', 'tr1', 'tw2', 'vn2',
]);
const REGIONS = new Set(['americas', 'asia', 'europe', 'sea']);

type Rule = { kind: 'platform' | 'region'; pattern: RegExp; ttl: number };

const PUUID = '[A-Za-z0-9_-]{30,100}';
const RULES: Rule[] = [
  { kind: 'region', pattern: /^\/riot\/account\/v1\/accounts\/by-riot-id\/[^/]{1,80}\/[^/]{1,20}$/, ttl: 3600 },
  { kind: 'region', pattern: new RegExp(`^/riot/account/v1/accounts/by-puuid/${PUUID}$`), ttl: 3600 },
  { kind: 'region', pattern: new RegExp(`^/riot/account/v1/region/by-game/lol/by-puuid/${PUUID}$`), ttl: 3600 },
  { kind: 'platform', pattern: new RegExp(`^/lol/summoner/v4/summoners/by-puuid/${PUUID}$`), ttl: 600 },
  { kind: 'platform', pattern: new RegExp(`^/lol/league/v4/entries/by-puuid/${PUUID}$`), ttl: 120 },
  {
    kind: 'platform',
    pattern: new RegExp(`^/lol/champion-mastery/v4/champion-masteries/by-puuid/${PUUID}/top$`),
    ttl: 600,
  },
  { kind: 'region', pattern: new RegExp(`^/lol/match/v5/matches/by-puuid/${PUUID}/ids$`), ttl: 60 },
  // Una partida terminada no cambia: se puede guardar en caché una semana.
  { kind: 'region', pattern: /^\/lol\/match\/v5\/matches\/[A-Z0-9]{2,5}_\d{5,15}$/, ttl: 7 * 86400 },
];

const QUERY_KEYS = new Set(['start', 'count', 'queue', 'type', 'startTime', 'endTime']);

const CORS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'X-MiMain-Client, Content-Type',
  'Access-Control-Expose-Headers': 'Retry-After',
};

/** Identificador aleatorio que genera cada instalación de la app. No identifica a la persona. */
const CLIENT_ID = /^[a-f0-9]{16,64}$/;

/** Segundos del periodo de los límites; debe coincidir con `simple.period` en wrangler.jsonc. */
const LIMIT_PERIOD = 60;

/** Barras, contrabarras, puntos o nulos codificados: la app nunca los envía en la ruta. */
const ENCODED_TRICKS = /%(2f|5c|2e|00)/i;

/**
 * Devuelve una respuesta 429 si se pasó algún límite, o `null` si puede seguir.
 * Sin bindings (por ejemplo, una versión vieja de wrangler) no limita nada.
 */
async function checkLimits(request: Request, env: Env): Promise<Response | null> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'sin-ip';
  const header = request.headers.get('X-MiMain-Client')?.toLowerCase() ?? '';
  // Sin identificador válido, la IP hace de identificador (con el límite más estricto).
  const clientKey = CLIENT_ID.test(header) ? `c:${header}` : `ip:${ip}`;

  const [byClient, byIp] = await Promise.all([
    env.CLIENT_LIMIT?.limit({ key: clientKey }),
    env.IP_LIMIT?.limit({ key: ip }),
  ]);
  if (byClient?.success === false || byIp?.success === false) {
    const res = json({ error: 'Demasiadas consultas desde este dispositivo o red. Espera un minuto.' }, 429);
    res.headers.set('Retry-After', String(LIMIT_PERIOD));
    return res;
  }
  return null;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

const KEY_FORMAT = /^RGAPI-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

    // Tolera espacios o saltos de línea pegados por error junto a la clave.
    const apiKey = env.RIOT_API_KEY?.trim() ?? '';
    const url = new URL(request.url);

    if (url.pathname.startsWith('/rso/')) {
      const limited = await checkLimits(request, env);
      if (limited) return limited;
      return handleRso(request, url, env, { platforms: PLATFORMS, apiKey, json });
    }

    if (request.method !== 'GET') return json({ error: 'Método no permitido' }, 405);

    if (url.pathname === '/' || url.pathname === '/health') {
      // Diagnóstico sin revelar la clave: solo si existe y si tiene el formato RGAPI-<uuid>.
      return json({
        ok: true,
        service: 'mimain-proxy',
        keyConfigured: apiKey.length > 0,
        keyFormatOk: KEY_FORMAT.test(apiKey),
        rsoConfigured: rsoEnabled(env),
      });
    }

    // El límite va antes de validar la ruta: así también cuentan los intentos de explorar.
    const limited = await checkLimits(request, env);
    if (limited) return limited;

    const match = url.pathname.match(/^\/v1\/([a-z0-9]+)(\/.+)$/);
    if (!match) return json({ error: 'Ruta no encontrada' }, 404);
    const [, route, riotPath] = match;
    if (ENCODED_TRICKS.test(riotPath)) return json({ error: 'Ruta no válida' }, 400);

    const rule = RULES.find((r) => r.pattern.test(riotPath));
    if (!rule) return json({ error: 'Endpoint no permitido' }, 404);

    const validRoute = rule.kind === 'platform' ? PLATFORMS.has(route) : REGIONS.has(route);
    if (!validRoute) return json({ error: `Ruta de Riot no válida para este endpoint: ${route}` }, 400);

    for (const key of url.searchParams.keys()) {
      if (!QUERY_KEYS.has(key)) return json({ error: `Parámetro no permitido: ${key}` }, 400);
    }

    if (!apiKey) return json({ error: 'RIOT_API_KEY no configurada en el Worker' }, 500);

    const target = `https://${route}.api.riotgames.com${riotPath}${url.search}`;
    let upstream: Response;
    try {
      upstream = await fetch(target, {
        headers: { 'X-Riot-Token': apiKey, Accept: 'application/json' },
        // Caché en el borde de Cloudflare (si está disponible): ahorra consultas a Riot.
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': rule.ttl, '404': 60, '400-599': 0 } },
      } as RequestInit);
    } catch {
      return json({ error: 'No se pudo contactar a Riot' }, 502);
    }

    const headers = new Headers(CORS);
    headers.set('Content-Type', upstream.headers.get('Content-Type') ?? 'application/json');
    headers.set('Cache-Control', upstream.ok ? `public, max-age=${Math.min(rule.ttl, 3600)}` : 'no-store');
    const retryAfter = upstream.headers.get('Retry-After');
    if (retryAfter) headers.set('Retry-After', retryAfter);

    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
