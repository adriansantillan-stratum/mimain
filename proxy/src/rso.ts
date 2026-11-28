/**
 * Iniciar sesión con Riot (RSO). El secreto del cliente RSO vive solo en este Worker.
 *
 * Flujo, sin base de datos:
 * 1. La app crea al azar un `verifier` y manda solo su SHA-256 (`challenge`) a /rso/start.
 * 2. /rso/start firma un `state` con el challenge y la dirección de vuelta, y lleva a Riot.
 * 3. Riot vuelve a /rso/callback con un código. El Worker lo canjea con el secreto, le pregunta
 *    a Riot quién inició sesión (Riot ID, PUUID y servidor) y descarta el token: no lo guarda.
 * 4. Vuelve a la app con un paquete cifrado y ligado al challenge. Si otra app atrapara ese
 *    enlace, no podría abrirlo: /rso/redeem exige el `verifier`, que nunca sale del teléfono.
 *
 * Mientras no existan `RSO_CLIENT_ID` y `RSO_CLIENT_SECRET` (Riot los da después de aprobar
 * la clave de producción), /rso/config responde `enabled: false` y la app no muestra el botón.
 *
 * (Solo sintaxis que Node puede quitar sin compilar: así se prueba con `node --test`).
 */

export interface RsoEnv {
  RSO_CLIENT_ID?: string;
  RSO_CLIENT_SECRET?: string;
  /** Solo para probar en local con un Riot simulado (test/mock-riot.mjs). En producción no se definen. */
  RSO_AUTH_URL?: string;
  RSO_API_URL?: string;
}

export type RsoAccount = { puuid: string; gameName: string; tagLine: string; platform?: string };

type Tools = {
  platforms: Set<string>;
  apiKey: string;
  json: (body: unknown, status?: number) => Response;
};

const AUTH_URL = 'https://auth.riotgames.com';
/** Segundos para iniciar sesión en la página de Riot. */
const STATE_TTL = 600;
/** Segundos para que la app canjee el paquete. */
const HANDOFF_TTL = 300;
/** `cpid` hace que Riot diga en qué servidor de LoL juega la cuenta. */
const SCOPE = 'openid cpid';

const B64URL = /^[A-Za-z0-9_-]+$/;
const CHALLENGE = /^[A-Za-z0-9_-]{43}$/;
const VERIFIER = /^[A-Za-z0-9_-]{43,128}$/;
const PUUID = /^[A-Za-z0-9_-]{30,100}$/;
/** A dónde se puede volver: la app, Expo Go y la web de desarrollo. Nada más (evita redirecciones abiertas). */
const RETURN_URL = /^(mimain:\/\/rso|exp:\/\/[A-Za-z0-9.:-]{1,80}\/--\/rso|https?:\/\/localhost(:\d{2,5})?\/rso)$/;

export const rsoEnabled = (env: RsoEnv) => Boolean(env.RSO_CLIENT_ID?.trim() && env.RSO_CLIENT_SECRET?.trim());

/* ---------- Base64url y claves ---------- */

const enc = new TextEncoder();
const dec = new TextDecoder();

export function toB64url(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(text: string): Uint8Array {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (text.length % 4)) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** SHA-256 en base64url: así se calcula el challenge a partir del verifier (igual que PKCE). */
export async function challengeOf(verifier: string): Promise<string> {
  return toB64url(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(verifier))));
}

