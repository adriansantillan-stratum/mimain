/**
 * Guarda a Mimo en el teléfono (sin servidor ni base de datos: costo US$0).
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
  stageFor,
  withPledge,
  type PetLedger,
  type RestLevel,
} from './pet';

/** Todo lo que muestran la tarjeta y la pantalla de Mimo, calculado de una vez. */
export function describePet(ledger: PetLedger, matches: MatchSummary[], now = Date.now()) {
  const info = levelInfo(ledger.xp);
  const session = currentSession(matches, now);
  const suggestion = suggestLevel(session);
  const mood = petMood(ledger.events, now, suggestion.level, session.idleMinutes);
  const streak = cleanStreak(ledger.events);
  return {
    info,
    stage: stageFor(info.level),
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

const keyFor = (puuid: string) => `mimain.pet.v1.${puuid}`;

async function loadLedger(puuid: string): Promise<PetLedger | null> {
  try {
    const raw = await AsyncStorage.getItem(keyFor(puuid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PetLedger;
    return parsed.version === 1 && parsed.puuid === puuid ? parsed : null;
  } catch {
    return null;
  }
}

async function saveLedger(ledger: PetLedger): Promise<void> {
  try {
    await AsyncStorage.setItem(keyFor(ledger.puuid), JSON.stringify(ledger));
  } catch {
    // Si no se puede guardar, Mimo se recalcula desde el historial la próxima vez.
  }
}

async function syncPet(profile: Profile): Promise<PetLedger> {
  const stored = await loadLedger(profile.puuid);
  const base = stored ?? newLedger(profile.puuid, Date.now(), profile.matches.length);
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
