import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppHeader, Badge, Button, Card, Screen } from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { SERVICES } from '@/data/services';
import { useTheme } from '@/hooks/use-theme';

/**
 * Servicios destacados de la portada.
 *
 * Lista editorial fija. El catálogo y el asistente de reservas leen los
 * servicios reales de Supabase; aquí solo mostramos tres nombres para
 * presentar el salón sin hacer esperar a la portada.
 */
const FEATURED_SERVICE_IDS = new Set(['balayage', 'tintes', 'tratamiento-capilar']);

const FEATURED_SERVICES = SERVICES.filter((service) => FEATURED_SERVICE_IDS.has(service.id));

/**
 * Promociones del salón.
 *
 * La lista está vacía a propósito: la portada ya sabe dibujar promociones,
 * pero todavía no hay datos reales. En una etapa posterior bastará con rellenar
 * este arreglo (o pedir los datos a Supabase) sin tocar el diseño.
 */
type Promotion = {
  id: string;
  title: string;
  description: string;
  badge?: string;
};

const PROMOTIONS: Promotion[] = [];

const STEPS = [
  {
    title: 'Elige tu servicio',
    text: 'Consulta el catálogo y encuentra el tratamiento que buscas.',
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
          BeautyBook es el espacio de tu salón para consultar servicios y reservar cita sin llamadas
          ni esperas. Elige lo que necesitas, mira la disponibilidad y confirma en pocos pasos.
        </ThemedText>

        <View style={styles.heroActions}>
          <Button
            label="Reservar cita"
            onPress={() => router.push('/reservar')}
            style={styles.heroButton}
          />

          <Button
            label="Consultar servicios"
            variant="secondary"
            onPress={() => router.push('/servicios')}
            style={styles.heroButton}
          />
        </View>
      </View>

      <Section title="Servicios destacados">
        <View style={styles.grid}>
          {FEATURED_SERVICES.map((service) => (
            <Card key={service.id} padded={false} style={styles.serviceCard}>
              <View
                style={[
                  styles.serviceDot,
                  { backgroundColor: theme.brandSoft, borderColor: theme.border },
                ]}>
                <ThemedText type="smallBold" themeColor="brand">
                  {service.name.charAt(0)}
                </ThemedText>
              </View>

              <ThemedText type="bodyStrong">{service.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {service.description}
              </ThemedText>
            </Card>
          ))}
        </View>

        <Button
          label="Ver todos los servicios"
          variant="ghost"
          size="sm"
          onPress={() => router.push('/servicios')}
          style={styles.linkButton}
        />
      </Section>

      <Section title="Cómo funciona">
        <Card variant="soft" style={styles.steps}>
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
      </Section>

      <Section title="Tus reservas">
        <Card variant="soft" style={styles.reservations}>
          <View style={styles.reservationsHeader}>
            <ThemedText type="bodyStrong">Mis reservas</ThemedText>
            <Badge label="Disponible" />
          </View>

          <ThemedText type="small" themeColor="textSecondary">
            Ya puedes reservar tu cita y consultar aquí tus próximas citas, tu historial y pedir
            cambios o cancelaciones.
          </ThemedText>

          <View style={styles.heroActions}>
            <Button
              label="Ver mis citas"
              size="sm"
              onPress={() => router.push('/mis-citas')}
              style={styles.reservationsButton}
            />
            <Button
              label="Reservar una cita"
              size="sm"
              variant="secondary"
              onPress={() => router.push('/reservar')}
              style={styles.reservationsButton}
            />
          </View>
        </Card>
      </Section>

      <Section title="Promociones">
        {PROMOTIONS.length === 0 ? (
          <Card variant="soft" style={styles.promotionsEmpty}>
            <View style={styles.promotionsHeader}>
              <ThemedText type="bodyStrong">Muy pronto</ThemedText>
              <Badge label="Sin promociones" tone="neutral" />
            </View>

            <ThemedText type="small" themeColor="textSecondary">
              Este espacio está reservado para las promociones y novedades del salón.
            </ThemedText>
          </Card>
        ) : (
          <View style={styles.promotionList}>
            {PROMOTIONS.map((promotion) => (
              <Card key={promotion.id} style={styles.promotionCard}>
                {promotion.badge ? <Badge label={promotion.badge} /> : null}
                <ThemedText type="bodyStrong">{promotion.title}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {promotion.description}
                </ThemedText>
              </Card>
            ))}
          </View>
        )}
      </Section>
    </Screen>
  );
}

type SectionProps = {
  title: string;
  children: ReactNode;
};

/** Agrupa contenido con el mismo título y separación en todas las secciones. */
function Section({ title, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">{title}</ThemedText>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginTop: Spacing.xxl,
    gap: Spacing.lg,
  },
  heroActions: {
    marginTop: Spacing.xs,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  heroButton: {
    flexBasis: 200,
    flexGrow: 1,
    maxWidth: 320,
  },
  section: {
    marginTop: Spacing.xxxl,
  },
  sectionBody: {
    marginTop: Spacing.md,
    gap: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  serviceCard: {
    flexBasis: 200,
    flexGrow: 1,
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  serviceDot: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkButton: {
    alignSelf: 'flex-start',
  },
  steps: {
    gap: Spacing.lg,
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
  reservations: {
    gap: Spacing.xs,
  },
  reservationsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  reservationsButton: {
    alignSelf: 'flex-start',
    marginTop: Spacing.xs,
  },
  promotionsEmpty: {
    gap: Spacing.xs,
  },
  promotionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  promotionList: {
    gap: Spacing.md,
  },
  promotionCard: {
    gap: Spacing.sm,
  },
});
