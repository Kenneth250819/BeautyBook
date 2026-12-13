import { useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'sm';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Botón principal de la aplicación.
 *
 * Variantes:
 * - `primary`: acción principal (fondo rosa de marca).
 * - `secondary`: acción alternativa sobre tarjetas (fondo blanco con borde).
 * - `ghost`: acción discreta (sin fondo, texto de marca).
 *
 * Funciona igual en Android, iOS y web (incluye estado de pulsado y de hover en web).
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
  testID,
}: ButtonProps) {
  const theme = useTheme();
  const [hovered, setHovered] = useState(false);

  const isDisabled = disabled || loading;

  const colors = {
    primary: {
      background: theme.brand,
      backgroundActive: theme.brandDark,
      border: theme.brand,
      text: 'onBrand' as ThemeColor,
    },
    secondary: {
      background: theme.surface,
      backgroundActive: theme.backgroundElement,
      border: theme.border,
      text: 'text' as ThemeColor,
    },
    ghost: {
      background: 'transparent',
      backgroundActive: theme.brandSoft,
      border: 'transparent',
      text: 'brand' as ThemeColor,
    },
  }[variant];

  const background = hovered && !isDisabled ? colors.backgroundActive : colors.background;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      onHoverIn={Platform.OS === 'web' ? () => setHovered(true) : undefined}
      onHoverOut={Platform.OS === 'web' ? () => setHovered(false) : undefined}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sizeSm : styles.sizeMd,
        {
          backgroundColor: pressed && !isDisabled ? colors.backgroundActive : background,
          borderColor: colors.border,
        },
        fullWidth && styles.fullWidth,
        isDisabled && styles.disabled,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? theme.onBrand : theme.brand}
        />
      ) : (
        <ThemedText
          type={size === 'sm' ? 'smallBold' : 'bodyStrong'}
          themeColor={colors.text}>
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
  },
  sizeMd: {
    minHeight: 52,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  sizeSm: {
    minHeight: 40,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.45,
  },
});
