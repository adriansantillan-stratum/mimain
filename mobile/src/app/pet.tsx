import { Redirect } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LegalFooter } from '@/components/LegalFooter';
import { MimoArt } from '@/components/MimoArt';
import { MOOD_COLOR, XpBar } from '@/components/PetCard';
import { ErrorState, LoadingState } from '@/components/StateViews';
import { useStaticData, type ChampionInfo } from '@/lib/ddragon';
import { formatPlayTime, timeAgo } from '@/lib/format';
import { AURA_COPY, EMBLEMS, MOOD_COPY, REST_RULES, STAGES, XP, type PetEvent } from '@/lib/pet';
import { describePet, usePet } from '@/lib/petStore';
import { useProfile } from '@/lib/profile';
import { useSavedAccount } from '@/lib/storage';
import { Colors, Fonts } from '@/lib/theme';

type Tone = 'gold' | 'bad' | 'muted';

function eventCopy(e: PetEvent, champions: Record<number, ChampionInfo>) {
  const champ = (id: number) => champions[id]?.name ?? 'tu campeón';
  const row = (title: string, detail: string, xp: string, tone: Tone) => ({ title, detail, xp, tone });
  switch (e.kind) {
    case 'born':
      return row(
        'Mimo nació',
        e.games ? `Creció con tus últimas ${e.games} partidas` : 'Te acompañará desde tu próxima partida',
        '',
        'muted',
      );
    case 'rest':
      return e.kept
        ? row('Descansaste como dijiste', e.level === 'rojo' ? 'Paraste por hoy' : 'Hiciste una pausa', `+${e.xp} XP`, 'gold')
        : row('Volviste antes de descansar', 'Sin bonus esta vez. No pasa nada.', '0 XP', 'muted');
    case 'match':
      if (e.afk) return row(`AFK con ${champ(e.championId)}`, 'Se reinició tu racha sin AFK y Mimo se asustó', '0 XP', 'bad');
      if (e.remake) return row('Remake', 'No cuenta para Mimo', '0 XP', 'muted');
      return row(
        `${e.win ? 'Victoria' : 'Derrota'} con ${champ(e.championId)}`,
        e.reasons.length ? e.reasons.join(' · ') : 'Partida completa',
        `+${e.xp} XP`,
        'gold',
      );
  }
}

