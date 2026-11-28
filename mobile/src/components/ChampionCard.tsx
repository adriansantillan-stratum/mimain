import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { championLoadingArt, type ChampionInfo } from '@/lib/ddragon';
import { useStrings } from '@/lib/i18n';
import { Colors, Fonts } from '@/lib/theme';

type Props = { champion: ChampionInfo; width: number; onPress: () => void };

/** Arte vertical oficial del campeón (Data Dragon, 308×560) dentro de un marco dorado. */
export function ChampionCard({ champion, width, onPress }: Props) {
  const L = useStrings();
  const height = Math.round((width * 560) / 308);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={L.home.championA11y(champion.name)}
      style={({ pressed }) => [styles.frame, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
      <View style={styles.inner}>
        <Image
          source={{ uri: championLoadingArt(champion.id) }}
          style={{ width, height }}
          contentFit="cover"
          transition={350}
          accessibilityIgnoresInvertColors
        />
        <LinearGradient
          colors={['transparent', 'rgba(1,10,19,0.65)', 'rgba(1,10,19,0.96)']}
          locations={[0.55, 0.78, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.caption}>
          <Text style={styles.name} numberOfLines={1}>
            {champion.name}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {champion.title.charAt(0).toUpperCase() + champion.title.slice(1)}
          </Text>
        </View>
      </View>
      <View style={[styles.gem, styles.gemTop]} />
      <View style={[styles.gem, styles.gemBottom]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  frame: {
    padding: 5,
    borderWidth: 1.5,
    borderColor: Colors.gold,
    backgroundColor: 'rgba(1,10,19,0.6)',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  inner: { borderWidth: 1, borderColor: Colors.goldDark, overflow: 'hidden' },
  caption: { position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center', paddingHorizontal: 10 },
  name: { fontFamily: Fonts.display, fontSize: 26, color: Colors.goldLight, letterSpacing: 1 },
  title: { color: Colors.gold, fontSize: 13, marginTop: 2 },
  gem: {
    position: 'absolute',
    alignSelf: 'center',
    width: 12,
    height: 12,
    backgroundColor: Colors.bg,
    borderWidth: 1.5,
    borderColor: Colors.gold,
    transform: [{ rotate: '45deg' }],
  },
  gemTop: { top: -7 },
  gemBottom: { bottom: -7 },
});
