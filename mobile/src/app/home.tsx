import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChampionCard } from '@/components/ChampionCard';
import { GoldButton } from '@/components/GoldButton';
import { LegalFooter } from '@/components/LegalFooter';
import { PetCard } from '@/components/PetCard';
import { RankBadge } from '@/components/RankBadge';
import { DataStatus, ErrorState, LoadingState } from '@/components/StateViews';
import { TierBackground } from '@/components/TierBackground';
import { pickMainChampion, winRate, type MainChampion } from '@/lib/analysis';
import { championSplashArt, profileIcon, useStaticData } from '@/lib/ddragon';
import { useI18n, type Dict } from '@/lib/i18n';
import { useProfile } from '@/lib/profile';
import { getPlatform } from '@/lib/regions';
import { useAccountActions, useSavedAccount } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

function mainChampionLines(main: MainChampion, L: Dict, tag: string): [string, string] {
  switch (main.source) {
    case 'ranked':
      return [L.home.rankedLine(main.games!, winRate(main.wins!, main.games! - main.wins!)), L.home.rankedSub];
    case 'mastery':
      return [L.home.masteryLine(main.masteryLevel!, main.masteryPoints!.toLocaleString(tag)), L.home.masterySub];
    default:
      return [L.home.recentLine(main.games!), L.home.recentSub];
  }
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { L, tag } = useI18n();
  const { width } = useWindowDimensions();
  const { data: saved } = useSavedAccount();
  const profileQuery = useProfile(saved);
  const staticQuery = useStaticData();
  const { signOut } = useAccountActions();

  async function changeAccount() {
    await signOut();
    router.replace('/login');
  }

  if (saved === null) return <Redirect href="/login" />;
  // Si falla una actualización pero ya hay datos, se siguen mostrando (con un aviso arriba).
  if (profileQuery.isError && !profileQuery.data) {
    return (
      <ErrorState
        error={profileQuery.error}
        context={L.errors.loadProfile}
        onRetry={() => profileQuery.refetch()}
        onChangeAccount={changeAccount}
      />
    );
  }
  if (staticQuery.isError && !staticQuery.data) {
    return <ErrorState error={staticQuery.error} context={L.errors.loadChampions} onRetry={() => staticQuery.refetch()} />;
  }
  if (!profileQuery.data || !staticQuery.data) return <LoadingState label={L.home.loading} />;

  const profile = profileQuery.data;
  const { version, champions } = staticQuery.data;
  const main = pickMainChampion(profile);
  const champion = main ? champions[main.championId] : undefined;
  const lines = main ? mainChampionLines(main, L, tag) : null;
  const cardWidth = Math.min(Math.round(width * 0.6), 280);

  return (
    <TierBackground tier={profile.solo?.tier} backdropUri={champion ? championSplashArt(champion.id) : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl
            refreshing={profileQuery.isRefetching}
            onRefresh={() => {
              profileQuery.refetch();
            }}
            tintColor={Colors.gold}
            colors={[Colors.gold]}
          />
        }>
        <View style={styles.header}>
          <Image source={{ uri: profileIcon(version, profile.iconId) }} style={styles.avatar} transition={200} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {profile.gameName}
              <Text style={styles.tag}>#{profile.tagLine}</Text>
            </Text>
            <Text style={styles.meta}>
              {L.home.meta(profile.level, getPlatform(profile.platform).label)}
              {saved?.verified ? <Text style={styles.verified}>{` · ✓ ${L.home.verified}`}</Text> : null}
            </Text>
          </View>
          <Pressable onPress={changeAccount} accessibilityRole="button" accessibilityLabel={L.common.changeAccount} hitSlop={10}>
            <Text style={styles.link}>{L.home.change}</Text>
          </Pressable>
        </View>

        {profile.demo ? (
          <Text style={styles.demo}>{L.common.demoBadge}</Text>
        ) : (
          <DataStatus
            updatedAt={profileQuery.dataUpdatedAt}
            refreshError={profileQuery.isRefetchError ? profileQuery.error : undefined}
            failed={profile.failedMatches}
            total={profile.requestedMatches}
          />
        )}

        <Text style={styles.section}>{L.home.mainTitle}</Text>
        {champion && lines ? (
          <View style={styles.cardBlock}>
            <ChampionCard champion={champion} width={cardWidth} onPress={() => router.push('/history')} />
            <Text style={styles.mainLine}>{lines[0]}</Text>
            <Text style={styles.hint}>
              {lines[1]} · {L.home.tapCard}
            </Text>
          </View>
        ) : (
          <Text style={styles.empty}>{L.home.noMain}</Text>
        )}

        <RankBadge rank={profile.solo} queueLabel={L.home.soloQueue} />

        <PetCard profile={profile} />

        <View style={styles.actions}>
          <GoldButton label={L.home.howFeel} onPress={() => router.push('/stress')} />
          <GoldButton label={L.home.viewHistory} variant="ghost" onPress={() => router.push('/history')} />
        </View>

        <LegalFooter />
      </ScrollView>
    </TierBackground>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, gap: 16, maxWidth: 520, width: '100%', alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: Colors.gold },
  name: { fontFamily: Fonts.display, fontSize: 18, color: Colors.goldLight },
  tag: { fontFamily: undefined, fontSize: 14, color: Colors.textDim },
  meta: { color: Colors.textDim, fontSize: 12.5, marginTop: 2 },
  verified: { color: Colors.hextech },
  link: { color: Colors.gold, fontSize: 13, textDecorationLine: 'underline' },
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
  section: {
    fontFamily: Fonts.displayRegular,
    color: Colors.goldLight,
    textAlign: 'center',
    fontSize: 13,
    letterSpacing: 3,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  cardBlock: { alignItems: 'center', gap: 10 },
  mainLine: { color: Colors.goldLight, fontSize: 16, fontWeight: '700', textAlign: 'center', marginTop: 8 },
  hint: { color: Colors.textDim, fontSize: 12, textAlign: 'center' },
  empty: { color: Colors.textDim, textAlign: 'center', paddingVertical: 40 },
  actions: { gap: 10 },
});
