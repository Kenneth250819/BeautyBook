import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { StickyReserveCta, STICKY_CTA_SPACE } from '@/components/sticky-reserve-cta';
import { ThemedText } from '@/components/themed-text';
import { Button, Card, Screen } from '@/components/ui';
import { BorderWidth, FontFamilies, MaxContentWidth, Spacing } from '@/constants/theme';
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

const INK = '#141414';
const CREAM = '#F3E3D3';
const ROSE = '#B76E79';
const LINE_DARK = 'rgba(243, 227, 211, 0.2)';
const LINE_LIGHT = 'rgba(20, 20, 20, 0.2)';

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
    return h.breakStart && h.breakEnd
      ? `${base} (descanso ${formatHour(h.breakStart)}–${formatHour(h.breakEnd)})`
      : base;
  });
}

export default function HomeScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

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
      <Screen contentContainerStyle={styles.content} padded={false} style={{ backgroundColor: CREAM }}>
        {/* HERO */}
        <View style={[styles.hero, { minHeight: isWide ? 680 : undefined }]}>
          <View style={[styles.heroInner, { flexDirection: isWide ? 'row' : 'column' }]}>
            <View style={[styles.heroCopy, { paddingVertical: isWide ? 96 : 56, paddingHorizontal: isWide ? 56 : 24 }]}>
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowLine} />
                <ThemedText style={styles.eyebrow}>SALÓN DE BELLEZA</ThemedText>
              </View>

              <ThemedText style={[styles.heroTitle, { fontSize: isWide ? 92 : 58, lineHeight: isWide ? 90 : 60 }]}>
                Tu belleza,{'\n'}
                <ThemedText style={[styles.heroTitleItalic, { fontSize: isWide ? 92 : 58, lineHeight: isWide ? 90 : 60 }]}>
                  a tu tiempo.
                </ThemedText>
              </ThemedText>

              <ThemedText style={styles.heroLead}>
                Un espacio cálido para cuidar de ti. Consulta nuestros servicios y reserva tu cita en
                pocos pasos, sin llamadas ni esperas.
              </ThemedText>

              <View style={styles.heroActions}>
                <HeroPrimaryButton label="RESERVAR CITA" onPress={() => router.push('/reservar')} />
                <HeroSecondaryButton label="CONSULTAR SERVICIOS" onPress={() => router.push('/servicios')} />
              </View>
            </View>

            <View style={[styles.heroVisual, { minHeight: isWide ? 680 : 360 }]}>
              <View style={styles.heroVisualTone} />
              <View style={[styles.heroVisualFade, isWide ? styles.heroVisualFadeHorizontal : styles.heroVisualFadeVertical]} />
              <View style={styles.heroVisualContent}>
                <ThemedText style={styles.heroVisualMark}>B</ThemedText>
                <ThemedText style={styles.heroVisualCaption}>COLOR · CORTE · CUIDADO</ThemedText>
              </View>

              <View style={styles.seal}>
                <View style={styles.sealInner}>
                  <ThemedText style={styles.sealText}>BEAUTY{'\\n'}BOOK{'\\n'}· EST. 2026 ·</ThemedText>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.pageBody}>
          <Section title="Servicios destacados" subtitle="Lo más querido por nuestras clientas." light>
            <View style={styles.grid}>
              {FEATURED_SERVICES.map((service) => (
                <View key={service.id} style={[styles.serviceCard, { borderColor: LINE_LIGHT }]}>
                  <View style={[styles.serviceImage, { backgroundColor: '#EBD8C6' }]}>
                    <ThemedText style={styles.serviceInitial}>{service.name.charAt(0)}</ThemedText>
                  </View>
                  <View style={styles.serviceCardBody}>
                    <ThemedText style={styles.serviceName}>{service.name}</ThemedText>
                    <ThemedText style={styles.serviceDesc}>{service.description}</ThemedText>
                  </View>
                </View>
              ))}
            </View>
            <Pressable onPress={() => router.push('/servicios')} style={styles.linkLine} accessibilityRole="link">
              <ThemedText style={styles.linkLineText}>Ver todos los servicios ↗</ThemedText>
            </Pressable>
          </Section>

          <Section title="Cómo funciona" subtitle="Reservar es fácil y rápido." light>
            <View style={[styles.steps, { borderColor: LINE_LIGHT }]}>
              {STEPS.map((step, index) => (
                <View key={step.title} style={[styles.step, { borderBottomColor: LINE_LIGHT }]}>
                  <ThemedText style={styles.stepNumber}>0{index + 1}</ThemedText>
                  <View style={styles.stepText}>
                    <ThemedText style={styles.stepTitle}>{step.title}</ThemedText>
                    <ThemedText style={styles.stepDesc}>{step.text}</ThemedText>
                  </View>
                </View>
              ))}
            </View>
          </Section>

          <Section title="Tus reservas" subtitle="Tu espacio personal." light>
            <View style={[styles.infoCard, { borderColor: LINE_LIGHT }]}>
              <ThemedText style={styles.serviceName}>Mis reservas</ThemedText>
              <ThemedText style={styles.serviceDesc}>
                Consulta tus próximas citas, tu historial y solicita cambios o cancelaciones cuando lo necesites.
              </ThemedText>
              <Pressable onPress={() => router.push('/mis-citas')} style={styles.linkLine} accessibilityRole="link">
                <ThemedText style={styles.linkLineText}>Ver mis citas ↗</ThemedText>
              </Pressable>
            </View>
          </Section>

          <Section title="Promociones" subtitle="Novedades del salón." light>
            {PROMOTIONS.length === 0 ? (
              <View style={[styles.infoCard, { borderColor: LINE_LIGHT }]}>
                <ThemedText style={styles.serviceName}>Muy pronto</ThemedText>
                <ThemedText style={styles.serviceDesc}>
                  Este espacio está reservado para promociones y novedades del salón.
                </ThemedText>
              </View>
            ) : (
              <View style={styles.promotionList}>
                {PROMOTIONS.map((promotion) => (
                  <View key={promotion.id} style={[styles.infoCard, { borderColor: LINE_LIGHT }]}>
                    <ThemedText style={styles.serviceName}>{promotion.title}</ThemedText>
                    <ThemedText style={styles.serviceDesc}>{promotion.description}</ThemedText>
                  </View>
                ))}
              </View>
            )}
          </Section>

          <Section title="Visítanos" subtitle="Estamos aquí para atenderte." light>
            <View style={[styles.infoCard, { borderColor: LINE_LIGHT }]}>
              {salon?.address ? <InfoLine label="Dirección" value={salon.address} /> : null}
              {salon?.phone ? <InfoLine label="Teléfono" value={salon.phone} /> : null}
              {salon?.email ? <InfoLine label="Correo" value={salon.email} /> : null}

              <View style={styles.infoBlock}>
                <ThemedText style={styles.infoLabel}>Horario</ThemedText>
                {hoursSummary(hours).map((line) => (
                  <ThemedText key={line} style={styles.infoValue}>{line}</ThemedText>
                ))}
              </View>

              <View style={styles.heroActions}>
                {wa ? <Button label="WhatsApp" size="sm" onPress={() => void openExternalUrl(wa)} style={styles.infoButton} /> : null}
                {salon?.mapUrl ? <Button label="Ver en mapa" variant="secondary" size="sm" onPress={() => void openExternalUrl(salon.mapUrl!)} style={styles.infoButton} /> : null}
                {salon?.instagramUrl ? <Button label="Instagram" variant="secondary" size="sm" onPress={() => void openExternalUrl(salon.instagramUrl!)} style={styles.infoButton} /> : null}
                {salon?.facebookUrl ? <Button label="Facebook" variant="secondary" size="sm" onPress={() => void openExternalUrl(salon.facebookUrl!)} style={styles.infoButton} /> : null}
              </View>

              {!salon?.address && !salon?.phone && !wa && !salon?.mapUrl ? (
                <ThemedText style={styles.infoValue}>
                  Pronto encontrarás aquí la dirección, horario y contacto del salón.
                </ThemedText>
              ) : null}
            </View>

            {salon?.cancellationPolicy ? (
              <View style={[styles.infoCard, { borderColor: LINE_LIGHT }]}>
                <ThemedText style={styles.serviceName}>Política de cancelación</ThemedText>
                <ThemedText style={styles.serviceDesc}>{salon.cancellationPolicy}</ThemedText>
              </View>
            ) : null}

            {faqs.length > 0 ? (
              <View style={styles.faqList}>
                <ThemedText style={styles.serviceName}>Preguntas frecuentes</ThemedText>
                {faqs.map((faq) => (
                  <View key={faq.id} style={[styles.faqCard, { borderColor: LINE_LIGHT }]}>
                    <ThemedText style={styles.infoLabel}>{faq.question}</ThemedText>
                    <ThemedText style={styles.infoValue}>{faq.answer}</ThemedText>
                  </View>
                ))}
              </View>
            ) : null}
          </Section>

          <Section title="Reseñas" subtitle="Lo que dicen nuestras clientas." light>
            {reviews.length === 0 ? (
              <View style={[styles.infoCard, { borderColor: LINE_LIGHT }]}>
                <ThemedText style={styles.serviceName}>Aún no hay reseñas publicadas</ThemedText>
                <ThemedText style={styles.serviceDesc}>
                  Cuando una clienta complete su cita, podrá dejar su reseña y la mostraremos aquí.
                </ThemedText>
              </View>
            ) : (
              <View style={styles.promotionList}>
                {reviews.map((r) => (
                  <View key={r.id} style={[styles.infoCard, { borderColor: LINE_LIGHT }]}>
                    <ThemedText style={styles.reviewStars}>{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</ThemedText>
                    <ThemedText style={styles.serviceName}>{r.clientName}</ThemedText>
                    <ThemedText style={styles.reviewMeta}>{r.serviceName}</ThemedText>
                    {r.comment ? <ThemedText style={styles.serviceDesc}>{r.comment}</ThemedText> : null}
                  </View>
                ))}
              </View>
            )}
          </Section>
        </View>
      </Screen>
      <StickyReserveCta />
    </View>
  );
}

function HeroPrimaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ hovered, pressed }) => [
        styles.heroPrimaryBtn,
        (hovered || pressed) && styles.heroPrimaryBtnHover,
      ]}>
      <ThemedText style={styles.heroPrimaryBtnText}>{label} ↗</ThemedText>
    </Pressable>
  );
}

function HeroSecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ hovered, pressed }) => [styles.heroSecondaryBtn, (hovered || pressed) && { opacity: 0.75 }]}>
      <ThemedText style={styles.heroSecondaryBtnText}>{label} ↗</ThemedText>
    </Pressable>
  );
}

type SectionProps = { title: string; subtitle?: string; children: ReactNode; light?: boolean };

function Section({ title, subtitle, children }: SectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ThemedText style={styles.sectionTitle}>{title}</ThemedText>
        {subtitle ? <ThemedText style={styles.sectionSubtitle}>{subtitle}</ThemedText> : null}
      </View>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoLine}>
      <ThemedText style={styles.infoLabel}>{label}</ThemedText>
      <ThemedText style={styles.infoValue}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: CREAM },
  content: { paddingBottom: STICKY_CTA_SPACE },

  hero: {
    backgroundColor: INK,
    width: '100%',
    overflow: 'hidden',
  },
  heroInner: {
    maxWidth: 1440,
    width: '100%',
    alignSelf: 'center',
    flex: 1,
  },
  heroCopy: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.xl,
    maxWidth: 760,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  eyebrowLine: {
    width: 28,
    height: 1,
    backgroundColor: ROSE,
  },
  eyebrow: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 2.8,
    textTransform: 'uppercase',
    color: 'rgba(243, 227, 211, 0.78)',
  },
  heroTitle: {
    fontFamily: FontFamilies.heading,
    color: CREAM,
    fontWeight: '300',
    letterSpacing: -2,
  },
  heroTitleItalic: {
    fontFamily: FontFamilies.headingItalic,
    color: ROSE,
    fontWeight: '400',
    fontStyle: 'italic',
  },
  heroLead: {
    fontFamily: FontFamilies.body,
    fontSize: 16,
    lineHeight: 28,
    color: 'rgba(243, 227, 211, 0.74)',
    maxWidth: 460,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.lg,
    marginTop: Spacing.sm,
    alignItems: 'center',
  },
  heroPrimaryBtn: {
    backgroundColor: ROSE,
    paddingHorizontal: 28,
    paddingVertical: 16,
    minHeight: 52,
    justifyContent: 'center',
  },
  heroPrimaryBtnHover: {
    backgroundColor: '#A8626D',
  },
  heroPrimaryBtnText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 1.8,
    color: INK,
    textTransform: 'uppercase',
  },
  heroSecondaryBtn: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(243, 227, 211, 0.5)',
  },
  heroSecondaryBtnText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.5,
    color: CREAM,
  },

  heroVisual: {
    flex: 1,
    backgroundColor: '#2A2321',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  heroVisualTone: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#3A2E2B',
  },
  heroVisualFade: {
    position: 'absolute',
    backgroundColor: INK,
  },
  heroVisualFadeHorizontal: {
    left: 0,
    top: 0,
    bottom: 0,
    width: '45%',
    opacity: 0.92,
  },
  heroVisualFadeVertical: {
    left: 0,
    right: 0,
    top: 0,
    height: '35%',
    opacity: 0.85,
  },
  heroVisualContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.lg,
  },
  heroVisualMark: {
    fontFamily: FontFamilies.heading,
    fontSize: 180,
    lineHeight: 180,
    color: 'rgba(243, 227, 211, 0.12)',
    fontWeight: '300',
  },
  heroVisualCaption: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 4,
    color: 'rgba(243, 227, 211, 0.55)',
    textTransform: 'uppercase',
  },
  seal: {
    position: 'absolute',
    right: 28,
    bottom: 28,
    width: 110,
    height: 110,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(243, 227, 211, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealInner: {
    width: 94,
    height: 94,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(243, 227, 211, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 9,
    lineHeight: 14,
    letterSpacing: 1.8,
    color: 'rgba(243, 227, 211, 0.72)',
    textAlign: 'center',
    textTransform: 'uppercase',
  },

  pageBody: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.huge,
    backgroundColor: CREAM,
  },
  section: { marginTop: 0, marginBottom: 72 },
  sectionHeader: { gap: Spacing.sm, marginBottom: Spacing.xl },
  sectionTitle: {
    fontFamily: FontFamilies.heading,
    fontSize: 52,
    lineHeight: 56,
    color: INK,
    fontWeight: '300',
    letterSpacing: -1,
  },
  sectionSubtitle: {
    fontFamily: FontFamilies.body,
    fontSize: 16,
    lineHeight: 26,
    color: 'rgba(20, 20, 20, 0.68)',
  },
  sectionBody: { gap: Spacing.lg },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xl },
  serviceCard: { flexBasis: 280, flexGrow: 1, borderWidth: 1, backgroundColor: 'transparent' },
  serviceImage: { height: 180, alignItems: 'center', justifyContent: 'center' },
  serviceInitial: {
    fontFamily: FontFamilies.heading,
    fontSize: 64,
    lineHeight: 72,
    color: ROSE,
    fontWeight: '300',
  },
  serviceCardBody: { padding: Spacing.xl, gap: Spacing.sm },
  serviceName: {
    fontFamily: FontFamilies.headingRegular,
    fontSize: 30,
    lineHeight: 36,
    color: INK,
    fontWeight: '400',
  },
  serviceDesc: {
    fontFamily: FontFamilies.body,
    fontSize: 15,
    lineHeight: 25,
    color: 'rgba(20, 20, 20, 0.7)',
  },
  linkLine: {
    alignSelf: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: INK,
    paddingVertical: 6,
    marginTop: Spacing.sm,
  },
  linkLineText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    color: INK,
    letterSpacing: 0.3,
  },

  steps: { borderTopWidth: 1 },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.xl,
    paddingVertical: Spacing.xl,
    borderBottomWidth: 1,
  },
  stepNumber: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13,
    lineHeight: 20,
    color: ROSE,
    letterSpacing: 1.5,
    minWidth: 32,
    paddingTop: 6,
  },
  stepText: { flex: 1, gap: Spacing.xs },
  stepTitle: {
    fontFamily: FontFamilies.headingRegular,
    fontSize: 30,
    lineHeight: 36,
    color: INK,
  },
  stepDesc: {
    fontFamily: FontFamilies.body,
    fontSize: 15,
    lineHeight: 25,
    color: 'rgba(20, 20, 20, 0.68)',
  },

  infoCard: { gap: Spacing.md, paddingVertical: Spacing.xl, borderTopWidth: 1 },
  infoLine: { gap: 4 },
  infoLabel: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: INK,
  },
  infoValue: {
    fontFamily: FontFamilies.body,
    fontSize: 15,
    lineHeight: 25,
    color: 'rgba(20, 20, 20, 0.72)',
  },
  infoBlock: { gap: Spacing.xs },
  infoButton: { flexGrow: 0 },

  faqList: { gap: Spacing.md, marginTop: Spacing.lg },
  faqCard: { gap: Spacing.xs, paddingVertical: Spacing.lg, borderTopWidth: 1 },

  promotionsEmpty: { gap: Spacing.sm },
  promotionList: { gap: Spacing.md },
  promotionCard: { gap: Spacing.sm },
  reviewStars: { color: ROSE, fontSize: 16, letterSpacing: 2 },
  reviewMeta: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
    lineHeight: 18,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: 'rgba(20, 20, 20, 0.55)',
  },
});