const TONE_COLOR: Record<Tone, string> = { gold: Colors.gold, bad: Colors.loss, muted: Colors.textDim };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Explica con datos por qué Mimo está como está (las mismas reglas que `moodScore`). */
function moodWhy(pet: ReturnType<typeof describePet>): string[] {
  const { mood, factors: f, sessionReasons, idleMinutes } = pet;
  if (mood.key === 'cansado') return ['Tu sesión de ahora sugiere descansar:', ...sessionReasons];
  if (mood.key === 'dormido') {
    return [
      idleMinutes === null
        ? 'Todavía no hay partidas recientes.'
        : `Tu última partida terminó ${timeAgo(Date.now() - idleMinutes * 60000)}. Mimo duerme tras 12 h sin jugar.`,
    ];
  }
  const lines: string[] = [];
  if (f.wins + f.losses > 0) {
    lines.push(
      `${plural(f.wins, 'victoria', 'victorias')} (+8) y ${plural(f.losses, 'derrota', 'derrotas')} (−6) en las últimas 24 h`,
    );
  }
  if (f.gestures > 0) lines.push(`${plural(f.gestures, 'gesto', 'gestos')} de equipo (+2 cada uno)`);
  if (f.rests > 0) lines.push(`${plural(f.rests, 'descanso cumplido', 'descansos cumplidos')} (+20)`);
  if (f.afk > 0) lines.push(`${plural(f.afk, 'AFK', 'AFK')} en las últimas 48 h (−35)`);
  if (lines.length === 0) lines.push('Sin partidas en las últimas 24 h: Mimo está en su punto de calma.');
  return lines;
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Rule({ xp, text }: { xp: string; text: string }) {
  return (
    <View style={styles.rule}>
      <Text style={styles.ruleXp}>{xp}</Text>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

export default function PetScreen() {
  const insets = useSafeAreaInsets();
  const { data: saved } = useSavedAccount();
  const profileQuery = useProfile(saved);
  const petQuery = usePet(profileQuery.data);
  const staticQuery = useStaticData();

  if (saved === null) return <Redirect href="/login" />;
  if (profileQuery.isError) return <ErrorState error={profileQuery.error} onRetry={() => profileQuery.refetch()} />;
  if (!profileQuery.data || !petQuery.data) return <LoadingState label="Despertando a Mimo…" />;

  const profile = profileQuery.data;
  const ledger = petQuery.data;
  const pet = describePet(ledger, profile.matches);
  const { info, stage, mood, streak, aura, emblem, pledge, bestToday, games } = pet;
  const champions = staticQuery.data?.champions ?? {};
  const copy = MOOD_COPY[mood.key];
  const color = MOOD_COLOR[mood.key];
  const next = STAGES[stage + 1];
  const why = moodWhy(pet);

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      {profile.demo ? <Text style={styles.demo}>DEMO · datos ficticios</Text> : null}

      <View style={styles.habitat}>
        <MimoArt stage={stage} mood={mood.key} aura={aura} emblem={emblem} size={240} />
      </View>
      <Text style={styles.name}>Mimo</Text>
      <Text style={styles.stage}>
        {STAGES[stage].name} · Nivel {info.level}
      </Text>

      <View style={styles.xpBlock}>
        <XpBar progress={info.progress} height={10} />
        <Text style={styles.xpText}>
          {info.current} / {info.needed} XP para el nivel {info.level + 1}
          {next ? ` · evoluciona a ${next.name} en el nivel ${next.minLevel}` : ''}
        </Text>
      </View>

      <View style={[styles.moodCard, { borderColor: color }]}>
        <View style={styles.moodHead}>
          <Text style={[styles.moodLabel, { color }]}>{copy.label}</Text>
          <Text style={styles.moodScore}>Ánimo {mood.score}/100</Text>
        </View>
        <Text style={styles.body}>{copy.message}</Text>
        <Text style={styles.whyTitle}>Por qué está así</Text>
        {why.map((line) => (
          <Text key={line} style={styles.why}>
            • {line}
          </Text>
        ))}
        <Text style={styles.note}>
          Cada partida pesa al principio y se borra sola en 24 h. El ánimo no quita nivel ni equipo.
        </Text>
      </View>

      {pledge ? (
        <View style={[styles.panel, { borderColor: Colors.hextech }]}>
          <Text style={styles.panelTitle}>Descanso prometido</Text>
          <Text style={styles.body}>
            {pledge.remainingMs > 0
              ? `Si esperas ${formatPlayTime(pledge.remainingMs / 60000)} más antes de volver a jugar, Mimo gana +${pledge.xp} XP.`
              : `¡Cumpliste ${pledge.label}! Mimo recibirá +${pledge.xp} XP cuando vuelvas a jugar.`}
          </Text>
        </View>
      ) : null}

      <Text style={styles.section}>Equipo de Mimo</Text>
      <View style={styles.panel}>
        <Text style={styles.body}>
          <Text style={styles.strong}>{STAGES[stage].name}: </Text>
          {STAGES[stage].gear}.
          {next ? ` En el nivel ${next.minLevel} será ${next.name}: ${next.gear}.` : ' Es su forma final.'}
        </Text>
        {stage >= 2 ? (
          <Text style={styles.body}>
            <Text style={styles.strong}>Emblema del escudo: {EMBLEMS[emblem].name}. </Text>
            {EMBLEMS[emblem].detail} Sale del gesto de equipo que más repites en tus últimas 20 partidas.
          </Text>
        ) : (
          <Text style={styles.body}>
            <Text style={styles.strong}>Emblema del escudo: </Text>
            llega con el escudo, en el nivel 6. Hoy sería «{EMBLEMS[emblem].name}»: {EMBLEMS[emblem].detail.toLowerCase()}
          </Text>
        )}
        <Text style={styles.body}>
          <Text style={styles.strong}>Aura: {AURA_COPY[aura]}. </Text>
          Brilla cuando Mimo está feliz o tranquilo, y más con 10 partidas seguidas sin AFK. Se apaga si está
          decaído, triste o agotado.
        </Text>
      </View>

      <View style={styles.stats}>
        <Stat value={String(streak)} label="Racha sin AFK" />
        <Stat value={String(ledger.xp)} label="XP total" />
        <Stat value={String(games)} label="Partidas con Mimo" />
      </View>

      {bestToday ? (
        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Tu mejor partida de hoy</Text>
          <Text style={styles.body}>
            {champions[bestToday.championId]?.name ?? 'Tu campeón'} · {bestToday.kda.join('/')}
            {bestToday.win ? ' · Victoria' : ' · Derrota'}
          </Text>
        </View>
      ) : null}

      <Text style={styles.section}>Últimos momentos</Text>
      <View style={styles.panel}>
        {ledger.events.slice(0, 10).map((e) => {
          const c = eventCopy(e, champions);
          return (
            <View key={`${e.kind}_${e.id}`} style={styles.event}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eventTitle}>{c.title}</Text>
                <Text style={styles.eventDetail}>
                  {c.detail} · {timeAgo(e.at)}
                </Text>
              </View>
              {c.xp ? <Text style={[styles.eventXp, { color: TONE_COLOR[c.tone] }]}>{c.xp}</Text> : null}
            </View>
          );
        })}
      </View>

      <Text style={styles.section}>Cómo crece Mimo</Text>
      <View style={styles.panel}>
        <Rule xp={`+${XP.game}`} text="Terminar una partida sin irte AFK." />
        <Rule xp={`+${XP.win}`} text="Ganar. Suma poco a propósito: Mimo no premia solo ganar." />
        <Rule
          xp={`+${XP.teamEach}`}
          text={`Por cada gesto de equipo: participar en los asesinatos, salvar a un aliado, curar o proteger, dar visión (máx. +${XP.teamMax}).`}
        />
        <Rule
          xp={`+${REST_RULES.amarillo.xp}/${REST_RULES.rojo.xp}`}
          text="Cumplir la pausa (amarillo) o el descanso (rojo) que elegiste en «¿Cómo te sientes?»."
        />
        <Rule xp="0" text="Irte AFK o un remake. Perder no quita XP: solo baja un poco el ánimo, que se recupera solo." />
        <Text style={styles.note}>
          El nivel y el equipo de Mimo nunca se pierden. El ánimo, el aura y el emblema cambian con lo reciente.
          Mimo vive en este teléfono y no se compara con nadie.
        </Text>
      </View>

      <LegalFooter />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12, maxWidth: 560, width: '100%', alignSelf: 'center' },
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
  habitat: {
    alignSelf: 'center',
    width: 272,
    height: 272,
    borderRadius: 136,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,200,185,0.07)',
    borderWidth: 1,
    borderColor: Colors.panelBorder,
  },
  name: { fontFamily: Fonts.display, color: Colors.goldLight, fontSize: 30, textAlign: 'center', letterSpacing: 2 },
  stage: { color: Colors.textDim, fontSize: 14, textAlign: 'center', marginTop: -8 },
  xpBlock: { gap: 6 },
  xpText: { color: Colors.textDim, fontSize: 12.5, textAlign: 'center' },
  moodCard: { borderWidth: 1.5, borderRadius: 6, padding: 14, gap: 6, backgroundColor: Colors.bgSoft },
  moodHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  moodLabel: { fontFamily: Fonts.display, fontSize: 18, letterSpacing: 1 },
  moodScore: { color: Colors.textDim, fontSize: 12.5 },
  whyTitle: { color: Colors.goldLight, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  why: { color: Colors.text, fontSize: 13.5, lineHeight: 19 },
  strong: { color: Colors.goldLight, fontWeight: '700' },
  body: { color: Colors.text, fontSize: 14.5, lineHeight: 21 },
  panel: {
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    backgroundColor: Colors.bgSoft,
    padding: 14,
    borderRadius: 4,
    gap: 10,
  },
  panelTitle: {
    fontFamily: Fonts.displayRegular,
    color: Colors.goldLight,
    fontSize: 12.5,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  stats: { flexDirection: 'row', gap: 8 },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.panelBorder,
    borderRadius: 4,
    backgroundColor: Colors.bgSoft,
  },
  statValue: { color: Colors.text, fontSize: 22, fontWeight: '700' },
  statLabel: { color: Colors.textDim, fontSize: 11.5, textAlign: 'center' },
  section: {
    fontFamily: Fonts.displayRegular,
    color: Colors.goldLight,
    fontSize: 13,
    letterSpacing: 3,
    textTransform: 'uppercase',
    textAlign: 'center',
    marginTop: 8,
  },
  event: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  eventTitle: { color: Colors.text, fontSize: 14, fontWeight: '600' },
  eventDetail: { color: Colors.textDim, fontSize: 12, lineHeight: 17 },
  eventXp: { fontSize: 14, fontWeight: '700' },
  rule: { flexDirection: 'row', gap: 10 },
  ruleXp: { width: 52, color: Colors.gold, fontWeight: '700', fontSize: 14 },
  ruleText: { flex: 1, color: Colors.text, fontSize: 13.5, lineHeight: 19 },
  note: { color: Colors.textDim, fontSize: 12.5, lineHeight: 18 },
});
