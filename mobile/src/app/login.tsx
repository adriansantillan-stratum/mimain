import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoldButton } from '@/components/GoldButton';
import { LegalFooter } from '@/components/LegalFooter';
import { TierBackground } from '@/components/TierBackground';
import { detectPlatform, lookupAccount } from '@/lib/profile';
import { getPlatform, PLATFORMS } from '@/lib/regions';
import { ApiError, hasApi } from '@/lib/riot';
import { useAccountActions } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

const DEFAULT_PLATFORM = 'la1';
const TAG_MAX = 5;

/** El tag no lleva «#» ni espacios, y Riot permite hasta 5 caracteres. */
function cleanTag(value: string): string {
  return value.replace(/[#\s]/g, '').slice(0, TAG_MAX);
}

export default function Login() {
  const insets = useSafeAreaInsets();
  const { bye } = useLocalSearchParams<{ bye?: string }>();
  const { save } = useAccountActions();
  const tagInput = useRef<TextInputInstance>(null);
  const [gameName, setGameName] = useState('');
  const [platform, setPlatform] = useState(DEFAULT_PLATFORM);
  const [tagLine, setTagLine] = useState(getPlatform(DEFAULT_PLATFORM).defaultTag);
  // Mientras el jugador no escriba su propio tag, sigue al servidor elegido.
  const [tagEdited, setTagEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function choosePlatform(id: string) {
    setPlatform(id);
    if (!tagEdited) setTagLine(getPlatform(id).defaultTag);
  }

  function onChangeName(value: string) {
    const i = value.indexOf('#');
    if (i < 0) {
      setGameName(value);
      return;
    }
    // Si pega «Nombre#TAG» o escribe «#», separamos el nombre del tag.
    setGameName(value.slice(0, i).trimEnd());
    const tag = cleanTag(value.slice(i + 1));
    if (tag) {
      setTagLine(tag);
      setTagEdited(true);
    } else {
      tagInput.current?.focus();
    }
  }

  function onChangeTag(value: string) {
    const tag = cleanTag(value);
    setTagLine(tag);
    // Si lo borra por completo, vuelve a seguir al servidor.
    setTagEdited(tag.length > 0);
  }

  async function onSubmit() {
    setError(null);
    const name = gameName.trim();
    const tag = tagLine.trim();
    if (name.length < 3 || name.length > 16) {
      setError('Escribe tu nombre de Riot ID (entre 3 y 16 caracteres).');
      return;
    }
    if (tag.length < 2) {
      setError('Escribe tu tag: lo ves en el cliente de LoL, debajo de tu nombre.');
      return;
    }
    const parsed = { gameName: name, tagLine: tag };
    if (!hasApi) {
      setError('Aún no está configurado el servidor (proxy) con la clave de Riot. Mientras tanto, prueba el modo demo.');
      return;
    }
    setLoading(true);
    try {
      const account = await lookupAccount(parsed.gameName, parsed.tagLine, platform);
      const detected = await detectPlatform(account.puuid, platform);
      await save({
        gameName: account.gameName,
        tagLine: account.tagLine,
        puuid: account.puuid,
        platform: detected ?? platform,
      });
      router.replace('/home');
    } catch (e) {
      const notFound = e instanceof ApiError && e.status === 404;
      setError(
        notFound && !tagEdited
          ? `No encontramos «${parsed.gameName}#${parsed.tagLine}». Si tu tag no es ${parsed.tagLine}, escríbelo en el campo # (lo ves en el cliente de LoL, debajo de tu nombre).`
          : notFound
            ? `No encontramos «${parsed.gameName}#${parsed.tagLine}». Revisa el nombre y el tag en el cliente de LoL, debajo de tu nombre.`
            : e instanceof ApiError
              ? e.message
              : 'No pudimos conectar. Intenta de nuevo.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function onDemo() {
    await save({ gameName: 'Invocador', tagLine: 'DEMO', platform: 'la1', demo: true });
    router.replace('/home');
  }

  return (
    <TierBackground tier="UNRANKED">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.brand}>MiMain</Text>
          <Text style={styles.tagline}>Tu campeón, tu rango y tu historial de un vistazo.</Text>

          {bye ? (
            <View style={styles.byeBox}>
              <Text style={styles.byeTitle}>Sesión cerrada. Buen descanso.</Text>
              <Text style={styles.byeText}>
                Recuerda cerrar también League of Legends en tu PC. Vuelve cuando te sientas mejor.
              </Text>
            </View>
          ) : null}

          <View style={styles.idRow}>
            <View style={styles.nameCol}>
              <Text style={styles.label}>Nombre</Text>
              <TextInput
                value={gameName}
                onChangeText={onChangeName}
                placeholder="Tu nombre de Riot ID"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                maxLength={40}
                returnKeyType="go"
                onSubmitEditing={onSubmit}
                style={styles.input}
                accessibilityLabel="Nombre de tu Riot ID"
              />
            </View>
            <View style={styles.tagCol}>
              <Text style={styles.label}>Tag</Text>
              <View style={styles.tagBox}>
                <Text style={styles.hash} onPress={() => tagInput.current?.focus()} accessible={false}>
                  #
                </Text>
                <TextInput
                  ref={tagInput}
                  value={tagLine}
                  onChangeText={onChangeTag}
                  placeholder="TAG"
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  autoComplete="off"
                  selectTextOnFocus
                  returnKeyType="go"
                  onSubmitEditing={onSubmit}
                  style={styles.tagInput}
                  accessibilityLabel="Tag de tu Riot ID, sin el numeral"
                />
              </View>
            </View>
          </View>
          <Text style={styles.hint}>
            El tag se completa con el de tu servidor. Cámbialo solo si el tuyo es distinto.
          </Text>

          <Text style={styles.label}>Servidor</Text>
          <View style={styles.chips}>
            {PLATFORMS.map((p) => {
              const active = p.id === platform;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => choosePlatform(p.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Servidor ${p.label}`}
                  accessibilityState={{ selected: active }}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.hint}>Si Riot lo informa, detectamos tu servidor automáticamente.</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <GoldButton label="Entrar" onPress={onSubmit} loading={loading} />
            <GoldButton label="Ver demo" variant="ghost" onPress={onDemo} />
          </View>

          <LegalFooter />
        </ScrollView>
      </KeyboardAvoidingView>
    </TierBackground>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, gap: 10, maxWidth: 480, width: '100%', alignSelf: 'center' },
  brand: { fontFamily: Fonts.display, fontSize: 44, color: Colors.goldLight, textAlign: 'center', letterSpacing: 3 },
  tagline: { color: Colors.gold, textAlign: 'center', fontSize: 14, marginBottom: 28 },
  label: { color: Colors.textDim, fontSize: 12, letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 8 },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.goldDark,
    backgroundColor: Colors.panel,
    color: Colors.text,
    paddingHorizontal: 14,
    fontSize: 16,
    borderRadius: 4,
  },
  idRow: { flexDirection: 'row', gap: 10 },
  nameCol: { flex: 1, gap: 10 },
  tagCol: { width: 112, gap: 10 },
  tagBox: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.goldDark,
    backgroundColor: Colors.panel,
    borderRadius: 4,
    paddingLeft: 12,
  },
  hash: { color: Colors.gold, fontSize: 18, fontWeight: '700', marginRight: 4 },
  tagInput: { flex: 1, minWidth: 0, height: '100%', color: Colors.text, fontSize: 16, paddingRight: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    backgroundColor: Colors.panel,
    borderRadius: 4,
  },
  chipActive: { borderColor: Colors.gold, backgroundColor: 'rgba(200,170,110,0.18)' },
  chipText: { color: Colors.textDim, fontWeight: '600' },
  chipTextActive: { color: Colors.goldLight },
  hint: { color: Colors.textMuted, fontSize: 12 },
  error: { color: Colors.loss, fontSize: 14, lineHeight: 20, marginTop: 6 },
  actions: { gap: 10, marginTop: 18 },
  byeBox: {
    borderWidth: 1,
    borderColor: Colors.hextech,
    backgroundColor: 'rgba(10,200,185,0.08)',
    padding: 14,
    borderRadius: 4,
    marginBottom: 12,
    gap: 4,
  },
  byeTitle: { color: Colors.hextech, fontWeight: '700', fontSize: 15 },
  byeText: { color: Colors.text, fontSize: 13.5, lineHeight: 19 },
});