/** Dos claves derivadas del secreto RSO: una firma el `state` y otra cifra el paquete. */
async function keysFor(secret: string) {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'HKDF', false, ['deriveKey']);
  const params = (info: string) => ({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: enc.encode(info) });
  const [state, handoff] = await Promise.all([
    crypto.subtle.deriveKey(params('mimain-rso-state'), base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']),
    crypto.subtle.deriveKey(params('mimain-rso-handoff'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']),
  ]);
  return { state, handoff };
}

/* ---------- State firmado ---------- */

export type StateData = { c: string; r: string; e: number };

export async function signState(secret: string, data: StateData): Promise<string> {
  const body = toB64url(enc.encode(JSON.stringify(data)));
  const { state } = await keysFor(secret);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', state, enc.encode(body)));
  return `${body}.${toB64url(sig)}`;
}

/** El state solo vale si lo firmó este Worker, no venció y trae datos con la forma esperada. */
export async function readState(secret: string, text: string, now: number): Promise<StateData | null> {
  const parts = text.split('.');
  if (text.length > 1500 || parts.length !== 2 || !B64URL.test(parts[0]) || !B64URL.test(parts[1])) return null;
  try {
    const { state } = await keysFor(secret);
    if (!(await crypto.subtle.verify('HMAC', state, fromB64url(parts[1]), enc.encode(parts[0])))) return null;
    const data = JSON.parse(dec.decode(fromB64url(parts[0]))) as Partial<StateData>;
    if (typeof data.c !== 'string' || !CHALLENGE.test(data.c)) return null;
    if (typeof data.r !== 'string' || !RETURN_URL.test(data.r)) return null;
    if (typeof data.e !== 'number' || data.e < now) return null;
    return { c: data.c, r: data.r, e: data.e };
  } catch {
    return null;
  }
}

/* ---------- Paquete cifrado para la app ---------- */

export async function sealHandoff(secret: string, account: RsoAccount, challenge: string, now: number): Promise<string> {
  const { handoff } = await keysFor(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = enc.encode(JSON.stringify({ a: account, c: challenge, e: now + HANDOFF_TTL }));
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, handoff, plain));
  const out = new Uint8Array(iv.length + sealed.length);
  out.set(iv);
  out.set(sealed, iv.length);
  return toB64url(out);
}

export type RedeemResult = { ok: true; account: RsoAccount } | { ok: false; reason: 'invalid' | 'expired' | 'mismatch' };

export async function openHandoff(secret: string, blob: string, verifier: string, now: number): Promise<RedeemResult> {
  if (blob.length > 2000 || !B64URL.test(blob) || !VERIFIER.test(verifier)) return { ok: false, reason: 'invalid' };
  let data: { a?: RsoAccount; c?: string; e?: number };
  try {
    const bytes = fromB64url(blob);
    if (bytes.length < 12 + 16 + 2) return { ok: false, reason: 'invalid' };
    const { handoff } = await keysFor(secret);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, handoff, bytes.slice(12));
    data = JSON.parse(dec.decode(plain));
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!data.a || typeof data.c !== 'string' || typeof data.e !== 'number') return { ok: false, reason: 'invalid' };
  if (data.e < now) return { ok: false, reason: 'expired' };
  if ((await challengeOf(verifier)) !== data.c) return { ok: false, reason: 'mismatch' };
  return { ok: true, account: data.a };
}

/* ---------- Riot ---------- */

async function exchangeCode(env: RsoEnv, code: string, redirectUri: string): Promise<string | null> {
  const res = await fetch(`${env.RSO_AUTH_URL || AUTH_URL}/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${env.RSO_CLIENT_ID!.trim()}:${env.RSO_CLIENT_SECRET!.trim()}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri }).toString(),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { access_token?: unknown };
  return typeof data.access_token === 'string' ? data.access_token : null;
}

async function getJson(url: string, headers: Record<string, string>): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(url, { headers: { ...headers, Accept: 'application/json' } });
    return res.ok ? ((await res.json()) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const validName = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;

/**
 * Quién inició sesión. Primero `accounts/me` (Riot ID y PUUID). Si no responde, usa
 * `summoners/me` en el servidor de `cpid` y busca el Riot ID por PUUID con la clave de la app.
 */
async function whoIs(env: RsoEnv, token: string, tools: Tools): Promise<RsoAccount | null> {
  const bearer = { Authorization: `Bearer ${token}` };
  const api = (host: string) => env.RSO_API_URL || `https://${host}.api.riotgames.com`;
  const [account, info] = await Promise.all([
    getJson(`${api('americas')}/riot/account/v1/accounts/me`, bearer),
    getJson(`${env.RSO_AUTH_URL || AUTH_URL}/userinfo`, bearer),
  ]);
  const cpid = String(info?.cpid ?? '').toLowerCase();
  const platform = tools.platforms.has(cpid) ? cpid : undefined;

  let found = account;
  if (!found?.puuid && platform && tools.apiKey) {
    const summoner = await getJson(`${api(platform)}/lol/summoner/v4/summoners/me`, bearer);
    if (typeof summoner?.puuid === 'string' && PUUID.test(summoner.puuid)) {
      found = await getJson(`${api('americas')}/riot/account/v1/accounts/by-puuid/${summoner.puuid}`, {
        'X-Riot-Token': tools.apiKey,
      });
    }
  }
  if (!found || typeof found.puuid !== 'string' || !PUUID.test(found.puuid)) return null;
  if (!validName(found.gameName, 40) || !validName(found.tagLine, 10)) return null;
  return { puuid: found.puuid, gameName: found.gameName, tagLine: found.tagLine, ...(platform ? { platform } : {}) };
}

/* ---------- Respuestas ---------- */

function redirect(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: location, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
  });
}

