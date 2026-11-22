import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { ApiError } from '@/lib/riot';
import { Colors, Fonts } from '@/lib/theme';

import { GoldButton } from './GoldButton';

export function LoadingState({ label }: { label: string }) {
  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color={Colors.gold} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

type ErrorProps = { error: unknown; onRetry: () => void; onChangeAccount?: () => void };

export function ErrorState({ error, onRetry, onChangeAccount }: ErrorProps) {
  const message =
    error instanceof ApiError ? error.message : 'Ocurrió un problema inesperado. Intenta de nuevo.';
  return (
    <View style={styles.root}>
      <Text style={styles.title}>No pudimos cargar tu perfil</Text>
      <Text style={styles.message}>{message}</Text>
      <View style={styles.actions}>
        <GoldButton label="Reintentar" onPress={onRetry} />
        {onChangeAccount ? <GoldButton label="Cambiar cuenta" variant="ghost" onPress={onChangeAccount} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  label: { color: Colors.textDim, fontSize: 14, letterSpacing: 1 },
  title: { fontFamily: Fonts.display, fontSize: 20, color: Colors.goldLight, textAlign: 'center' },
  message: { color: Colors.textDim, fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 340 },
  actions: { alignSelf: 'stretch', gap: 10, marginTop: 8, maxWidth: 360, width: '100%', marginHorizontal: 'auto' },
});
