import { StyleSheet, Text } from 'react-native';

import { Colors } from '@/lib/theme';

/** Aviso legal obligatorio de Riot (texto de https://developer.riotgames.com/policies/general). */
export const RIOT_DISCLAIMER =
  "MiMain isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.";

export function LegalFooter() {
  return <Text style={styles.text}>{RIOT_DISCLAIMER}</Text>;
}

const styles = StyleSheet.create({
  text: { color: Colors.textMuted, fontSize: 10.5, lineHeight: 15, textAlign: 'center', marginTop: 24 },
});
