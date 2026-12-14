import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = {
  children: ReactNode;
  /** Permite desplazar el contenido. Ponlo en `false` para pantallas de altura fija. */
  scroll?: boolean;
  /** Aplica el margen lateral y superior estándar. */
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

/**
 * Contenedor base de todas las pantallas.
 *
 * Centraliza:
 * - el color de fondo del tema,
 * - las áreas seguras (notch, barra de estado, barra de pestañas),
 * - el ancho máximo del contenido en web y tablet,
 * - los márgenes laterales.
 *
 * Así todas las pantallas se ven igual en Android, iOS y web.
 */
export function Screen({
  children,
  scroll = true,
  padded = true,
  style,
  contentContainerStyle,
}: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  // En web no hay barra de pestañas inferior, pero sí puede haber un pie de página.
  const bottom = insets.bottom + (Platform.OS === 'web' ? Spacing.xxl : BottomTabInset + Spacing.xxl);
  const top = insets.top + (padded ? Spacing.xl : 0);
  const horizontal = padded ? Math.max(Spacing.xl, insets.left + Spacing.lg) : 0;

  const content = (
    <View
      style={[
        styles.content,
        !scroll && styles.flex,
        { paddingTop: top, paddingHorizontal: horizontal },
      ]}>
      <View style={[styles.inner, contentContainerStyle]}>{children}</View>
    </View>
  );

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }, style]}>
      {scroll ? (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={{ paddingBottom: bottom }}
          // Evita que iOS sume sus propios márgenes y se dupliquen los espacios.
          contentInsetAdjustmentBehavior="never"
          // Los formularios de acceso necesitan pulsar un botón con el teclado abierto.
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}>
          {content}
        </ScrollView>
      ) : (
        <View style={[styles.flex, { paddingBottom: bottom }]}>{content}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    width: '100%',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
});
