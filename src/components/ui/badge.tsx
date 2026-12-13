import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type BadgeTone = 'brand' | 'neutral';

type BadgeProps = {
  label: string;
  /** `brand`: destaca sobre el fondo. `neutral`: información discreta. */
  tone?: BadgeTone;
  style?: StyleProp<ViewStyle>;
};

/**
 * Etiqueta pequeña para estados ("Próximamente", "Nuevo", "Disponible"...).
 *
 * No es un botón: solo informa. Si algún día necesitas que se pueda pulsar,
 * envuélvela en un `Pressable`.
 */
export function Badge({ label, tone = 'brand', style }: BadgeProps) {
  const theme = useTheme();
  const isBrand = tone === 'brand';

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: isBrand ? theme.brandSoft : theme.backgroundElement,
          borderColor: isBrand ? 'transparent' : theme.border,
        },
        style,
      ]}>
      <ThemedText type="caption" themeColor={isBrand ? 'brand' : 'textSecondary'}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
});
