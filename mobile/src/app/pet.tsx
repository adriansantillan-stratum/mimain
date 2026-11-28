import { Redirect } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LegalFooter } from '@/components/LegalFooter';
import { PetArt } from '@/components/PetArt';
import { MOOD_COLOR, XpBar } from '@/components/PetCard';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { useStaticData, type ChampionInfo } from '@/lib/ddragon';
import { formatPlayTime, timeAgo } from '@/lib/format';
import { reasonText, useStrings, type Dict } from '@/lib/i18n';
import { gestureOf, MAX_LEVEL, REST_RULES, STAGES, XP, type PetEvent } from '@/lib/pet';
import { describePet, usePet } from '@/lib/petStore';
import { useProfile } from '@/lib/profile';
import { useSavedAccount } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

type Tone = 'gold' | 'bad' | 'muted';

function eventCopy(e: PetEvent, champions: Record<number, ChampionInfo>, L: Dict) {
  const champ = (id: number) => champions[id]?.name ?? L.common.yourChampion;
  const row = (title: string, detail: string, xp: string, tone: Tone) => ({ title, detail, xp, tone });
  const E = L.pet.events;
  switch (e.kind) {
    case 'born':
      return row(E.born, e.games ? E.bornWith(e.games) : E.bornNew, '', 'muted');
    case 'rest':
      return e.kept
        ? row(E.restKept, e.level === 'rojo' ? E.restDayOff : E.restPause, `+${e.xp} XP`, 'gold')
        : row(E.restBroken, E.restBrokenDetail, '0 XP', 'muted');
    case 'match': {
      if (e.afk) return row(E.afk(champ(e.championId)), E.afkDetail, '0 XP', 'bad');
      if (e.remake) return row(L.common.remake, E.remakeDetail, '0 XP', 'muted');
      const gestures = e.reasons.map((r) => {
        const g = gestureOf(r);
        return g ? L.gestures[g] : r;
      });
      return row(E.result(e.win, champ(e.championId)), gestures.length ? gestures.join(' · ') : E.fullGame, `+${e.xp} XP`, 'gold');
    }
  }
}

const TONE_COLOR: Record<Tone, string> = { gold: Colors.gold, bad: Colors.loss, muted: Colors.textDim };

