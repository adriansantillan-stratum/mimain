/**
 * Guarda a Clona en el teléfono (sin servidor ni base de datos: costo US$0).
 * Un libro por cuenta (PUUID). Sobrevive al «cerrar sesión», para que el
 * descanso prometido en el botón rojo se pueda cumplir y premiar al volver.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { currentSession, suggestLevel, type MatchSummary, type Profile } from './analysis';
import { startOfLocalDay } from './format';
import {
  applyMatches,
  auraLevel,
  bestMatchSince,
  cleanStreak,
  levelInfo,
  moodFactors,
  newLedger,
  pledgeStatus,
  petMood,
  playStyle,
  renownStars,
  stageFor,
  visibleStage,
  withPledge,
  type PetLedger,
  type RestLevel,
} from './pet';

/**
 * ¿Tiene MiMain Plus? Todavía no hay cobros (Google Play Billing llega con el APK de la
 * tienda), así que nadie lo tiene: las formas Plus se ven solo en «Evoluciones».
 */
export const HAS_PLUS = false;

/** Todo lo que muestran la tarjeta y la pantalla de Clona, calculado de una vez. */
export function describePet(ledger: PetLedger, matches: MatchSummary[], now = Date.now(), hasPlus = HAS_PLUS) {
  const info = levelInfo(ledger.xp);
  const session = currentSession(matches, now);
  const suggestion = suggestLevel(session);
  const mood = petMood(ledger.events, now, suggestion.level, session.idleMinutes);
  const streak = cleanStreak(ledger.events);
  return {
    info,
    /** La forma que se ve (sin Plus, como máximo Ancestral). */
    stage: visibleStage(info.level, hasPlus),
    /** La forma que alcanza el nivel, sea o no de Plus. */
    reachedStage: stageFor(info.level),
    renown: renownStars(info.level),
    mood,
    streak,
    aura: auraLevel(mood.key, streak),
    emblem: playStyle(ledger.events),
    /** Para explicar el ánimo: qué pesó en las últimas 24–48 h y qué sugiere la sesión. */
    factors: moodFactors(ledger.events, now),
    sessionReasons: suggestion.reasons,
    idleMinutes: session.idleMinutes,
    pledge: pledgeStatus(ledger, now),
    bestToday: bestMatchSince(ledger.events, startOfLocalDay(now)),
    games: ledger.events.filter((e) => e.kind === 'match' && !e.remake).length,
  };
}

/**
 * v2 (26 de noviembre de 2026): Clona nace en Brote y solo cuentan las partidas posteriores.
 * Los libros v1 (que contaban las últimas 20 partidas al nacer) eran de pruebas y se descartan.
 */
const keyFor = (puuid: string) => `mimain.pet.v2.${puuid}`;
const legacyKey = (puuid: string) => `mimain.pet.v1.${puuid}`;

async function loadLedger(puuid: string): Promise<PetLedger | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(puuid));
    if (!raw) {
      await AsyncStorage.removeItem(legacyKey(puuid));
      return null;
    }
    const parsed = JSON.parse(raw) as PetLedger;
    return parsed.version === 2 && parsed.puuid === puuid ? parsed : null;
  } catch {
    return null;
  }
}

async function saveLedger(ledger: PetLedger): Promise<void> {
  try {
    await AsyncStorage.setItem(keyFor(ledger.puuid), JSON.stringify(ledger));
  } catch {
    // Si no se puede guardar, Clona se recalcula desde el historial la próxima vez.
  }
}

async function syncPet(profile: Profile): Promise<PetLedger> {
  const stored = await loadLedger(profile.puuid);
  const base =
    stored ??
    newLedger(profile.puuid, Date.now(), { countPast: profile.demo === true, games: profile.matches.length });
  const next = applyMatches(base, profile.matches);
  if (next !== stored) await saveLedger(next);
  return next;
}

export function usePet(profile: Profile | undefined) {
  return useQuery({
    queryKey: ['pet', profile?.puuid, profile?.matches[0]?.id ?? 'none', profile?.matches.length ?? 0],
    queryFn: () => syncPet(profile!),
    enabled: !!profile,
    staleTime: Infinity,
  });
}

export function usePetActions() {
  const qc = useQueryClient();
  return {
    /** «Tomaré una pausa» / «Cerrar sesión y descansar». */
    async promiseRest(puuid: string, level: RestLevel) {
      const ledger = await loadLedger(puuid);
      if (!ledger) return;
      await saveLedger(withPledge(ledger, level, Date.now()));
      await qc.invalidateQueries({ queryKey: ['pet', puuid] });
    },
  };
}
