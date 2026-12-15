import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { StickyReserveCta, STICKY_CTA_SPACE } from '@/components/sticky-reserve-cta';
import { ThemedText } from '@/components/themed-text';
import { AppHeader, Badge, Button, Card, Screen } from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { SERVICES } from '@/data/services';
import { useTheme } from '@/hooks/use-theme';
import { fetchPublishedReviews, type Review } from '@/lib/reviews';
import {
  fetchPublishedFaqs,
  fetchPublicBusinessHours,
  fetchSalonInfo,
  openExternalUrl,
  whatsappUrl,
  type BusinessHourPublic,
  type SalonFaq,
  type SalonInfo,
} from '@/lib/salon';
import { useEffect, useState } from 'react';

const FEATURED_SERVICE_IDS = new Set(['balayage', 'tintes', 'tratamiento-capilar']);
const FEATURED_SERVICES = SERVICES.filter((service) => FEATURED_SERVICE_IDS.has(service.id));

type Promotion = { id: string; title: string; description: string; badge?: string };
const PROMOTIONS: Promotion[] = [];

const STEPS = [
  { title: 'Elige tu servicio', text: 'Explora el catálogo y encuentra el tratamiento ideal para ti.' },
  { title: 'Escoge día y hora', text: 'Te mostramos solo los horarios realmente disponibles.' },
  { title: 'Confirma tu cita', text: 'Reserva en segundos y consúltala cuando quieras.' },
] as const;

const DAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function formatHour(value: string) {
  const [h, m] = value.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return new Intl.DateTimeFormat('es-CR', { hour: 'numeric', minute: '2-digit' }).format(date);
}

function hoursSummary(hours: BusinessHourPublic[]) {
  const open = hours.filter((h) => !h.isClosed);
  if (open.length === 0) return ['Horario no disponible por el momento.'];
  return open.map((h) => {
    const base = `${DAY_NAMES[h.weekday]}: ${formatHour(h.opensAt)} – ${formatHour(h.closesAt)}`;
    return h.breakStart && h.breakEnd ? `${base} (descanso ${formatHour(h.breakStart)}–${formatHour(h.breakEnd)})` : base;
  });
}

