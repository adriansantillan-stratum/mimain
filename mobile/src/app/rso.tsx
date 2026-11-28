/**
 * Vuelta de «Entrar con Riot»: `mimain://rso?r=…` (o `?error=…`).
 *
 * Normalmente la recibe `signInWithRiot` en la pantalla de entrada, pero Android también abre
 * esta pantalla, y si cerró la app mientras el jugador estaba en Riot, es la única que la recibe.
 * `finishRiotSignIn` canjea el paquete una sola vez aunque lleguen las dos.
 */
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';

import { GoldButton } from '@/components/GoldButton';
import { TierBackground } from '@/components/TierBackground';
import { useI18n } from '@/lib/i18n';
import { platformForRegion } from '@/lib/regions';
import { finishRiotSignIn, rsoErrorText } from '@/lib/rso';
import { useAccountActions } from '@/lib/storage';
import { Colors } from '@/lib/theme';

export default function RsoReturn() {
  const { L, lang, region } = useI18n();
  const { r, error } = useLocalSearchParams<{ r?: string; error?: string }>();
  const { save } = useAccountActions();
  // En la web, esta página se abre en la ventana emergente del inicio de sesión: le pasa la
  // dirección a la ventana principal (que termina el proceso) y se cierra.
  const [inPopup] = useState(() => Platform.OS === 'web' && WebBrowser.maybeCompleteAuthSession().type === 'success');
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (inPopup) return;
    finishRiotSignIn({ r, error }, { fallbackPlatform: platformForRegion(region, lang), save }).catch((e) =>
      setMessage(rsoErrorText(e, L)),
    );
    // Solo al abrir la pantalla: el paquete se canjea una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <TierBackground tier="UNRANKED">
      <View style={styles.center}>
        {message ? (
          <>
            <Text style={styles.error} accessibilityRole="alert">
              {message}
            </Text>
            <GoldButton label={L.login.riot.back} onPress={() => router.replace('/login')} />
          </>
        ) : (
          <>
            <ActivityIndicator color={Colors.gold} size="large" />
            <Text style={styles.text}>{L.login.riot.finishing}</Text>
          </>
        )}
      </View>
    </TierBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'stretch', padding: 32, gap: 18, maxWidth: 480, width: '100%', alignSelf: 'center' },
  text: { color: Colors.textDim, fontSize: 15, textAlign: 'center' },
  error: { color: Colors.text, fontSize: 15, lineHeight: 22, textAlign: 'center' },
});
