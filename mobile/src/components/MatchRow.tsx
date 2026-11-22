import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import type { MatchSummary } from '@/lib/analysis';
import { championIcon, type ChampionInfo } from '@/lib/ddragon';
import { formatDuration, timeAgo } from '@/lib/format';
import { queueName } from '@/lib/queues';
import { Colors } from '@/lib/theme';

type Props = { match: MatchSummary; champion?: ChampionInfo; version: string };

export function MatchRow({ match, champion, version }: Props) {
  const color = match.remake ? Colors.remake : match.win ? Colors.win : Colors.loss;
  const result = match.remake
    ? 'Remake'
    : match.placement
      ? `Puesto ${match.placement}`
      : match.win
        ? 'Victoria'
        : 'Derrota';

  return (
    <View
      style={[styles.row, { backgroundColor: `${color}14` }]}
      accessible
      accessibilityLabel={`${result} en ${queueName(match.queueId, match.gameMode)} con ${champion?.name ?? 'campeón'}, ${match.kills} asesinatos, ${match.deaths} muertes y ${match.assists} asistencias, ${timeAgo(match.endedAt)}`}>
      <View style={[styles.stripe, { backgroundColor: color }]} />
      {champion ? (
        <Image
          source={{ uri: championIcon(version, champion.id) }}
          style={[styles.icon, { borderColor: color }]}
          contentFit="cover"
          transition={200}
        />
      ) : (
        <View style={[styles.icon, { borderColor: color }]} />
      )}
      <View style={styles.middle}>
        <Text style={styles.queue} numberOfLines={1}>
          {queueName(match.queueId, match.gameMode)}
        </Text>
        <Text style={styles.sub} numberOfLines={1}>
          <Text style={[styles.result, { color }]}>{result}</Text>
          {`  ·  ${timeAgo(match.endedAt)}`}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.kda}>
          {match.kills} / <Text style={{ color: Colors.loss }}>{match.deaths}</Text> / {match.assists}
        </Text>
        <Text style={styles.sub}>{formatDuration(match.durationSec)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingRight: 14,
    borderRadius: 4,
    overflow: 'hidden',
  },
  stripe: { width: 4, alignSelf: 'stretch' },
  icon: { width: 46, height: 46, borderRadius: 23, borderWidth: 2, backgroundColor: Colors.bgSoft },
  middle: { flex: 1, gap: 3 },
  queue: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  result: { fontWeight: '700' },
  sub: { color: Colors.textDim, fontSize: 12.5 },
  right: { alignItems: 'flex-end', gap: 3 },
  kda: { color: Colors.text, fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
