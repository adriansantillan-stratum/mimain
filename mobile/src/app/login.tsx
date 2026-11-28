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
import { errorCase, errorText, useI18n } from '@/lib/i18n';
import { detectPlatform, lookupAccount } from '@/lib/profile';
import { getPlatform, platformForRegion, PLATFORMS } from '@/lib/regions';
import { ApiError, hasApi } from '@/lib/riot';
import { rsoErrorText, signInWithRiot, useRsoEnabled } from '@/lib/rso';
import { useAccountActions } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

const TAG_MAX = 5;

/** El tag no lleva «#» ni espacios, y Riot permite hasta 5 caracteres. */
function cleanTag(value: string): string {
  return value.replace(/[#\s]/g, '').slice(0, TAG_MAX);
}

export default function Login() {
  const insets = useSafeAreaInsets();
  const { L, lang, region } = useI18n();
  const { bye } = useLocalSearchParams<{ bye?: string }>();
  const { save } = useAccountActions();
  const tagInput = useRef<TextInputInstance>(null);
  // Servidor inicial según el país del teléfono (el jugador puede cambiarlo).
  const [initialPlatform] = useState(() => platformForRegion(region, lang));
  const [gameName, setGameName] = useState('');
  const [platform, setPlatform] = useState(initialPlatform);
  const [tagLine, setTagLine] = useState(getPlatform(initialPlatform).defaultTag);
  // Mientras el jugador no escriba su propio tag, sigue al servidor elegido.
  const [tagEdited, setTagEdited] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // «Entrar con Riot» aparece solo cuando el proxy tiene las credenciales de RSO.
  const rsoEnabled = useRsoEnabled();
  const [riotLoading, setRiotLoading] = useState(false);
  const [riotError, setRiotError] = useState<string | null>(null);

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

  async function onRiot() {
    setRiotError(null);
    setRiotLoading(true);
    try {
      await signInWithRiot({ fallbackPlatform: platform, save });
    } catch (e) {
      setRiotError(rsoErrorText(e, L));
    } finally {
      setRiotLoading(false);
    }
  }

  async function onSubmit() {
    setError(null);
    const name = gameName.trim();
    const tag = tagLine.trim();
    if (name.length < 3 || name.length > 16) {
      setError(L.login.errName);
      return;
    }
    if (tag.length < 2) {
      setError(L.login.errTag);
      return;
    }
    const parsed = { gameName: name, tagLine: tag };
    if (!hasApi) {
      setError(L.login.errNoApi);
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
      // Un 404 de Riot es «no existe esa cuenta»; cualquier otro caso tiene su propio mensaje.
      const notFound = errorCase(e) === 'notFound';
      const riotId = `${parsed.gameName}#${parsed.tagLine}`;
      setError(
        notFound && !tagEdited
          ? L.login.notFoundDefaultTag(riotId, parsed.tagLine)
          : notFound
            ? L.login.notFound(riotId)
            : e instanceof ApiError
              ? errorText(e, L)
              : L.login.errConnect,
      );
    } finally {
      setLoading(false);
    }
  }

  async function onDemo() {
    await save({ gameName: L.login.demoName, tagLine: 'DEMO', platform: initialPlatform, demo: true });
    router.replace('/home');
  }

  return (
    <TierBackground tier="UNRANKED">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.content, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.brand}>MiMain</Text>
          <Text style={styles.tagline}>{L.login.tagline}</Text>

          {bye ? (
            <View style={styles.byeBox}>
              <Text style={styles.byeTitle}>{L.login.byeTitle}</Text>
              <Text style={styles.byeText}>{L.login.byeText}</Text>
            </View>
          ) : null}

          {rsoEnabled ? (
            <View style={styles.riotBox}>
              <GoldButton label={L.login.riot.button} onPress={onRiot} loading={riotLoading} />
              <Text style={styles.riotHint}>{L.login.riot.hint}</Text>
              {riotError ? (
                <Text style={styles.error} accessibilityRole="alert">
                  {riotError}
                </Text>
              ) : null}
              <View style={styles.orRow}>
                <View style={styles.orLine} />
                <Text style={styles.orText}>{L.login.riot.or}</Text>
                <View style={styles.orLine} />
              </View>
            </View>
          ) : null}

          <View style={styles.idRow}>
            <View style={styles.nameCol}>
              <Text style={styles.label}>{L.login.name}</Text>
              <TextInput
                value={gameName}
                onChangeText={onChangeName}
                placeholder={L.login.namePlaceholder}
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                maxLength={40}
                returnKeyType="go"
                onSubmitEditing={onSubmit}
                style={styles.input}
                accessibilityLabel={L.login.nameA11y}
              />
            </View>
            <View style={styles.tagCol}>
              <Text style={styles.label}>{L.login.tag}</Text>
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
                  accessibilityLabel={L.login.tagA11y}
                />
              </View>
            </View>
          </View>
          <Text style={styles.hint}>{L.login.tagHint}</Text>

          <Text style={styles.label}>{L.login.server}</Text>
          <View style={styles.chips}>
            {PLATFORMS.map((p) => {
              const active = p.id === platform;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => choosePlatform(p.id)}
                  accessibilityRole="button"
                  accessibilityLabel={L.login.serverA11y(p.label)}
                  accessibilityState={{ selected: active }}
                  style={[styles.chip, active && styles.chipActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.hint}>{L.login.serverHint}</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <GoldButton
              label={L.login.enter}
              onPress={onSubmit}
              loading={loading}
              variant={rsoEnabled ? 'ghost' : 'gold'}
            />
            <GoldButton label={L.login.demo} variant="ghost" onPress={onDemo} />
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
  riotBox: { gap: 10, marginBottom: 6 },
  riotHint: { color: Colors.textDim, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  orRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  orLine: { flex: 1, height: 1, backgroundColor: Colors.panelBorder },
  orText: { color: Colors.textMuted, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase' },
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
