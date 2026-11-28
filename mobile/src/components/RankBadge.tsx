import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { winRate, type RankInfo } from '@/lib/analysis';
import { rankEmblem } from '@/lib/ddragon';
import { useStrings } from '@/lib/i18n';
import { Colors, Fonts, hasDivisions, tierKey, tierStyle } from '@/lib/theme';

const EMBLEM = 84;

export function RankBadge({ rank, queueLabel }: { rank?: RankInfo; queueLabel: string }) {
  const L = useStrings();
  if (!rank) {
    return (
      <View style={styles.panel}>
        <View style={styles.texts}>
          <Text style={styles.queue}>{queueLabel}</Text>
          <Text style={styles.tier}>{L.rank.unranked}</Text>
          <Text style={styles.detail}>{L.rank.placements}</Text>
        </View>
      </View>
    );
  }
  const t = tierStyle(rank.tier);
  const wr = winRate(rank.wins, rank.losses);
  return (
    <View style={styles.panel}>
      {/* El PNG mide 1280×720 con el emblema al centro: se recorta a un cuadro. */}
      <View style={styles.emblemBox}>
        <Image source={{ uri: rankEmblem(rank.tier) }} style={styles.emblem} contentFit="fill" transition={300} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.queue}>{queueLabel}</Text>
        <Text style={[styles.tier, { color: t.accent }]}>
          {L.tiers[tierKey(rank.tier)]}
          {hasDivisions(rank.tier) ? ` ${rank.division}` : ''}
          <Text style={styles.lp}>{`  ${rank.lp} LP`}</Text>
        </Text>
        <Text style={styles.detail}>
          {rank.wins}
          {L.common.winShort} · {rank.losses}
          {L.common.lossShort} ·{' '}
          <Text style={{ color: wr >= 50 ? Colors.win : Colors.loss }}>{L.rank.winRate(wr)}</Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    backgroundColor: Colors.panel,
    borderRadius: 4,
  },
  emblemBox: { width: EMBLEM, height: EMBLEM, overflow: 'hidden' },
  emblem: {
    position: 'absolute',
    width: EMBLEM * 4,
    height: EMBLEM * 2.25,
    left: -EMBLEM * 1.5,
    top: -EMBLEM * 0.56,
  },
  texts: { flex: 1, gap: 2 },
  queue: { color: Colors.textDim, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase' },
  tier: { fontFamily: Fonts.display, fontSize: 20, color: Colors.goldLight },
  lp: { fontFamily: undefined, fontSize: 14, color: Colors.text },
  detail: { color: Colors.textDim, fontSize: 13 },
});
