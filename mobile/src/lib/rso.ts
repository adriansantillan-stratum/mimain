/**
 * «Entrar con tu cuenta de Riot» (RSO). Lo que necesita el secreto de Riot lo hace el proxy
 * (`proxy/src/rso.ts`). Aquí solo se abre la página de Riot y se canjea lo que vuelve:
 *
 * 1. Se crea un `verifier` al azar y se guarda en el teléfono, por si Android cierra la app
 *    mientras el jugador está en la página de Riot.
 * 2. Se abre /rso/start del proxy con el SHA-256 del verifier. El proxy lleva a Riot.
 * 3. Riot y el proxy vuelven a `mimain://rso?r=…` (o `?error=…`). Esa dirección la recibe
 *    `openAuthSessionAsync` y, además, la pantalla `app/rso.tsx`: canjea solo una de las dos.
 * 4. Con el verifier, el proxy abre el paquete y responde la cuenta: Riot ID, PUUID y servidor.
 *
 * El teléfono no guarda tokens de Riot: solo la cuenta, marcada como verificada.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { getClientId } from './clientId';
import { ApiError, getJson } from './http';
import { errorText, type Dict } from './i18n';
import { detectPlatform } from './profile';
import { PLATFORMS } from './regions';
import { hasApi, proxyUrl } from './riot';
import type { SavedAccount } from './storage';

const PENDING_KEY = 'mimain.rso.pending';
/** Tiempo máximo entre abrir la página de Riot y volver (el proxy da 10 minutos). */
const PENDING_TTL = 15 * 60_000;

export type RsoErrorCode = 'denied' | 'failed' | 'unavailable' | 'expired';

export class RsoError extends Error {
  code: RsoErrorCode;
  constructor(code: RsoErrorCode) {
    super(`rso:${code}`);
    this.name = 'RsoError';
    this.code = code;
  }
}

/** Texto para el jugador. Cancelar en la página de Riot no es un error: no se muestra nada. */
export function rsoErrorText(error: unknown, L: Dict): string {
  if (error instanceof RsoError) return L.login.riot[error.code];
  if (error instanceof ApiError) return errorText(error, L);
  return L.login.riot.failed;
}

/** ¿El proxy ya tiene las credenciales de RSO? Hasta que Riot las dé, el botón no aparece. */
export function useRsoEnabled(): boolean {
  const { data } = useQuery({
    queryKey: ['rso-config'],
    queryFn: async () =>
      getJson<{ enabled?: boolean }>(proxyUrl('/rso/config'), {
        source: 'proxy',
        headers: { 'X-MiMain-Client': await getClientId() },
      }),
    enabled: hasApi,
    staleTime: 60 * 60_000,
    retry: false,
  });
  return data?.enabled === true;
}

/* ---------- Verifier y challenge (como PKCE) ---------- */

const toB64url = (b64: string) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function newVerifier(): string {
  let bin = '';
  for (const b of Crypto.getRandomBytes(32)) bin += String.fromCharCode(b);
  return toB64url(btoa(bin));
}

async function challengeOf(verifier: string): Promise<string> {
  const digest = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  });
  return toB64url(digest);
}

/** `mimain://rso` en la app, `exp://…/--/rso` en Expo Go y `http://localhost:…/rso` en la web. */
function returnUrl(): string {
  return Linking.createURL('rso').replace(/^mimain:\/\/\/+/, 'mimain://');
}

let pendingVerifier: string | undefined;

async function loadVerifier(): Promise<string | undefined> {
  if (pendingVerifier) return pendingVerifier;
  try {
    const raw = await AsyncStorage.getItem(PENDING_KEY);
    const saved = raw ? (JSON.parse(raw) as { verifier?: string; at?: number }) : null;
    if (saved?.verifier && saved.at && Date.now() - saved.at < PENDING_TTL) return saved.verifier;
  } catch {
    // Sin almacenamiento: no se puede terminar un inicio de sesión que empezó antes.
  }
  return undefined;
}

async function clearVerifier() {
  pendingVerifier = undefined;
  await AsyncStorage.removeItem(PENDING_KEY).catch(() => undefined);
}

/* ---------- Inicio y fin ---------- */

type Finish = { fallbackPlatform: string; save: (account: SavedAccount) => Promise<void> };

/**
 * Abre la página de Riot. Termina cuando el jugador vuelve: guarda la cuenta y va al inicio.
 * Si cancela o cierra el navegador, no pasa nada.
 */
export async function signInWithRiot(finish: Finish): Promise<void> {
  const verifier = newVerifier();
  pendingVerifier = verifier;
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, at: Date.now() })).catch(() => undefined);
  const back = returnUrl();
  const start = `${proxyUrl('/rso/start')}?challenge=${await challengeOf(verifier)}&return=${encodeURIComponent(back)}`;
  const result = await WebBrowser.openAuthSessionAsync(start, back);
  if (result.type !== 'success') return;
  const { queryParams } = Linking.parse(result.url);
  await finishRiotSignIn(
    { r: queryParams?.r as string | undefined, error: queryParams?.error as string | undefined },
    finish,
  );
}

const running = new Map<string, Promise<void>>();

/**
 * Termina el inicio de sesión con lo que trajo la dirección de vuelta. La pantalla `rso` y
 * `signInWithRiot` pueden llamarla con lo mismo: el paquete se canjea una sola vez.
 */
export function finishRiotSignIn(params: { r?: string; error?: string }, finish: Finish): Promise<void> {
  if (params.error) {
    void clearVerifier();
    const code: RsoErrorCode = params.error === 'denied' || params.error === 'unavailable' ? params.error : 'failed';
    return Promise.reject(new RsoError(code));
  }
  const blob = params.r;
  if (!blob) return Promise.reject(new RsoError('failed'));
  let task = running.get(blob);
  if (!task) {
    task = redeem(blob, finish);
    running.set(blob, task);
  }
  return task;
}

type RsoAccount = { puuid: string; gameName: string; tagLine: string; platform?: string };

async function redeem(blob: string, { fallbackPlatform, save }: Finish): Promise<void> {
  const verifier = await loadVerifier();
  if (!verifier) throw new RsoError('expired');
  let account: RsoAccount;
  try {
    account = await getJson<RsoAccount>(proxyUrl('/rso/redeem'), {
      source: 'proxy',
      headers: { 'X-MiMain-Client': await getClientId() },
      post: { r: blob, verifier },
    });
  } catch (e) {
    if (e instanceof ApiError && e.kind === 'http') {
      if (e.status === 400 || e.status === 410) throw new RsoError('expired');
      if (e.status === 503) throw new RsoError('unavailable');
    }
    throw e;
  }
  await clearVerifier();

  // Riot dice el servidor (cpid). Si no lo dijo, se pregunta por el PUUID, como al buscar un Riot ID.
  const known = PLATFORMS.some((p) => p.id === account.platform) ? account.platform : undefined;
  const platform = known ?? (await detectPlatform(account.puuid, fallbackPlatform)) ?? fallbackPlatform;
  await save({ gameName: account.gameName, tagLine: account.tagLine, puuid: account.puuid, platform, verified: true });
  if (router.canDismiss()) router.dismissAll();
  router.replace('/home');
}
