import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Colors, tierStyle } from '@/lib/theme';

type Props = {
  /** Nivel de Solo/Dúo: define el color del fondo. */
  tier?: string;
  /** Splash del campeón, muy tenue, detrás del color. */
  backdropUri?: string;
  children: ReactNode;
};

export function TierBackground({ tier, backdropUri, children }: Props) {
  const t = tierStyle(tier);
  return (
    <View style={styles.root}>
      {backdropUri ? (
        <Image
          source={{ uri: backdropUri }}
          style={styles.backdrop}
          contentFit="cover"
          blurRadius={2}
          transition={500}
        />
      ) : null}
      <LinearGradient
        colors={[`${t.accent}D9`, `${t.deep}F0`, Colors.bg]}
        locations={[0, 0.5, 0.92]}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, height: '60%', opacity: 0.55 },
});
