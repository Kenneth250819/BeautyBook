import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import {
  AppHeader,
  Badge,
  Button,
  Card,
  Notice,
  Screen,
  TextField,
} from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import type { Service } from '@/data/services';
import { useTheme } from '@/hooks/use-theme';
import {
  createBooking,
  fetchAvailability,
  type AvailabilityDay,
  type BookingSlot,
} from '@/lib/bookings';
import { fetchServices } from '@/lib/services';
import { useAuth } from '@/providers/auth-provider';
import {
  formatDayNumber,
  formatDuration,
  formatLongDate,
  formatMonthShort,
  formatPrice,
  formatTime,
  formatWeekdayShort,
} from '@/utils/format';

type Step = 1 | 2 | 3;

const STEP_LABELS = ['Servicio', 'Fecha y hora', 'Confirmar'] as const;

type ConfirmedBooking = {
  service: Service;
  day: string;
  slot: BookingSlot;
  notes: string;
};

/**
 * Asistente de reservas (Etapa 6).
 *
 * Tres pasos:
 *   1. Elegir servicio.
 *   2. Elegir fecha y hora entre los huecos libres que devuelve la base.
 *   3. Revisar los datos, escribir observaciones y confirmar.
 *
 * La disponibilidad no se calcula en el teléfono: la función SQL
 * `get_available_slots` ya conoce horarios, descansos, bloqueos y citas.
 * Al confirmar, `book_appointment` vuelve a validar el hueco antes de guardar.
 */