/** Explica con datos por qué Clona está como está (las mismas reglas que `moodScore`). */
function moodWhy(pet: ReturnType<typeof describePet>, L: Dict): string[] {
  const { mood, factors: f, sessionReasons, idleMinutes } = pet;
  const W = L.pet.why;
  if (mood.key === 'cansado') return [W.tired, ...sessionReasons.map((r) => reasonText(r, L))];
  if (mood.key === 'dormido') {
    return [idleMinutes === null ? W.noRecent : W.sleeping(timeAgo(Date.now() - idleMinutes * 60000, L))];
  }
  const lines: string[] = [];
  if (f.wins + f.losses > 0) lines.push(W.winsLosses(f.wins, f.losses));
  if (f.gestures > 0) lines.push(W.gestures(f.gestures));
  if (f.rests > 0) lines.push(W.rests(f.rests));
  if (f.afk > 0) lines.push(W.afk(f.afk));
  if (lines.length === 0) lines.push(W.calm);
  return lines;
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Rule({ xp, text }: { xp: string; text: string }) {
  return (
    <View style={styles.rule}>
      <Text style={styles.ruleXp}>{xp}</Text>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

export default function PetScreen() {
  const insets = useSafeAreaInsets();
  const L = useStrings();
  const { data: saved } = useSavedAccount();
  const profileQuery = useProfile(saved);
  const petQuery = usePet(profileQuery.data);
  const staticQuery = useStaticData();
  const [preview, setPreview] = useState<number | null>(null);

  if (saved === null) return <Redirect href="/login" />;
  if (profileQuery.isError && !profileQuery.data) return <ErrorState error={profileQuery.error} onRetry={() => profileQuery.refetch()} />;
  if (!profileQuery.data || !petQuery.data) return <LoadingState label={L.pet.loading} />;

  const profile = profileQuery.data;
  const ledger = petQuery.data;
  const pet = describePet(ledger, profile.matches);
  const { info, stage, reachedStage, renown, mood, streak, aura, emblem, pledge, bestToday, games } = pet;
  const champions = staticQuery.data?.champions ?? {};
  const copy = L.moods[mood.key];
  const color = MOOD_COLOR[mood.key];
  const current = STAGES[stage];
  const name = (i: number) => L.stages[STAGES[i].key].name;
  const plusTag = (i: number) => (STAGES[i].plus ? ` (${L.pet.plus})` : '');
  const nextReach = STAGES[reachedStage + 1];
  const nextVisible = STAGES[stage + 1];
  const why = moodWhy(pet, L);
  // Por defecto, la galería muestra la forma que viene (o la final si ya llegó).
  const shown = preview ?? Math.min(reachedStage + 1, STAGES.length - 1);
  const shownStage = STAGES[shown];

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      {profile.demo ? <Text style={styles.demo}>{L.common.demoBadge}</Text> : null}

      <View style={styles.habitat}>
        <PetArt stage={stage} mood={mood.key} aura={aura} emblem={emblem} renown={renown} size={240} moves interactive />
      </View>
      <Text style={styles.name}>{L.pet.name}</Text>
      <Text style={styles.stage}>{L.pet.stageLine(name(stage), info.level)}</Text>
      <Text style={styles.tapHint}>{L.pet.tapHint}</Text>

      <View style={styles.xpBlock}>
        <XpBar progress={info.progress} height={10} />
        <Text style={styles.xpText}>
          {info.max
            ? L.pet.maxLevel(MAX_LEVEL)
            : L.pet.xpToNext(info.current, info.needed, info.level + 1) +
              (nextReach ? L.pet.evolvesAt(L.stages[nextReach.key].name + plusTag(reachedStage + 1), nextReach.minLevel) : '')}
        </Text>
      </View>

      {reachedStage > stage ? <Text style={styles.plusNote}>{L.pet.plusUnlocked(name(reachedStage))}</Text> : null}

      <View style={[styles.moodCard, { borderColor: color }]}>
        <View style={styles.moodHead}>
          <Text style={[styles.moodLabel, { color }]}>{copy.label}</Text>
          <Text style={styles.moodScore}>{L.pet.moodScore(mood.score)}</Text>
        </View>
        <Text style={styles.body}>{copy.message}</Text>
        <Text style={styles.whyTitle}>{L.pet.whyTitle}</Text>
        {why.map((line) => (
          <Text key={line} style={styles.why}>
            • {line}
          </Text>
        ))}
        <Text style={styles.note}>{L.pet.moodNote}</Text>
      </View>

      {pledge ? (
        <View style={[styles.panel, { borderColor: Colors.hextech }]}>
          <Text style={styles.panelTitle}>{L.pet.pledgeTitle}</Text>
          <Text style={styles.body}>
            {pledge.remainingMs > 0
              ? L.pet.pledgeWait(formatPlayTime(pledge.remainingMs / 60000, L), pledge.xp)
              : L.pet.pledgeDone(L.rest[pledge.level], pledge.xp)}
          </Text>
        </View>
      ) : null}

      <Text style={styles.section}>{L.pet.gearTitle}</Text>
      <View style={styles.panel}>
        <Text style={styles.body}>
          <Text style={styles.strong}>{name(stage)}: </Text>
          {L.stages[current.key].gear}.
          {nextVisible
            ? L.pet.gearNext(nextVisible.minLevel, name(stage + 1) + plusTag(stage + 1), L.stages[nextVisible.key].gear)
            : L.pet.gearFinal}
        </Text>
        <Text style={styles.body}>{L.pet.move(L.moves[current.move])}</Text>
        {stage >= 2 ? (
          <Text style={styles.body}>
            <Text style={styles.strong}>{L.pet.emblemTitle(L.emblems[emblem].name)}</Text>
            {L.emblems[emblem].detail} {L.pet.emblemDetail}
          </Text>
        ) : (
          <Text style={styles.body}>
            <Text style={styles.strong}>{L.pet.emblemLockedTitle}</Text>
            {L.pet.emblemLocked(L.emblems[emblem].name, L.emblems[emblem].detail.toLowerCase())}
          </Text>
        )}
        <Text style={styles.body}>
          <Text style={styles.strong}>{L.pet.auraTitle(L.auras[aura])}</Text>
          {L.pet.auraDetail}
        </Text>
      </View>

      <Text style={styles.section}>{L.pet.evolutionsTitle}</Text>
      <View style={styles.panel}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
          {STAGES.map((st, i) => {
            const selected = i === shown;
            return (
              <Pressable
                key={st.key}
                onPress={() => setPreview(i)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${name(i)}, ${L.pet.level(st.minLevel)}${st.plus ? `, ${L.pet.plus}` : ''}`}
                style={[styles.thumb, selected && styles.thumbActive]}>
                <View style={styles.thumbArt}>
                  <PetArt stage={i} mood="feliz" aura={2} emblem={emblem} size={60} animate={false} />
                </View>
                <Text style={styles.thumbName} numberOfLines={1}>
                  {name(i)}
                </Text>
                <Text style={[styles.thumbLevel, i === stage && { color: Colors.hextech }]}>
                  {i === stage ? L.pet.current : L.pet.level(st.minLevel)}
                </Text>
                {st.plus ? <Text style={styles.plusBadge}>{L.pet.plus}</Text> : null}
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={styles.preview}>
          <View style={styles.previewArt}>
            <PetArt key={shown} stage={shown} mood="feliz" aura={3} emblem={emblem} size={150} moves interactive />
          </View>
          <View style={styles.previewText}>
            <Text style={styles.previewName}>
              {name(shown)}
              {shownStage.plus ? <Text style={styles.plusInline}>{`  ${L.pet.plus}`}</Text> : null}
            </Text>
            <Text style={styles.previewLevel}>{L.pet.level(shownStage.minLevel)}</Text>
            <Text style={styles.previewBody}>{L.stages[shownStage.key].gear}.</Text>
            <Text style={styles.previewBody}>{L.pet.move(L.moves[shownStage.move])}</Text>
            <Text style={styles.note}>{L.pet.evolutionsHint}</Text>
          </View>
        </View>
        <Text style={styles.note}>{L.pet.plusNote}</Text>
        <Text style={styles.note}>{L.pet.renown(renown, MAX_LEVEL)}</Text>
      </View>

      <View style={styles.stats}>
        <Stat value={String(streak)} label={L.pet.statStreak} />
        <Stat value={String(ledger.xp)} label={L.pet.statXp} />
        <Stat value={String(games)} label={L.pet.statGames} />
      </View>

      {bestToday ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>{L.pet.bestToday}</Text>
          <Text style={styles.body}>
            {champions[bestToday.championId]?.name ?? L.common.yourChampion} · {bestToday.kda.join('/')} ·{' '}
            {bestToday.win ? L.common.victory : L.common.defeat}
          </Text>
        </View>
      ) : null}

      <Text style={styles.section}>{L.pet.moments}</Text>
      <View style={styles.panel}>
        {ledger.events.slice(0, 10).map((e) => {
          const c = eventCopy(e, champions, L);
          return (
            <View key={`${e.kind}_${e.id}`} style={styles.event}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eventTitle}>{c.title}</Text>
                <Text style={styles.eventDetail}>
                  {c.detail} · {timeAgo(e.at, L)}
                </Text>
              </View>
              {c.xp ? <Text style={[styles.eventXp, { color: TONE_COLOR[c.tone] }]}>{c.xp}</Text> : null}
            </View>
          );
        })}
      </View>

      <Text style={styles.section}>{L.pet.howTitle}</Text>
      <View style={styles.panel}>
        <Rule xp={`+${XP.game}`} text={L.pet.rules.game} />
        <Rule xp={`+${XP.win}`} text={L.pet.rules.win} />
        <Rule xp={`+${XP.teamEach}`} text={L.pet.rules.team(XP.teamMax)} />
        <Rule xp={`+${REST_RULES.amarillo.xp}/${REST_RULES.rojo.xp}`} text={L.pet.rules.rest} />
        <Rule xp="0" text={L.pet.rules.zero} />
        <Text style={styles.note}>{L.pet.howNote}</Text>
      </View>

      <LegalFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
  demo: {
    alignSelf: 'center',
    color: Colors.bg,
    backgroundColor: Colors.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  habitat: {
    alignSelf: 'center',
    width: 272,
    height: 272,
    marginTop: 12,
    borderRadius: 136,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,200,185,0.07)',
    borderWidth: 1,
    borderColor: Colors.panelBorder,
  },
  name: { fontFamily: Fonts.display, color: Colors.goldLight, fontSize: 30, textAlign: 'center', letterSpacing: 2 },
  stage: { color: Colors.textDim, fontSize: 14, textAlign: 'center', marginTop: -8 },
  tapHint: { color: Colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: -6 },
  xpBlock: { gap: 6 },
  xpText: { color: Colors.textDim, fontSize: 12.5, textAlign: 'center' },
  plusNote: { color: Colors.gold, fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  moodCard: { borderWidth: 1.5, borderRadius: 6, padding: 14, gap: 6, backgroundColor: Colors.bgSoft },
  moodHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  moodLabel: { fontFamily: Fonts.display, fontSize: 18, letterSpacing: 1 },
  moodScore: { color: Colors.textDim, fontSize: 12.5 },
  whyTitle: { color: Colors.goldLight, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  why: { color: Colors.text, fontSize: 13.5, lineHeight: 19 },
  strong: { color: Colors.goldLight, fontWeight: '700' },
  body: { color: Colors.text, fontSize: 14.5, lineHeight: 21 },
  panel: {
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    backgroundColor: Colors.bgSoft,
    padding: 14,
    borderRadius: 4,
    gap: 10,
  },
  panelTitle: {
    fontFamily: Fonts.displayRegular,
    color: Colors.goldLight,
    fontSize: 12.5,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  thumbs: { gap: 8, paddingVertical: 4, paddingHorizontal: 2 },
  thumb: {
    width: 82,
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 8,
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    borderRadius: 6,
    backgroundColor: Colors.panel,
    gap: 2,
  },
  thumbActive: { borderColor: Colors.gold, backgroundColor: 'rgba(200,170,110,0.14)' },
  thumbArt: { width: 60, height: 60, marginBottom: 4 },
  thumbName: { color: Colors.goldLight, fontSize: 11.5, fontWeight: '700', maxWidth: 76 },
  thumbLevel: { color: Colors.textDim, fontSize: 10.5 },
  plusBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    color: Colors.bg,
    backgroundColor: Colors.gold,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    paddingHorizontal: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  preview: { flexDirection: 'row', alignItems: 'center', gap: 22, paddingVertical: 10 },
  previewArt: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  previewText: { flex: 1, gap: 4 },
  previewName: { fontFamily: Fonts.display, color: Colors.goldLight, fontSize: 18 },
  plusInline: { fontFamily: undefined, color: Colors.gold, fontSize: 12, fontWeight: '800' },
  previewLevel: { color: Colors.textDim, fontSize: 12.5 },
  previewBody: { color: Colors.text, fontSize: 13.5, lineHeight: 19 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    borderRadius: 4,
    backgroundColor: Colors.bgSoft,
  },
  statValue: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  statLabel: { color: Colors.textDim, fontSize: 11.5, textAlign: 'center' },
  section: {
    fontFamily: Fonts.displayRegular,
    color: Colors.goldLight,
    fontSize: 13,
    letterSpacing: 3,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginTop: 8,
  },
  event: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  eventTitle: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  eventDetail: { color: Colors.textDim, fontSize: 12, lineHeight: 17 },
  eventXp: { fontSize: 14, fontWeight: '700' },
  rule: { flexDirection: 'row', gap: 10 },
  ruleXp: { width: 52, color: Colors.gold, fontWeight: '700', fontSize: 14 },
  ruleText: { flex: 1, color: Colors.text, fontSize: 13.5, lineHeight: 19 },
  note: { color: Colors.textDim, fontSize: 12.5, lineHeight: 18 },
});
