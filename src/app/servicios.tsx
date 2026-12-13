import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppHeader, Button, Card, Screen } from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Categorías previstas para el catálogo. Los datos reales llegan con el catálogo (Etapa 3). */
const CATEGORIES = [
  'Tintes',
  'Balayage',
  'Mechas',
  'Cortes',
  'Tratamientos capilares',
  'Alisados',
] as const;

export default function ServicesScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <AppHeader eyebrow="Catálogo" title="Servicios" />

      <View style={styles.intro}>
        <ThemedText themeColor="textSecondary">
          Estos son los servicios que ofrecerá el salón. El catálogo completo, con precios y
          duración de cada servicio, estará disponible muy pronto.
        </ThemedText>
      </View>

      <Card variant="soft" style={[styles.section, styles.sectionContent]}>
        <ThemedText type="overline" themeColor="textMuted">
          Categorías
        </ThemedText>

        <View style={styles.chips}>
          {CATEGORIES.map((category) => (
            <View
              key={category}
              style={[
                styles.chip,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ThemedText type="small" themeColor="textSecondary">
                {category}
              </ThemedText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={[styles.section, styles.sectionContent]}>
        <ThemedText type="subtitle">Precios y duración</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Cuando el catálogo esté publicado podrás consultar aquí el precio y la duración estimada
          de cada servicio antes de reservar.
        </ThemedText>

        <Button
          label="Volver al inicio"
          variant="secondary"
          onPress={() => router.replace('/')}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginTop: Spacing.xl,
  },
  section: {
    marginTop: Spacing.xl,
  },
  sectionContent: {
    gap: Spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
});