export default function BookingScreen() {
  const theme = useTheme();
  const { user, profile } = useAuth();
  const params = useLocalSearchParams<{ servicio?: string }>();
  const paramService = Array.isArray(params.servicio) ? params.servicio[0] : params.servicio;

  const [step, setStep] = useState<Step>(1);
  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [serviceError, setServiceError] = useState<string | null>(null);

  const [availability, setAvailability] = useState<AvailabilityDay[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<BookingSlot | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [notes, setNotes] = useState('');
  const [booking, setBooking] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  const selectedService = useMemo(
    () => services.find((service) => service.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  const selectedDayData = useMemo(
    () => availability.find((day) => day.day === selectedDay) ?? null,
    [availability, selectedDay]
  );

  const loadServices = useCallback(async () => {
    setServicesLoading(true);
    setServicesError(null);

    const result = await fetchServices();

    setServicesLoading(false);

    if (result.error) {
      setServicesError(result.error);
      return;
    }

    setServices(result.services);
  }, []);

  useEffect(() => {
    let active = true;

    fetchServices()
      .then((result) => {
        if (!active) return;

        setServicesLoading(false);

        if (result.error) {
          setServicesError(result.error);
          return;
        }

        setServices(result.services);

        // Si se llegó desde el catálogo con `?servicio=...`, lo dejamos elegido.
        if (paramService && result.services.some((service) => service.id === paramService)) {
          setSelectedServiceId(paramService);
        }
      })
      .catch(() => {
        if (!active) return;
        setServicesLoading(false);
        setServicesError('No se pudieron cargar los servicios. Inténtalo de nuevo.');
      });

    return () => {
      active = false;
    };
  }, [paramService]);

  const loadAvailability = useCallback(async (serviceId: string) => {
    setAvailabilityLoading(true);
    setAvailabilityError(null);

    const result = await fetchAvailability(serviceId);

    setAvailabilityLoading(false);

    if (result.error) {
      setAvailability([]);
      setAvailabilityError(result.error);
      return;
    }

    setAvailability(result.days);

    setSelectedDay((current) => {
      const currentDay = result.days.find((day) => day.day === current && day.slots.length > 0);
      if (currentDay) return currentDay.day;

      return result.days.find((day) => day.slots.length > 0)?.day ?? result.days[0]?.day ?? null;
    });
  }, []);

  function handleContinueFromService() {
    if (!selectedService) {
      setServiceError('Elige un servicio para continuar.');
      return;
    }

    setServiceError(null);
    setSelectedSlot(null);
    setScheduleError(null);
    setStep(2);
    loadAvailability(selectedService.id);
  }

  function handleChooseDay(day: string) {
    setSelectedDay(day);
    setSelectedSlot(null);
    setScheduleError(null);
  }

  function handleContinueFromSchedule() {
    if (!selectedSlot) {
      setScheduleError('Elige una hora para continuar.');
      return;
    }

    setScheduleError(null);
    setBookingError(null);
    setStep(3);
  }

  async function handleConfirm() {
    if (!selectedService || !selectedSlot || booking) return;

    setBooking(true);
    setBookingError(null);

    const result = await createBooking({
      serviceId: selectedService.id,
      startsAt: selectedSlot.startsAt,
      notes,
    });

    setBooking(false);

    if (result.error) {
      setBookingError(result.error);
      // El hueco pudo ocuparse mientras el cliente escribía: refrescamos.
      loadAvailability(selectedService.id);
      return;
    }

    setConfirmed({
      service: selectedService,
      day: selectedDay ?? '',
      slot: selectedSlot,
      notes: notes.trim(),
    });
  }

  function handleBookAnother() {
    setConfirmed(null);
    setStep(1);
    setSelectedServiceId(null);
    setSelectedSlot(null);
    setSelectedDay(null);
    setAvailability([]);
    setAvailabilityError(null);
    setScheduleError(null);
    setNotes('');
    setBookingError(null);
    setServiceError(null);
  }

  if (confirmed) {
    return (
      <Screen>
        <AppHeader eyebrow="Reservas" title="Cita reservada" />
        <BookingSuccess booking={confirmed} onBookAnother={handleBookAnother} />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader eyebrow="Reservas" title="Reserva tu cita" />

      <StepIndicator step={step} />

      {step === 1 ? (
        <View style={styles.section}>
          <ThemedText type="subtitle">¿Qué servicio necesitas?</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Los horarios se ajustan a la duración de cada servicio.
          </ThemedText>

          {servicesLoading ? (
            <StatusRow text="Cargando servicios…" />
          ) : null}

          {servicesError ? (
            <View style={styles.stack}>
              <Notice tone="danger">{servicesError}</Notice>
              <Button label="Reintentar" variant="secondary" size="sm" onPress={loadServices} />
            </View>
          ) : null}

          <View style={styles.list}>
            {services.map((service) => {
              const selected = service.id === selectedServiceId;

              return (
                <Pressable
                  key={service.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`${service.name}, ${formatPrice(service.price)}, ${formatDuration(service.durationMinutes)}`}
                  onPress={() => {
                    setSelectedServiceId(service.id);
                    setServiceError(null);
                  }}
                  style={[
                    styles.serviceOption,
                    {
                      backgroundColor: selected ? theme.brandSoft : theme.surface,
                      borderColor: selected ? theme.brand : theme.border,
                    },
                  ]}>
                  <View style={styles.row}>
                    <ThemedText type="bodyStrong" style={styles.grow}>
                      {service.name}
                    </ThemedText>
                    {selected ? (
                      <Badge label="Elegido" />
                    ) : (
                      <Badge label={service.category} tone="neutral" />
                    )}
                  </View>

                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                    {service.description}
                  </ThemedText>

                  <View style={styles.row}>
                    <ThemedText type="smallBold" themeColor="brand">
                      {formatPrice(service.price)}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {formatDuration(service.durationMinutes)}
                    </ThemedText>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {serviceError ? <Notice tone="danger">{serviceError}</Notice> : null}

          <Button
            label="Continuar"
            onPress={handleContinueFromService}
            disabled={servicesLoading || Boolean(servicesError)}
            fullWidth
          />
        </View>
      ) : null}

      {step === 2 && selectedService ? (
        <View style={styles.section}>
          <View style={styles.selectedService}>
            <ThemedText type="subtitle">{selectedService.name}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {formatPrice(selectedService.price)} · {formatDuration(selectedService.durationMinutes)}
            </ThemedText>
          </View>

          <ThemedText type="subtitle">Elige día y hora</ThemedText>

          {availabilityLoading ? <StatusRow text="Consultando horarios…" /> : null}

          {availabilityError ? (
            <View style={styles.stack}>
              <Notice tone="danger">{availabilityError}</Notice>
              <Button
                label="Reintentar"
                variant="secondary"
                size="sm"
                onPress={() => loadAvailability(selectedService.id)}
              />
            </View>
          ) : null}

          {!availabilityLoading && !availabilityError && availability.length === 0 ? (
            <Notice tone="info">No hay horarios publicados para este servicio.</Notice>
          ) : null}

          {!availabilityLoading && !availabilityError && availability.length > 0 ? (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.days}>
                {availability.map((day) => {
                  const hasSlots = day.slots.length > 0;
                  const selected = day.day === selectedDay;

                  return (
                    <Pressable
                      key={day.day}
                      accessibilityRole="button"
                      accessibilityState={{ disabled: !hasSlots, selected }}
                      accessibilityLabel={`${formatLongDate(day.day)}${hasSlots ? '' : ', sin espacio'}`}
                      disabled={!hasSlots}
                      onPress={() => handleChooseDay(day.day)}
                      style={[
                        styles.dayChip,
                        {
                          backgroundColor: selected ? theme.brand : theme.surface,
                          borderColor: selected ? theme.brand : theme.border,
                        },
                        !hasSlots && styles.disabled,
                      ]}>
                      <ThemedText
                        type="caption"
                        themeColor={selected ? 'onBrand' : 'textSecondary'}>
                        {formatWeekdayShort(day.day)}
                      </ThemedText>
                      <ThemedText type="subtitle" themeColor={selected ? 'onBrand' : 'text'}>
                        {formatDayNumber(day.day)}
                      </ThemedText>
                      <ThemedText
                        type="caption"
                        themeColor={selected ? 'onBrand' : 'textSecondary'}>
                        {hasSlots ? formatMonthShort(day.day) : 'sin espacio'}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.stack}>
                <ThemedText type="smallBold">
                  {selectedDay ? formatLongDate(selectedDay) : 'Elige un día'}
                </ThemedText>

                {selectedDayData && selectedDayData.slots.length > 0 ? (
                  <View style={styles.slots}>
                    {selectedDayData.slots.map((slot) => {
                      const selected = selectedSlot?.startsAt === slot.startsAt;

                      return (
                        <Pressable
                          key={slot.startsAt}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={`Reservar a las ${formatTime(slot.time)}`}
                          onPress={() => {
                            setSelectedSlot(slot);
                            setScheduleError(null);
                          }}
                          style={[
                            styles.slotChip,
                            {
                              backgroundColor: selected ? theme.brand : theme.surface,
                              borderColor: selected ? theme.brand : theme.border,
                            },
                          ]}>
                          <ThemedText
                            type="smallBold"
                            themeColor={selected ? 'onBrand' : 'text'}>
                            {formatTime(slot.time)}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Notice tone="info">
                    No quedan horas disponibles este día. Prueba con otra fecha.
                  </Notice>
                )}
              </View>
            </>
          ) : null}

          {scheduleError ? <Notice tone="danger">{scheduleError}</Notice> : null}

          <View style={styles.actions}>
            <Button
              label="Atrás"
              variant="secondary"
              onPress={() => setStep(1)}
              style={styles.actionButton}
            />
            <Button
              label="Continuar"
              onPress={handleContinueFromSchedule}
              disabled={!selectedSlot || availabilityLoading || Boolean(availabilityError)}
              style={styles.actionButton}
            />
          </View>
        </View>
      ) : null}

      {step === 3 && selectedService && selectedSlot ? (
        <View style={styles.section}>
          <ThemedText type="subtitle">Confirma tu cita</ThemedText>

          <Card variant="soft" style={styles.summary}>
            <SummaryRow label="Servicio" value={selectedService.name} />
            <SummaryRow
              label="Duración"
              value={formatDuration(selectedService.durationMinutes)}
            />
            <SummaryRow label="Precio" value={formatPrice(selectedService.price)} />
            <SummaryRow label="Fecha" value={formatLongDate(selectedDay ?? '')} />
            <SummaryRow label="Hora" value={formatTime(selectedSlot.time)} />
          </Card>

          <Card variant="soft" style={styles.summary}>
            <ThemedText type="smallBold">Tus datos</ThemedText>
            <SummaryRow label="Nombre" value={profile?.full_name || 'Sin nombre'} />
            <SummaryRow label="Correo" value={user?.email ?? '—'} />
            <SummaryRow label="Teléfono" value={profile?.phone || 'Sin teléfono'} />
            <ThemedText type="caption" themeColor="textMuted">
              Puedes cambiar tu nombre y teléfono desde la pestaña Cuenta.
            </ThemedText>
          </Card>

          <TextField
            label="Observaciones (opcional)"
            placeholder="Ej.: cabello con decoloración previa, alergias…"
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={4}
            maxLength={500}
            inputStyle={styles.notesInput}
          />

          {bookingError ? <Notice tone="danger">{bookingError}</Notice> : null}

          <View style={styles.actions}>
            <Button
              label="Atrás"
              variant="secondary"
              onPress={() => setStep(2)}
              disabled={booking}
              style={styles.actionButton}
            />
            <Button
              label="Confirmar cita"
              onPress={handleConfirm}
              loading={booking}
              style={styles.actionButton}
            />
          </View>
        </View>
      ) : null}

      <View style={styles.helper}>
        <ThemedText type="caption" themeColor="textMuted">
          La cita queda pendiente hasta que el salón la confirme. La base de datos impide dos
          reservas en el mismo horario.
        </ThemedText>
      </View>
    </Screen>
  );
}

type StepIndicatorProps = { step: Step };

/** Barra de progreso de los tres pasos. */
function StepIndicator({ step }: StepIndicatorProps) {
  const theme = useTheme();

  return (
    <View style={styles.steps} accessibilityLabel={`Paso ${step} de 3`}>
      {STEP_LABELS.map((label, index) => {
        const number = (index + 1) as Step;
        const active = number === step;
        const done = number < step;

        return (
          <View key={label} style={styles.stepItem}>
            <View
              style={[
                styles.stepDot,
                {
                  backgroundColor: active || done ? theme.brand : theme.surfaceMuted,
                  borderColor: active || done ? theme.brand : theme.border,
                },
              ]}>
              <ThemedText
                type="caption"
                themeColor={active || done ? 'onBrand' : 'textMuted'}>
                {done ? '✓' : number}
              </ThemedText>
            </View>
            <ThemedText type="caption" themeColor={active ? 'text' : 'textMuted'}>
              {label}
            </ThemedText>
          </View>
        );
      })}
    </View>
  );
}

type SummaryRowProps = { label: string; value: string };

function SummaryRow({ label, value }: SummaryRowProps) {
  return (
    <View style={styles.summaryRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.summaryValue}>
        {value}
      </ThemedText>
    </View>
  );
}

function StatusRow({ text }: { text: string }) {
  const theme = useTheme();

  return (
    <View style={styles.statusRow}>
      <ActivityIndicator color={theme.brand} />
      <ThemedText type="small" themeColor="textSecondary">
        {text}
      </ThemedText>
    </View>
  );
}

type BookingSuccessProps = {
  booking: ConfirmedBooking;
  onBookAnother: () => void;
};

/** Pantalla final con el resumen de la cita recién creada. */
function BookingSuccess({ booking, onBookAnother }: BookingSuccessProps) {
  const theme = useTheme();

  return (
    <View style={styles.section}>
      <Card variant="soft" style={styles.successCard}>
        <View
          style={[
            styles.successIcon,
            { backgroundColor: theme.brandSoft, borderColor: theme.border },
          ]}>
          <ThemedText type="title" themeColor="brand">
            ✓
          </ThemedText>
        </View>

        <ThemedText type="display">¡Listo!</ThemedText>
        <ThemedText themeColor="textSecondary">
          Tu cita quedó registrada como pendiente. El salón la revisará y te confirmará.
        </ThemedText>
      </Card>

      <Card style={styles.summary}>
        <SummaryRow label="Servicio" value={booking.service.name} />
        <SummaryRow label="Fecha" value={formatLongDate(booking.day)} />
        <SummaryRow label="Hora" value={formatTime(booking.slot.time)} />
        <SummaryRow label="Duración" value={formatDuration(booking.service.durationMinutes)} />
        <SummaryRow label="Precio" value={formatPrice(booking.service.price)} />
        {booking.notes ? <SummaryRow label="Observaciones" value={booking.notes} /> : null}
      </Card>

      <Notice tone="success">
        Guardamos tu reserva. En la siguiente etapa podrás verla y cancelarla desde Mis citas.
      </Notice>

      <View style={styles.actions}>
        <Button
          label="Ir al inicio"
          variant="secondary"
          onPress={() => router.navigate('/')}
          style={styles.actionButton}
        />
        <Button label="Reservar otra" onPress={onBookAnother} style={styles.actionButton} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  steps: {
    marginTop: Spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: Spacing.md,
  },
  serviceOption: {
    borderRadius: Radius.lg,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  grow: {
    flex: 1,
  },
  stack: {
    gap: Spacing.md,
  },
  selectedService: {
    gap: Spacing.xs,
  },
  days: {
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  dayChip: {
    width: 78,
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    gap: 2,
  },
  disabled: {
    opacity: 0.4,
  },
  slots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  slotChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  actionButton: {
    flexGrow: 1,
    flexBasis: 150,
  },
  summary: {
    gap: Spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  summaryValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
  notesInput: {
    minHeight: 110,
    paddingTop: Spacing.md,
    textAlignVertical: 'top',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  helper: {
    marginTop: Spacing.xl,
  },
  successCard: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xxl,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
});
