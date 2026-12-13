import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppHeader, Button, Card, Screen } from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STEPS = [
  {
    title: 'Elige tu servicio',
    text: 'Explora el catálogo y encuentra el tratamiento que buscas.',
  },
  {
    title: 'Escoge día y hora',
    text: 'Te mostraremos únicamente los horarios disponibles.',
  },
  {
    title: 'Confirma tu cita',
    text: 'Guarda tu reserva y consúltala cuando quieras.',
  },
] as const;

export default function HomeScreen() {
  const theme = useTheme();

  return (
    <Screen>
      <AppHeader eyebrow="Salón de belleza" title="BeautyBook" />

      <View style={styles.hero}>
        <ThemedText type="display">Tu belleza,{'\n'}a tu tiempo.</ThemedText>
        <ThemedText themeColor="textSecondary">
          Descubre nuestros servicios y reserva tu próxima cita en pocos pasos.
        </ThemedText>

        <Button
          label="Ver servicios"
          onPress={() => router.push('/servicios')}
          fullWidth
          style={styles.cta}
        />
      </View>

      <Card variant="soft" style={[styles.section, styles.sectionContent]}>
        <ThemedText type="overline" themeColor="textMuted">
          Cómo funciona
        </ThemedText>

        {STEPS.map((step, index) => (
          <View key={step.title} style={styles.step}>
            <View
              style={[
                styles.stepNumber,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <ThemedText type="smallBold" themeColor="brand">
                {index + 1}
              </ThemedText>
            </View>

            <View style={styles.stepText}>
              <ThemedText type="bodyStrong">{step.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {step.text}
              </ThemedText>
            </View>
          </View>
        ))}
      </Card>

      <Card style={[styles.section, styles.sectionContent]}>
        <ThemedText type="overline" themeColor="textMuted">
          Promociones
        </ThemedText>
        <ThemedText type="subtitle">Muy pronto</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Este espacio está reservado para las promociones y novedades del salón.
        </ThemedText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginTop: Spacing.xxl,
    gap: Spacing.lg,
  },
  cta: {
    marginTop: Spacing.sm,
  },
  section: {
    marginTop: Spacing.xl,
  },
  sectionContent: {
    gap: Spacing.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    flex: 1,
    gap: Spacing.xs / 2,
  },
});
