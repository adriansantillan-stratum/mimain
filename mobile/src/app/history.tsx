import { Redirect, router } from 'expo-router';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '@/components/GoldButton';
import { LegalFooter } from '@/components/LegalFooter';
import { MatchRow } from '@/components/MatchRow';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { winRate, type MatchSummary } from '@/lib/analysis';
import { useStaticData } from '@/lib/ddragon';
import { useStrings } from '@/lib/i18n';
import { useProfile } from '@/lib/profile';
import { useSavedAccount } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

function Summary({ matches }: { matches: MatchSummary[] }) {
  const L = useStrings();
  const played = matches.filter((m) => !m.remake);
  const wins = played.filter((m) => m.win).length;
  const losses = played.length - wins;
  const wr = winRate(wins, losses);
  return (
    <View style={styles.summary}>
      <Text style={styles.summaryTitle}>{L.history.lastN(matches.length)}</Text>
      <Text style={styles.summaryLine}>
        <Text style={{ color: Colors.win }}>
          {wins}
          {L.common.winShort}
        </Text>
        {'  ·  '}
        <Text style={{ color: Colors.loss }}>
          {losses}
          {L.common.lossShort}
        </Text>
        {'  ·  '}
        <Text style={{ color: wr >= 50 ? Colors.win : Colors.loss }}>{wr}%</Text>
      </Text>
      <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {[...matches].reverse().map((m) => (
          <View
            key={m.id}
            style={[styles.dot, { backgroundColor: m.remake ? Colors.remake : m.win ? Colors.win : Colors.loss }]}
          />
        ))}
      </View>
    </View>
  );
}

export default function History() {
  const insets = useSafeAreaInsets();
  const L = useStrings();
  const { data: saved } = useSavedAccount();
  const profileQuery = useProfile(saved);
  const staticQuery = useStaticData();

  if (saved === null) return <Redirect href="/login" />;
  if (profileQuery.isError && !profileQuery.data) return <ErrorState error={profileQuery.error} onRetry={() => profileQuery.refetch()} />;
  if (!profileQuery.data || !staticQuery.data) return <LoadingState label={L.history.loading} />;

  const { matches } = profileQuery.data;
  const { version, champions } = staticQuery.data;

  return (
    <FlatList
      data={matches}
      keyExtractor={(m) => m.id}
      contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      ListHeaderComponent={<Summary matches={matches} />}
      ListEmptyComponent={<Text style={styles.empty}>{L.history.empty}</Text>}
      renderItem={({ item }) => <MatchRow match={item} champion={champions[item.championId]} version={version} />}
      onRefresh={() => profileQuery.refetch()}
      refreshing={profileQuery.isRefetching}
      ListFooterComponent={
        <View style={styles.footer}>
          <GoldButton label={L.history.keepPlaying} onPress={() => router.push('/stress')} />
          <LegalFooter />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
  summary: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 16,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.panelBorder,
  },
  summaryTitle: { fontFamily: Fonts.displayRegular, color: Colors.goldLight, fontSize: 13, letterSpacing: 2.5, textTransform: 'uppercase' },
  summaryLine: { color: Colors.text, fontSize: 18, fontWeight: '700' },
  dots: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 5, marginTop: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  empty: { color: Colors.textDim, textAlign: 'center', paddingVertical: 40 },
  footer: { marginTop: 24 },
});
