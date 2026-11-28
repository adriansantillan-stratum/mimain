import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PetArt } from '@/components/PetArt';
import type { Profile } from '@/lib/analysis';
import { useStrings } from '@/lib/i18n';
import { MAX_LEVEL, STAGES, type MoodKey } from '@/lib/pet';
import { describePet, usePet } from '@/lib/petStore';
import { Colors, Fonts } from '@/lib/theme';

export const MOOD_COLOR: Record<MoodKey, string> = {
  feliz: Colors.verde,
  tranquilo: Colors.hextech,
  decaido: Colors.amarillo,
  triste: '#8FA3C7',
  cansado: '#E8A33D',
  dormido: '#9DB0E8',
};

export function XpBar({ progress, height = 6 }: { progress: number; height?: number }) {
  const pct = `${Math.round(Math.max(0, Math.min(1, progress)) * 100)}%` as const;
  return (
    <View style={[styles.track, { height, borderRadius: height / 2 }]}>
      <View style={[styles.fill, { width: pct, borderRadius: height / 2 }]} />
    </View>
  );
}

/** Tarjeta compacta para el inicio. Toca para abrir la pantalla de Clona. */
export function PetCard({ profile }: { profile: Profile }) {
  const L = useStrings();
  const pet = usePet(profile);
  if (!pet.data) return null;
  const { info, stage, renown, mood, aura, emblem } = describePet(pet.data, profile.matches);
  const copy = L.moods[mood.key];
  const stageName = L.stages[STAGES[stage].key].name;

  return (
    <Pressable
      onPress={() => router.push('/pet')}
      accessibilityRole="button"
      accessibilityLabel={`${L.pet.name}. ${L.pet.stageLine(stageName, info.level)}, ${copy.label}`}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
      <PetArt stage={stage} mood={mood.key} aura={aura} emblem={emblem} renown={renown} size={84} />
      <View style={styles.body}>
        <Text style={styles.title}>
          {L.pet.name} <Text style={styles.level}>· {L.pet.stageLine(stageName, info.level)}</Text>
        </Text>
        <Text style={[styles.mood, { color: MOOD_COLOR[mood.key] }]}>{copy.label}</Text>
        <XpBar progress={info.progress} />
        <Text style={styles.hint}>
          {info.max ? L.pet.maxLevel(MAX_LEVEL) : L.pet.xpToNext(info.current, info.needed, info.level + 1)}
        </Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    backgroundColor: Colors.panel,
    borderRadius: 6,
  },
  body: { flex: 1, gap: 4 },
  title: { fontFamily: Fonts.display, color: Colors.goldLight, fontSize: 17 },
  level: { fontFamily: undefined, color: Colors.textDim, fontSize: 13 },
  mood: { fontSize: 13.5, fontWeight: '700' },
  hint: { color: Colors.textDim, fontSize: 11.5 },
  chevron: { color: Colors.gold, fontSize: 28, paddingHorizontal: 4 },
  track: { width: '100%', backgroundColor: 'rgba(240,230,210,0.12)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: Colors.gold },
});
