import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '@/components/GoldButton';
import { ErrorState, LoadingState } from '@/components/StateViews';
import {
  compareLevels,
  currentSession,
  nextLevel,
  suggestLevel,
  type SessionStats,
  type StressLevel,
  type StressReason,
} from '@/lib/analysis';
import { formatIdle, formatPlayTime } from '@/lib/format';
import { reasonText, useStrings } from '@/lib/i18n';
import { REST_RULES } from '@/lib/pet';
import { usePet, usePetActions } from '@/lib/petStore';
import { useProfile } from '@/lib/profile';
import { useAccountActions, useSavedAccount } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

/*
 * Principio: el jugador decide. MiMain SUGIERE con datos y nunca cambia su elección.
 * Si las partidas muestran más cansancio del que el jugador dice sentir, se le muestra
 * el dato con respeto y se le OFRECE el siguiente paso, al mismo nivel que seguir jugando.
 */

const LEVELS: StressLevel[] = ['verde', 'amarillo', 'rojo'];
const LEVEL_COLOR: Record<StressLevel, string> = {
  verde: Colors.verde,
  amarillo: Colors.amarillo,
  rojo: Colors.rojo,
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function SessionCard({ stats, level, reasons }: { stats: SessionStats; level: StressLevel; reasons: StressReason[] }) {
  const L = useStrings();
  const S = L.stress;
  return (
    <View style={styles.panel}>
      <Text style={styles.panelTitle}>{S.seenTitle}</Text>
      {stats.games === 0 ? (
        <Text style={styles.body}>
          {stats.idleMinutes === null ? S.noRecent : S.noSession(formatIdle(stats.idleMinutes, L))}
        </Text>
      ) : (
        <View style={styles.stats}>
          <Stat label={S.statGames} value={String(stats.games)} />
          <Stat label={S.statTime} value={formatPlayTime(stats.minutes, L)} />
          <Stat label={S.statLosses} value={String(stats.losses)} />
          <Stat label={S.statLossStreak} value={String(stats.lossStreak)} />
        </View>
      )}
      <View style={[styles.autoPill, { borderColor: LEVEL_COLOR[level] }]}>
        <View style={[styles.dot, { backgroundColor: LEVEL_COLOR[level] }]} />
        <Text style={styles.body}>
          {S.autoSuggestion}{' '}
          <Text style={{ color: LEVEL_COLOR[level], fontWeight: '700' }}>{L.levels[level].label}</Text>
        </Text>
      </View>
      {reasons.length ? (
        reasons.map((r) => (
          <Text key={r.kind} style={styles.reason}>
            • {reasonText(r, L)}
          </Text>
        ))
      ) : (
        <Text style={styles.reason}>{S.noSignals}</Text>
      )}
      <Text style={styles.note}>{S.onlyReference}</Text>
    </View>
  );
}

export default function Stress() {
  const insets = useSafeAreaInsets();
  const L = useStrings();
  const S = L.stress;
  const { data: saved } = useSavedAccount();
  const profileQuery = useProfile(saved);
  const { signOut } = useAccountActions();
  // Asegura que Clona exista antes de prometerle un descanso.
  usePet(profileQuery.data);
  const { promiseRest } = usePetActions();
  const [selected, setSelected] = useState<StressLevel | null>(null);

  if (saved === null) return <Redirect href="/login" />;
  if (profileQuery.isError && !profileQuery.data) return <ErrorState error={profileQuery.error} onRetry={() => profileQuery.refetch()} />;
  if (!profileQuery.data) return <LoadingState label={S.loading} />;

  const stats = currentSession(profileQuery.data.matches);
  const suggestion = suggestLevel(stats);
  const auto = suggestion.level;
  const puuid = profileQuery.data.puuid;

  function choose(level: StressLevel) {
    setSelected(level);
    if (level === 'rojo') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else Haptics.selectionAsync();
  }

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  }

  async function takeBreak() {
    await promiseRest(puuid, 'amarillo');
    goBack();
  }

  async function closeSession() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await promiseRest(puuid, 'rojo');
    await signOut();
    if (router.canDismiss()) router.dismissAll();
    router.replace({ pathname: '/login', params: { bye: '1' } });
  }

  const RUN: Record<StressLevel, () => void> = { verde: goBack, amarillo: takeBreak, rojo: closeSession };

  // Lo que muestran los datos frente a lo que dice el jugador.
  const gap = selected ? compareLevels(auto, selected) : 0;
  const offer = selected && gap > 0 ? nextLevel(selected) : null;

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <Text style={styles.question}>{S.question}</Text>
      <Text style={styles.subtitle}>{S.subtitle}</Text>
      {LEVELS.map((level) => {
        const active = selected === level;
        const color = LEVEL_COLOR[level];
        return (
          <Pressable
            key={level}
            onPress={() => choose(level)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${L.levels[level].label}: ${L.levels[level].feeling}`}
            style={({ pressed }) => [
              styles.levelButton,
              { borderColor: color, backgroundColor: active ? `${color}33` : `${color}12` },
              pressed && { transform: [{ scale: 0.98 }] },
            ]}>
            <View style={[styles.levelSwatch, { backgroundColor: color }]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.levelLabel, { color }]}>{L.levels[level].label}</Text>
              <Text style={styles.levelFeeling}>{L.levels[level].feeling}</Text>
            </View>
            {active ? <Text style={[styles.check, { color }]}>✓</Text> : null}
          </Pressable>
        );
      })}

      {selected ? (
        <View style={[styles.result, { borderColor: LEVEL_COLOR[selected] }]}>
          <Text style={[styles.resultTitle, { color: LEVEL_COLOR[selected] }]}>{L.levels[selected].title}</Text>
          <Text style={styles.body}>{L.levels[selected].message}</Text>

          {offer && offer !== 'verde' ? (
            <View style={[styles.contrast, { borderColor: LEVEL_COLOR[auto] }]}>
              <Text style={styles.contrastTitle}>{S.contrastTitle}</Text>
              <Text style={styles.body}>{S.contrastIntro(L.levels[selected].label.toLowerCase())}</Text>
              {suggestion.reasons.map((r) => (
                <Text key={r.kind} style={styles.reason}>
                  • {reasonText(r, L)}
                </Text>
              ))}
              <Text style={styles.body}>{S.contrastOffer(offer)}</Text>
            </View>
          ) : gap < 0 ? (
            <Text style={styles.note}>{S.lessTired}</Text>
          ) : selected !== 'verde' ? (
            <Text style={styles.note}>{S.agrees}</Text>
          ) : null}

          {selected !== 'verde' ? (
            <Text style={styles.petNote}>{S.petRest(L.rest[selected], REST_RULES[selected].xp)}</Text>
          ) : null}
          <GoldButton
            label={S.actions[selected].label}
            variant={selected === 'rojo' ? 'danger' : 'ghost'}
            onPress={RUN[selected]}
          />
          {selected === 'rojo' ? <Text style={styles.note}>{S.cantCloseLol}</Text> : null}

          {offer && offer !== 'verde' ? (
            <>
              <GoldButton label={S.actions[offer].offer} variant="ghost" onPress={RUN[offer]} />
              <Text style={styles.petNote}>{S.petOffer(L.rest[offer], REST_RULES[offer].xp)}</Text>
            </>
          ) : null}
        </View>
      ) : null}

      <SessionCard stats={stats} level={auto} reasons={suggestion.reasons} />

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerTitle}>{S.disclaimerTitle}</Text>
        <Text style={styles.disclaimerText}>{S.disclaimer}</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  panel: {
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    backgroundColor: Colors.bgSoft,
    padding: 16,
    borderRadius: 4,
    gap: 10,
  },
  panelTitle: { fontFamily: Fonts.displayRegular, color: Colors.goldLight, fontSize: 13, letterSpacing: 2.5, textTransform: 'uppercase' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  stat: { width: '50%' },
  statValue: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  statLabel: { color: Colors.textDim, fontSize: 12 },
  autoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  reason: { color: Colors.textDim, fontSize: 13, lineHeight: 18 },
  body: { color: Colors.text, fontSize: 14.5, lineHeight: 21 },
  question: { fontFamily: Fonts.display, color: Colors.goldLight, fontSize: 20, marginTop: 8, textAlign: 'center' },
  subtitle: { color: Colors.textDim, fontSize: 13, lineHeight: 18, textAlign: 'center', marginTop: -4 },
  levelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 72,
    paddingHorizontal: 16,
    borderWidth: 1.5,
    borderRadius: 6,
  },
  levelSwatch: { width: 18, height: 18, borderRadius: 9 },
  levelLabel: { fontFamily: Fonts.display, fontSize: 20, letterSpacing: 1.5, textTransform: 'uppercase' },
  levelFeeling: { color: Colors.textDim, fontSize: 13.5 },
  check: { fontSize: 22, fontWeight: '700' },
  result: { borderWidth: 1.5, borderRadius: 6, padding: 16, gap: 12, backgroundColor: Colors.bgSoft },
  resultTitle: { fontFamily: Fonts.display, fontSize: 20 },
  contrast: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 4, padding: 12, gap: 6 },
  contrastTitle: { color: Colors.goldLight, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  note: { color: Colors.textDim, fontSize: 12.5, lineHeight: 18 },
  petNote: { color: Colors.hextech, fontSize: 13, lineHeight: 19 },
  disclaimer: { marginTop: 12, padding: 14, borderRadius: 4, backgroundColor: 'rgba(160,155,140,0.08)', gap: 6 },
  disclaimerTitle: { color: Colors.textDim, fontWeight: '700', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
  disclaimerText: { color: Colors.textDim, fontSize: 12.5, lineHeight: 18 },
});
