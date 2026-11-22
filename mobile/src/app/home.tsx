import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChampionCard } from '@/components/ChampionCard';
import { GoldButton } from '@/components/GoldButton';
import { LegalFooter } from '@/components/LegalFooter';
import { PetCard } from '@/components/PetCard';
import { RankBadge } from '@/components/RankBadge';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { TierBackground } from '@/components/TierBackground';
import { pickMainChampion, winRate, type MainChampion } from '@/lib/analysis';
import { championSplashArt, profileIcon, useStaticData } from '@/lib/ddragon';
import { useProfile } from '@/lib/profile';
import { getPlatform } from '@/lib/regions';
import { useAccountActions, useSavedAccount } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

function thousands(n: number): string {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function mainChampionLines(main: MainChampion): [string, string] {
  switch (main.source) {
    case 'ranked':
      return [
        `${main.games} partidas · ${winRate(main.wins!, main.games! - main.wins!)}% de victorias`,
        'Tu más jugado en clasificatoria (últimas 20 partidas)',
      ];
    case 'mastery':
      return [
        `Maestría ${main.masteryLevel} · ${thousands(main.masteryPoints!)} puntos`,
        'Tu campeón con más maestría',
      ];
    default:
      return [`${main.games} partidas recientes`, 'Tu más jugado últimamente'];
  }
}

export default function Home() {
  const insets = useSafeAreaInsets();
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
  if (profileQuery.isError) {
    return <ErrorState error={profileQuery.error} onRetry={() => profileQuery.refetch()} onChangeAccount={changeAccount} />;
  }
  if (staticQuery.isError) {
    return <ErrorState error={staticQuery.error} onRetry={() => staticQuery.refetch()} />;
  }
  if (!profileQuery.data || !staticQuery.data) return <LoadingState label="Invocando tu perfil…" />;

  const profile = profileQuery.data;
  const { version, champions } = staticQuery.data;
  const main = pickMainChampion(profile);
  const champion = main ? champions[main.championId] : undefined;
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
              Nivel {profile.level} · {getPlatform(profile.platform).label}
            </Text>
          </View>
          <Pressable onPress={changeAccount} accessibilityRole="button" hitSlop={10}>
            <Text style={styles.link}>Cambiar</Text>
          </Pressable>
        </View>

        {profile.demo ? <Text style={styles.demo}>DEMO · datos ficticios</Text> : null}

        <Text style={styles.section}>Tu campeón principal</Text>
        {champion && main ? (
          <View style={styles.cardBlock}>
            <ChampionCard champion={champion} width={cardWidth} onPress={() => router.push('/history')} />
            <Text style={styles.mainLine}>{mainChampionLines(main)[0]}</Text>
            <Text style={styles.hint}>
              {mainChampionLines(main)[1]} · Toca la tarjeta para ver tu historial
            </Text>
          </View>
        ) : (
          <Text style={styles.empty}>Aún no hay partidas suficientes para elegir tu campeón principal.</Text>
        )}

        <RankBadge rank={profile.solo} queueLabel="Clasificatoria Solo/Dúo" />

        <PetCard profile={profile} />

        <View style={styles.actions}>
          <GoldButton label="¿Cómo te sientes?" onPress={() => router.push('/stress')} />
          <GoldButton label="Ver historial" variant="ghost" onPress={() => router.push('/history')} />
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
