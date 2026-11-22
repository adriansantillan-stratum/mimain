import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Colors, Fonts } from '@/lib/theme';

type Props = {
  label: string;
  onPress: () => void;
  variant?: 'gold' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function GoldButton({ label, onPress, variant = 'gold', disabled, loading, style }: Props) {
  const colors: [string, string] =
    variant === 'danger' ? ['#E84057', '#8E1F2E'] : ['#C8AA6E', '#785A28'];
  const textColor = variant === 'ghost' ? Colors.gold : variant === 'danger' ? '#FFF4F5' : Colors.bg;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        variant === 'ghost' && styles.ghost,
        { opacity: disabled ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}>
      {variant !== 'ghost' ? (
        <LinearGradient colors={colors} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} />
      ) : null}
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    paddingHorizontal: 20,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.gold,
  },
  ghost: { backgroundColor: 'rgba(1, 10, 19, 0.55)' },
  label: { fontFamily: Fonts.display, fontSize: 15, letterSpacing: 1.2, textTransform: 'uppercase', textAlign: 'center' },
});
