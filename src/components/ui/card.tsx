import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { BorderWidth, Radius, Shadows, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type CardProps = {
  children: ReactNode;
  /** `surface`: tarjeta blanca elevada. `soft`: bloque tenue sin sombra. */
  variant?: 'surface' | 'soft';
  /** Padding interno estándar. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
};

/**
 * Tarjeta base para agrupar contenido.
 *
 * Usa el mismo radio, borde, sombra y espaciado en todas las plataformas,
 * así una tarjeta se ve idéntica en Android, iOS y web.
 */
export function Card({ children, variant = 'surface', padded = true, style }: CardProps) {
  const theme = useTheme();
  const isSoft = variant === 'soft';

  return (
    <View
      style={[
        styles.base,
        padded && styles.padded,
        {
          backgroundColor: isSoft ? theme.surfaceMuted : theme.surface,
          borderColor: isSoft ? 'transparent' : theme.border,
        },
        !isSoft && Shadows.card,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    overflow: 'hidden',
  },
  padded: {
    padding: Spacing.xl,
  },
});
