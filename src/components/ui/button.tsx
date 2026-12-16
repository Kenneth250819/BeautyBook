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
import { Spacing, type ThemeColor } from '@/constants/theme';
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
  /** Muestra flecha ↗ al final (estilo editorial). */
  showArrow?: boolean;
};

/**
 * Botón editorial: rectangular, sin bordes redondeados.
 * primary: fondo rosa, texto oscuro. secondary: borde fino. ghost: enlace.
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
  showArrow = variant === 'primary',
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
      background: 'transparent',
      backgroundActive: theme.backgroundElement,
      border: theme.border,
      text: 'text' as ThemeColor,
    },
    ghost: {
      background: 'transparent',
      backgroundActive: 'transparent',
      border: 'transparent',
      text: 'text' as ThemeColor,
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
          borderBottomColor: variant === 'ghost' ? theme.text : colors.border,
        },
        variant === 'ghost' && styles.ghost,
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
          themeColor={colors.text}
          style={styles.label}>
          {label}
          {showArrow ? ' ↗' : ''}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 0,
    borderWidth: 1,
    flexDirection: 'row',
  },
  sizeMd: {
    minHeight: 52,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  sizeSm: {
    minHeight: 42,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  ghost: {
    borderWidth: 0,
    borderBottomWidth: 1,
    paddingHorizontal: 0,
    minHeight: 36,
    alignSelf: 'flex-start',
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.45,
  },
  label: {
    letterSpacing: 0.2,
  },
});
