import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, Text } from 'react-native';

import { useStrings } from '@/lib/i18n';
import { Colors, Fonts } from '@/lib/theme';

const native = Platform.OS !== 'web';

/** Splash animado dentro de la app (Expo Go no muestra el splash nativo). */
export function IntroSplash({ onDone }: { onDone: () => void }) {
  const L = useStrings();
  const [appear] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.sequence([
      Animated.timing(appear, { toValue: 1, duration: 650, useNativeDriver: native }),
      Animated.delay(650),
      Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: native }),
    ]).start(() => onDone());
  }, [appear, fade, onDone]);

  const scale = appear.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { opacity: fade }]} pointerEvents="none">
      <Animated.View style={[styles.center, { opacity: appear, transform: [{ scale }] }]}>
        <Image source={require('@/assets/images/splash-icon.png')} style={styles.logo} contentFit="contain" />
        <Text style={styles.title}>MiMain</Text>
        <Text style={styles.tagline}>{L.intro.tagline}</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  center: { alignItems: 'center' },
  logo: { width: 132, height: 132 },
  title: { fontFamily: Fonts.display, fontSize: 40, color: Colors.goldLight, letterSpacing: 3, marginTop: 18 },
  tagline: { color: Colors.gold, fontSize: 13, letterSpacing: 2, marginTop: 6, textTransform: 'uppercase' },
});
