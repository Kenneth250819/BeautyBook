import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type NoticeTone = 'info' | 'success' | 'danger';

type NoticeProps = {
  children: ReactNode;
  /** `info`: aviso neutro. `success`: confirmación. `danger`: error. */
  tone?: NoticeTone;
  style?: StyleProp<ViewStyle>;
};

const TONE_COLOR: Record<NoticeTone, ThemeColor> = {
  info: 'brand',
  success: 'success',
  danger: 'danger',
};

/**
 * Mensaje breve para informar del resultado de una acción.
 *
 * No usa colores fijos: el tono solo elige una clave del tema, así funciona
 * igual en modo claro y oscuro.
 */
export function Notice({ children, tone = 'info', style }: NoticeProps) {
  const theme = useTheme();
  const color = TONE_COLOR[tone];

  return (
    <View
      accessibilityRole="alert"
      style={[styles.base, { backgroundColor: theme.surface, borderColor: color }, style]}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <ThemedText type="small" themeColor={color} style={styles.text}>
        {children}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.pill,
    marginTop: 6,
  },
  text: {
    flex: 1,
  },
});