/** Vuelve a la app con `?r=` (paquete) o `?error=` (denied, failed, unavailable). */
const backTo = (returnUrl: string, params: Record<string, string>) =>
  redirect(`${returnUrl}?${new URLSearchParams(params).toString()}`);

/** Página mínima para cuando no se puede volver a la app (state vencido o dirección no válida). */
function page(es: string, en: string, status: number): Response {
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MiMain</title><body style="font:16px/1.5 system-ui,sans-serif;background:#010a13;color:#f0e6d2;padding:24px;max-width:560px;margin:auto"><h1 style="font-size:20px">MiMain</h1><p>${es}</p><p lang="en" style="color:#a09b8c">${en}</p></body></html>`;
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
      'Referrer-Policy': 'no-referrer',
    },
  });
}

/* ---------- Rutas /rso/* ---------- */

export async function handleRso(request: Request, url: URL, env: RsoEnv, tools: Tools): Promise<Response> {
  const now = Math.floor(Date.now() / 1000);
  const enabled = rsoEnabled(env);
  const secret = env.RSO_CLIENT_SECRET?.trim() ?? '';
  const route = `${request.method} ${url.pathname}`;

  if (route === 'GET /rso/config') return tools.json({ enabled });

  if (route === 'GET /rso/start') {
    const back = url.searchParams.get('return') ?? '';
    const challenge = url.searchParams.get('challenge') ?? '';
    if (!RETURN_URL.test(back)) {
      return page('Esta dirección de inicio de sesión no es válida.', 'This sign-in link is not valid.', 400);
    }
    if (!enabled) return backTo(back, { error: 'unavailable' });
    if (!CHALLENGE.test(challenge)) return backTo(back, { error: 'failed' });
    const authorize = new URL(`${env.RSO_AUTH_URL || AUTH_URL}/authorize`);
    authorize.search = new URLSearchParams({
      client_id: env.RSO_CLIENT_ID!.trim(),
      redirect_uri: `${url.origin}/rso/callback`,
      response_type: 'code',
      scope: SCOPE,
      state: await signState(secret, { c: challenge, r: back, e: now + STATE_TTL }),
    }).toString();
    return redirect(authorize.toString());
  }

  if (route === 'GET /rso/callback') {
    if (!enabled) {
      return page('El inicio de sesión con Riot no está disponible.', 'Sign-in with Riot is not available.', 503);
    }
    const state = await readState(secret, url.searchParams.get('state') ?? '', now);
    if (!state) {
      return page(
        'El inicio de sesión venció o no es válido. Vuelve a MiMain e inténtalo de nuevo.',
        'The sign-in expired or is not valid. Go back to MiMain and try again.',
        400,
      );
    }
    const riotError = url.searchParams.get('error');
    if (riotError) return backTo(state.r, { error: riotError === 'access_denied' ? 'denied' : 'failed' });
    const code = url.searchParams.get('code') ?? '';
    if (!code || code.length > 2048) return backTo(state.r, { error: 'failed' });
    try {
      const token = await exchangeCode(env, code, `${url.origin}/rso/callback`);
      const account = token ? await whoIs(env, token, tools) : null;
      if (!account) return backTo(state.r, { error: 'failed' });
      return backTo(state.r, { r: await sealHandoff(secret, account, state.c, now) });
    } catch {
      return backTo(state.r, { error: 'failed' });
    }
  }

  if (route === 'POST /rso/redeem') {
    if (!enabled) return tools.json({ error: 'Inicio de sesión con Riot no configurado' }, 503);
    if (Number(request.headers.get('Content-Length') ?? 0) > 4096) return tools.json({ error: 'Cuerpo demasiado grande' }, 413);
    let body: { r?: unknown; verifier?: unknown };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return tools.json({ error: 'Cuerpo no válido' }, 400);
    }
    const result = await openHandoff(secret, String(body?.r ?? ''), String(body?.verifier ?? ''), now);
    if (result.ok) return tools.json(result.account);
    return result.reason === 'expired'
      ? tools.json({ error: 'El inicio de sesión venció' }, 410)
      : tools.json({ error: 'Código de inicio de sesión no válido' }, 400);
  }

  return tools.json({ error: 'Ruta no encontrada' }, 404);
}