export default function HomeScreen() {
  const theme = useTheme();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [salon, setSalon] = useState<SalonInfo | null>(null);
  const [hours, setHours] = useState<BusinessHourPublic[]>([]);
  const [faqs, setFaqs] = useState<SalonFaq[]>([]);

  useEffect(() => {
    let active = true;
    fetchPublishedReviews().then((r) => { if (active) setReviews(r.reviews); });
    fetchSalonInfo().then((r) => { if (active) setSalon(r.salon); });
    fetchPublicBusinessHours().then((r) => { if (active) setHours(r.hours); });
    fetchPublishedFaqs().then((r) => { if (active) setFaqs(r.faqs); });
    return () => { active = false; };
  }, []);

  const wa = salon?.whatsapp ? whatsappUrl(salon.whatsapp) : null;

  return (
    <View style={styles.root}>
      <Screen contentContainerStyle={styles.content}>
        <AppHeader eyebrow="Salón de belleza" title="BeautyBook" />

        <View style={styles.hero}>
          <Badge label="Belleza con calma" tone="neutral" />
          <ThemedText type="display" style={styles.heroTitle}>
            Tu belleza,{
}a tu tiempo.
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary" style={styles.heroLead}>
            Un espacio cálido para cuidar de ti. Consulta nuestros servicios y reserva tu cita en
            pocos pasos, sin llamadas ni esperas.
          </ThemedText>

          <View style={[styles.heroVisual, { backgroundColor: theme.brandSoft, borderColor: theme.border }]}>
            <View style={styles.heroVisualInner}>
              <ThemedText type="overline" themeColor="brand">BeautyBook</ThemedText>
              <ThemedText type="subtitle" style={styles.heroVisualTitle}>Color, corte y cuidado capilar</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Un momento para ti, con atención personalizada.
              </ThemedText>
            </View>
            <View style={[styles.heroAccent, { backgroundColor: theme.backgroundElement }]} />
            <View style={[styles.heroAccentSmall, { backgroundColor: theme.brandSoft }]} />
          </View>

          <View style={styles.heroActions}>
            <Button label="Reservar cita" onPress={() => router.push('/reservar')} style={styles.heroButton} />
            <Button label="Consultar servicios" variant="secondary" onPress={() => router.push('/servicios')} style={styles.heroButton} />
          </View>
        </View>

        <Section title="Servicios destacados" subtitle="Lo más querido por nuestras clientas.">
          <View style={styles.grid}>
            {FEATURED_SERVICES.map((service) => (
              <Card key={service.id} padded={false} style={styles.serviceCard}>
                <View style={[styles.serviceImage, { backgroundColor: theme.surfaceMuted }]}>
                  <ThemedText style={[styles.serviceInitial, { color: theme.brand }]}>{service.name.charAt(0)}</ThemedText>
                </View>
                <View style={styles.serviceCardBody}>
                  <ThemedText type="bodyStrong">{service.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">{service.description}</ThemedText>
                </View>
              </Card>
            ))}
          </View>
          <Button label="Ver todos los servicios" variant="ghost" size="sm" onPress={() => router.push('/servicios')} style={styles.linkButton} />
        </Section>

        <Section title="Cómo funciona" subtitle="Reservar es fácil y rápido.">
          <Card variant="soft" style={styles.steps}>
            {STEPS.map((step, index) => (
              <View key={step.title} style={styles.step}>
                <View style={[styles.stepNumber, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <ThemedText type="smallBold" themeColor="brand">{index + 1}</ThemedText>
                </View>
                <View style={styles.stepText}>
                  <ThemedText type="bodyStrong">{step.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">{step.text}</ThemedText>
                </View>
              </View>
            ))}
          </Card>
        </Section>

        <Section title="Tus reservas" subtitle="Tu espacio personal.">
          <Card variant="soft" style={styles.reservations}>
            <View style={styles.reservationsHeader}>
              <ThemedText type="bodyStrong">Mis reservas</ThemedText>
              <Badge label="Disponible" />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Consulta tus próximas citas, tu historial y solicita cambios o cancelaciones cuando lo necesites.
            </ThemedText>
            <View style={styles.heroActions}>
              <Button label="Ver mis citas" size="sm" onPress={() => router.push('/mis-citas')} style={styles.reservationsButton} />
            </View>
          </Card>
        </Section>

        <Section title="Promociones" subtitle="Novedades del salón.">
          {PROMOTIONS.length === 0 ? (
            <Card variant="soft" style={styles.promotionsEmpty}>
              <View style={styles.promotionsHeader}>
                <ThemedText type="bodyStrong">Muy pronto</ThemedText>
                <Badge label="Sin promociones" tone="neutral" />
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                Este espacio está reservado para promociones y novedades del salón.
              </ThemedText>
            </Card>
          ) : (
            <View style={styles.promotionList}>
              {PROMOTIONS.map((promotion) => (
                <Card key={promotion.id} style={styles.promotionCard}>
                  {promotion.badge ? <Badge label={promotion.badge} /> : null}
                  <ThemedText type="bodyStrong">{promotion.title}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">{promotion.description}</ThemedText>
                </Card>
              ))}
            </View>
          )}
        </Section>

        <Section title="Visítanos" subtitle="Estamos aquí para atenderte.">
          <Card style={styles.infoCard}>
            {salon?.address ? <InfoLine label="Dirección" value={salon.address} /> : null}
            {salon?.phone ? <InfoLine label="Teléfono" value={salon.phone} /> : null}
            {salon?.email ? <InfoLine label="Correo" value={salon.email} /> : null}

            <View style={styles.infoBlock}>
              <ThemedText type="smallBold">Horario</ThemedText>
              {hoursSummary(hours).map((line) => (
                <ThemedText key={line} type="small" themeColor="textSecondary">{line}</ThemedText>
              ))}
            </View>

            <View style={styles.heroActions}>
              {wa ? <Button label="WhatsApp" size="sm" onPress={() => void openExternalUrl(wa)} style={styles.infoButton} /> : null}
              {salon?.mapUrl ? <Button label="Ver en mapa" variant="secondary" size="sm" onPress={() => void openExternalUrl(salon.mapUrl!)} style={styles.infoButton} /> : null}
              {salon?.instagramUrl ? <Button label="Instagram" variant="secondary" size="sm" onPress={() => void openExternalUrl(salon.instagramUrl!)} style={styles.infoButton} /> : null}
              {salon?.facebookUrl ? <Button label="Facebook" variant="secondary" size="sm" onPress={() => void openExternalUrl(salon.facebookUrl!)} style={styles.infoButton} /> : null}
            </View>

            {!salon?.address && !salon?.phone && !wa && !salon?.mapUrl ? (
              <ThemedText type="small" themeColor="textSecondary">
                Pronto encontrarás aquí la dirección, horario y contacto del salón.
              </ThemedText>
            ) : null}
          </Card>

          {salon?.cancellationPolicy ? (
            <Card variant="soft" style={styles.infoCard}>
              <ThemedText type="bodyStrong">Política de cancelación</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">{salon.cancellationPolicy}</ThemedText>
            </Card>
          ) : null}

          {faqs.length > 0 ? (
            <View style={styles.faqList}>
              <ThemedText type="bodyStrong">Preguntas frecuentes</ThemedText>
              {faqs.map((faq) => (
                <Card key={faq.id} variant="soft" style={styles.faqCard}>
                  <ThemedText type="smallBold">{faq.question}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">{faq.answer}</ThemedText>
                </Card>
              ))}
            </View>
          ) : null}
        </Section>

        <Section title="Reseñas" subtitle="Lo que dicen nuestras clientas.">
          {reviews.length === 0 ? (
            <Card variant="soft" style={styles.promotionsEmpty}>
              <ThemedText type="bodyStrong">Aún no hay reseñas publicadas</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Cuando una clienta complete su cita, podrá dejar su reseña y la mostraremos aquí.
              </ThemedText>
            </Card>
          ) : (
            <View style={styles.promotionList}>
              {reviews.map((r) => (
                <Card key={r.id} style={styles.promotionCard}>
                  <ThemedText type="smallBold" themeColor="brand">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</ThemedText>
                  <ThemedText type="bodyStrong">{r.clientName}</ThemedText>
                  <ThemedText type="caption" themeColor="textMuted">{r.serviceName}</ThemedText>
                  {r.comment ? <ThemedText type="small" themeColor="textSecondary">{r.comment}</ThemedText> : null}
                </Card>
              ))}
            </View>
          )}
        </Section>
      </Screen>
      <StickyReserveCta />
    </View>
  );
}

type SectionProps = { title: string; subtitle?: string; children: ReactNode };

function Section({ title, subtitle, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">{title}</ThemedText>
      {subtitle ? <ThemedText type="small" themeColor="textSecondary" style={styles.sectionSubtitle}>{subtitle}</ThemedText> : null}
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoLine}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: STICKY_CTA_SPACE },
  hero: { marginTop: Spacing.xxl, gap: Spacing.lg },
  heroTitle: { marginTop: Spacing.xs },
  heroLead: { maxWidth: 560, lineHeight: 26 },
  heroVisual: {
    marginTop: Spacing.sm,
    borderRadius: Radius.xl,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.xl,
    minHeight: 240,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  heroVisualInner: { gap: Spacing.sm, maxWidth: 320 },
  heroVisualTitle: { fontSize: 24, lineHeight: 30 },
  heroAccent: {
    position: 'absolute',
    right: -10,
    top: -10,
    width: 190,
    height: 190,
    borderRadius: 999,
    opacity: 0.75,
  },
  heroAccentSmall: {
    position: 'absolute',
    right: 90,
    top: 40,
    width: 90,
    height: 90,
    borderRadius: 999,
    opacity: 0.9,
  },
  heroActions: { marginTop: Spacing.xs, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  heroButton: { flexBasis: 200, flexGrow: 1, maxWidth: 320 },
  section: { marginTop: Spacing.xxxl },
  sectionSubtitle: { marginTop: Spacing.xs },
  sectionBody: { marginTop: Spacing.lg, gap: Spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  serviceCard: { flexBasis: 220, flexGrow: 1, overflow: 'hidden' },
  serviceImage: { height: 150, alignItems: 'center', justifyContent: 'center' },
  serviceInitial: { fontSize: 44, lineHeight: 52, fontWeight: '700' },
  serviceCardBody: { padding: Spacing.lg, gap: Spacing.xs },
  linkButton: { alignSelf: 'flex-start' },
  steps: { gap: Spacing.lg },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  stepNumber: { width: 34, height: 34, borderRadius: Radius.pill, borderWidth: BorderWidth.hairline, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1, gap: Spacing.xs / 2 },
  reservations: { gap: Spacing.sm },
  reservationsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  reservationsButton: { alignSelf: 'flex-start', marginTop: Spacing.xs },
  promotionsEmpty: { gap: Spacing.sm },
  promotionsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  promotionList: { gap: Spacing.md },
  promotionCard: { gap: Spacing.sm },
  infoCard: { gap: Spacing.md },
  infoLine: { gap: 2 },
  infoBlock: { gap: Spacing.xs },
  infoButton: { flexGrow: 1, flexBasis: 140 },
  faqList: { gap: Spacing.sm },
  faqCard: { gap: Spacing.xs },
});
