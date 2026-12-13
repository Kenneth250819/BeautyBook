import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AppHeaderProps = {
  /** Texto pequeño en mayúsculas sobre el título (ej. "BIENVENIDA"). */
  eyebrow?: string;
  title?: string;
  /** Contenido opcional a la derecha (icono de cuenta, ajustes...). */
  right?: ReactNode;
  /** Muestra el monograma de la marca. */
  showMark?: boolean;
};

/**
 * Encabezado de marca reutilizable.
 *
 * En móvil ocupa el ancho completo; en web se mantiene dentro del ancho máximo
 * de contenido porque `Screen` ya centra la columna.
 */
export function AppHeader({
  eyebrow,
  title = 'BeautyBook',
  right,
  showMark = true,
}: AppHeaderProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {showMark && (
        <View
          style={[
            styles.mark,
            { backgroundColor: theme.brandSoft, borderColor: theme.border },
          ]}>
          <ThemedText style={[styles.markLetter, { color: theme.brand }]}>B</ThemedText>
        </View>
      )}

      <View style={styles.titles}>
        {eyebrow ? (
          <ThemedText type="overline" themeColor="brand">
            {eyebrow}
          </ThemedText>
        ) : null}
        <ThemedText type="title" numberOfLines={1}>
          {title}
        </ThemedText>
      </View>

      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markLetter: {
    fontFamily: Fonts.serif,
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
  },
  titles: {
    flex: 1,
    gap: Spacing.xs / 2,
  },
  right: {
    marginLeft: Spacing.sm,
  },
});
