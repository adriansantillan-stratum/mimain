import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { timeAgo } from '@/lib/format';
import { errorInfo, useStrings } from '@/lib/i18n';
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

type ErrorProps = {
  error: unknown;
  onRetry: () => void;
  onChangeAccount?: () => void;
  /** Qué se estaba cargando (p. ej. «No pudimos cargar tu perfil»). */
  context?: string;
};

/** Pantalla de error: título y mensaje según el caso (sin conexión, 4xx, 5xx…) y el código HTTP. */
export function ErrorState({ error, onRetry, onChangeAccount, context }: ErrorProps) {
  const L = useStrings();
  const info = errorInfo(error, L);
  return (
    <View style={styles.root} accessibilityRole="alert">
      <Text style={styles.context}>{context ?? L.errors.loadProfile}</Text>
      <Text style={styles.title}>{info.title}</Text>
      <Text style={styles.message}>{info.message}</Text>
      {info.code ? <Text style={styles.code}>{info.code}</Text> : null}
      <View style={styles.actions}>
        <GoldButton label={L.common.retry} onPress={onRetry} />
        {onChangeAccount ? <GoldButton label={L.common.changeAccount} variant="ghost" onPress={onChangeAccount} /> : null}
      </View>
    </View>
  );
}

type StatusProps = {
  /** Cuándo llegaron los datos que se ven. */
  updatedAt: number;
  /** Error de la última actualización, si falló pero quedaron datos anteriores. */
  refreshError?: unknown;
  failed?: number;
  total?: number;
};

/**
 * Estado de los datos cuando hay algo que mostrar: al día (2xx), incompletos (algunas partidas
 * fallaron) o viejos (la última actualización falló y se muestran los anteriores).
 */
export function DataStatus({ updatedAt, refreshError, failed = 0, total = 0 }: StatusProps) {
  const L = useStrings();
  // Redibuja cada 30 s para que «actualizado hace X» no se quede en «ahora».
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  if (refreshError) {
    const info = errorInfo(refreshError, L);
    return (
      <Text style={[styles.status, styles.warn]} accessibilityRole="alert">
        {L.status.stale(info.title)}
        {info.code ? ` · ${info.code}` : ''}
      </Text>
    );
  }
  if (failed > 0) {
    return (
      <Text style={[styles.status, styles.warn]} accessibilityRole="alert">
        {L.status.partial(failed, total)}
      </Text>
    );
  }
  return <Text style={styles.status}>{L.status.updated(timeAgo(updatedAt, L, now))}</Text>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  label: { color: Colors.textDim, fontSize: 14, letterSpacing: 1 },
  context: { color: Colors.textDim, fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', textAlign: 'center' },
  title: { fontFamily: Fonts.display, fontSize: 20, color: Colors.goldLight, textAlign: 'center' },
  message: { color: Colors.textDim, fontSize: 14, textAlign: 'center', lineHeight: 20, maxWidth: 340 },
  code: { color: Colors.textDim, fontSize: 11.5, opacity: 0.7, letterSpacing: 0.5 },
  actions: { alignSelf: 'stretch', gap: 10, marginTop: 8, maxWidth: 360, width: '100%', marginHorizontal: 'auto' },
  status: { color: Colors.textDim, fontSize: 11.5, textAlign: 'center' },
  warn: {
    color: Colors.goldLight,
    backgroundColor: 'rgba(200,155,60,0.12)',
    borderColor: 'rgba(200,155,60,0.35)',
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    overflow: 'hidden',
  },
});
