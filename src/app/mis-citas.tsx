import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { AppHeader, Badge, Button, Card, Notice, Screen, TextField } from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  cancelAppointment,
  fetchMyAppointments,
  requestAppointmentChange,
  type Appointment,
  type AppointmentStatus,
} from '@/lib/appointments';
import { createReview, fetchMyReviews } from '@/lib/reviews';
import {
  formatAppointmentDate,
  formatAppointmentTime,
  formatDateTime,
  formatDuration,
  formatPrice,
} from '@/utils/format';

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
  completed: 'Completada',
  no_show: 'No asistió',
};

function statusTone(status: AppointmentStatus): 'brand' | 'neutral' {
  return status === 'pending' || status === 'confirmed' ? 'brand' : 'neutral';
}

function isUpcoming(appointment: Appointment) {
  return (
    (appointment.status === 'pending' || appointment.status === 'confirmed') &&
    new Date(appointment.startsAt).getTime() >= Date.now()
  );
}

function isChangeRequested(notes: string | null) {
  return (notes ?? '').startsWith('[Cambio solicitado]');
}

function cleanNotes(notes: string | null) {
  if (!notes) return null;
  if (notes.startsWith('[Cambio solicitado]')) {
    return notes.replace('[Cambio solicitado]', '').trim() || null;
  }
  return notes;
}

type MyReview = { appointmentId: string; rating: number; comment: string | null; status: 'pending' | 'published' | 'rejected' };

export default function MyAppointmentsScreen() {
  const theme = useTheme();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [myReviews, setMyReviews] = useState<MyReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [changeForId, setChangeForId] = useState<string | null>(null);
  const [changeMessage, setChangeMessage] = useState('');
  const [reviewForId, setReviewForId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    setError(null);

    const [result, reviewsRes] = await Promise.all([fetchMyAppointments(), fetchMyReviews()]);

    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setAppointments(result.appointments);
    setMyReviews((reviewsRes.reviews ?? []) as MyReview[]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load({ silent: true });
    }, [load])
  );

  const upcoming = useMemo(
    () => appointments.filter(isUpcoming).sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    [appointments]
  );
  const past = useMemo(
    () => appointments.filter((a) => !isUpcoming(a)).sort((a, b) => b.startsAt.localeCompare(a.startsAt)),
    [appointments]
  );

  const selected = useMemo(
    () => appointments.find((a) => a.id === selectedId) ?? upcoming[0] ?? past[0] ?? null,
    [appointments, selectedId, upcoming, past]
  );

  const selectedReview = useMemo(
    () => (selected ? myReviews.find((r) => r.appointmentId === selected.id) ?? null : null),
    [myReviews, selected]
  );

  async function handleCancel(appointment: Appointment) {
    const doCancel = async () => {
      setBusyId(appointment.id);
      setActionMessage(null);
      const result = await cancelAppointment(appointment.id);
      setBusyId(null);

      if (result.error) {
        setActionMessage({ tone: 'danger', text: result.error });
        return;
      }

      setActionMessage({ tone: 'success', text: 'La cita fue cancelada.' });
      setChangeForId(null);
      await load();
    };

    const message = '¿Quieres cancelar esta cita? Esta acción no se puede deshacer.';

    if (Platform.OS === 'web') {
      if (window.confirm(message)) await doCancel();
      return;
    }

    Alert.alert('Cancelar cita', message, [
      { text: 'No, volver', style: 'cancel' },
      { text: 'Sí, cancelar', style: 'destructive', onPress: () => void doCancel() },
    ]);
  }

  async function handleRequestChange(appointment: Appointment) {
    setBusyId(appointment.id);
    setActionMessage(null);

    const result = await requestAppointmentChange(appointment.id, changeMessage);
    setBusyId(null);

    if (result.error) {
      setActionMessage({ tone: 'danger', text: result.error });
      return;
    }

    setActionMessage({
      tone: 'success',
      text: 'Tu solicitud de cambio fue enviada. El salón la revisará.',
    });
    setChangeForId(null);
    setChangeMessage('');
    await load();
  }

  async function handleSubmitReview(appointment: Appointment) {
    setBusyId(appointment.id);
    setActionMessage(null);
    const result = await createReview({ appointmentId: appointment.id, rating, comment });
    setBusyId(null);
    if (result.error) {
      setActionMessage({ tone: 'danger', text: result.error });
      return;
    }
    setActionMessage({ tone: 'success', text: 'Gracias. Tu reseña quedó pendiente de moderación.' });
    setReviewForId(null);
    setComment('');
    setRating(5);
    await load();
  }

  return (
    <Screen>
      <AppHeader eyebrow="Tus reservas" title="Mis citas" />

      <View style={styles.intro}>
        <ThemedText themeColor="textSecondary">
          Consulta tus próximas citas y tu historial. Si necesitas, puedes cancelar o pedir un cambio
          de fecha u hora.
        </ThemedText>
        <Button label="Reservar una cita" onPress={() => router.push('/reservar')} style={styles.cta} />
      </View>

      {actionMessage ? <Notice tone={actionMessage.tone}>{actionMessage.text}</Notice> : null}

      {loading ? (
        <View style={styles.status}>
          <ActivityIndicator color={theme.brand} />
          <ThemedText type="small" themeColor="textSecondary">
            Cargando tus citas…
          </ThemedText>
        </View>
      ) : null}

      {error ? (
        <View style={styles.status}>
          <Notice tone="danger">{error}</Notice>
          <Button label="Reintentar" variant="secondary" size="sm" onPress={load} />
        </View>
      ) : null}

      {!loading && !error && appointments.length === 0 ? (
        <Card variant="soft" style={styles.empty}>
          <ThemedText type="bodyStrong">Aún no tienes citas</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Cuando reserves, aquí verás el detalle de tus próximas citas y tu historial.
          </ThemedText>
          <Button label="Reservar ahora" size="sm" onPress={() => router.push('/reservar')} style={styles.cta} />
        </Card>
      ) : null}

      {upcoming.length > 0 ? (
        <Section title="Próximas citas" count={upcoming.length}>
          {upcoming.map((appointment) => (
            <AppointmentRow
              key={appointment.id}
              appointment={appointment}
              selected={selected?.id === appointment.id}
              onPress={() => setSelectedId(appointment.id)}
            />
          ))}
        </Section>
      ) : null}

      {past.length > 0 ? (
        <Section title="Historial" count={past.length}>
          {past.map((appointment) => (
            <AppointmentRow
              key={appointment.id}
              appointment={appointment}
              selected={selected?.id === appointment.id}
              onPress={() => setSelectedId(appointment.id)}
            />
          ))}
        </Section>
      ) : null}

      {selected ? (
        <View style={styles.section}>
          <ThemedText type="subtitle">Detalle de la cita</ThemedText>
          <Card style={styles.detail}>
            <View style={styles.detailHeader}>
              <ThemedText type="bodyStrong" style={styles.grow}>
                {selected.service?.name ?? 'Servicio'}
              </ThemedText>
              <Badge label={STATUS_LABEL[selected.status]} tone={statusTone(selected.status)} />
            </View>

            <DetailRow label="Fecha" value={formatAppointmentDate(selected.startsAt)} />
            <DetailRow label="Hora" value={formatAppointmentTime(selected.startsAt)} />
            {selected.service ? <DetailRow label="Duración" value={formatDuration(selected.service.durationMinutes)} /> : null}
            {selected.service ? <DetailRow label="Precio" value={formatPrice(selected.service.price)} /> : null}
            <DetailRow label="Estado" value={STATUS_LABEL[selected.status]} />
            <DetailRow label="Reservada" value={formatDateTime(selected.createdAt) ?? '—'} />

            {selected.notes ? (
              <View style={styles.notesBox}>
                <ThemedText type="caption" themeColor="textMuted">
                  {isChangeRequested(selected.notes) ? 'Solicitud de cambio' : 'Observaciones'}
                </ThemedText>
                <ThemedText type="small">{cleanNotes(selected.notes)}</ThemedText>
              </View>
            ) : null}

            {selected.status === 'completed' ? (
              <View style={styles.reviewBox}>
                <ThemedText type="smallBold">Reseña</ThemedText>
                {selectedReview ? (
                  <View style={styles.reviewStatus}>
                    <ThemedText type="small" themeColor="textSecondary">
                      {selectedReview.status === 'pending'
                        ? 'Tu reseña está pendiente de moderación.'
                        : selectedReview.status === 'published'
                          ? 'Tu reseña fue publicada. ¡Gracias!'
                          : 'Tu reseña fue revisada y no se publicó.'}
                    </ThemedText>
                    <ThemedText type="small">{'★'.repeat(selectedReview.rating)}{'☆'.repeat(5 - selectedReview.rating)}</ThemedText>
                    {selectedReview.comment ? <ThemedText type="small" themeColor="textSecondary">{selectedReview.comment}</ThemedText> : null}
                  </View>
                ) : reviewForId === selected.id ? (
                  <View style={styles.reviewForm}>
                    <ThemedText type="small" themeColor="textSecondary">Calificación</ThemedText>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Pressable key={n} onPress={() => setRating(n)} style={styles.starBtn} accessibilityRole="button">
                          <ThemedText style={[styles.star, { color: n <= rating ? theme.brand : theme.textMuted }]}>{n <= rating ? '★' : '☆'}</ThemedText>
                        </Pressable>
                      ))}
                    </View>
                    <TextField label="Comentario (opcional)" value={comment} onChangeText={setComment} multiline numberOfLines={3} maxLength={600} placeholder="Cuéntanos cómo te fue" inputStyle={styles.changeInput} />
                    <View style={styles.actions}>
                      <Button label="Enviar reseña" size="sm" loading={busyId === selected.id} onPress={() => void handleSubmitReview(selected)} style={styles.actionButton} />
                      <Button label="Cancelar" variant="secondary" size="sm" onPress={() => setReviewForId(null)} style={styles.actionButton} />
                    </View>
                    <ThemedText type="caption" themeColor="textMuted">Tu reseña se publicará después de ser revisada.</ThemedText>
                  </View>
                ) : (
                  <Button label="Dejar reseña" variant="secondary" size="sm" onPress={() => { setReviewForId(selected.id); setRating(5); setComment(''); }} style={styles.cta} />
                )}
              </View>
            ) : null}

            {isUpcoming(selected) ? (
              <View style={styles.actions}>
                <Button
                  label={changeForId === selected.id ? 'Cerrar solicitud' : 'Pedir cambio'}
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    setChangeForId((current) => (current === selected.id ? null : selected.id));
                    setActionMessage(null);
                  }}
                  style={styles.actionButton}
                />
                <Button
                  label="Cancelar cita"
                  variant="secondary"
                  size="sm"
                  loading={busyId === selected.id && changeForId !== selected.id}
                  onPress={() => void handleCancel(selected)}
                  style={styles.actionButton}
                />
              </View>
            ) : null}

            {changeForId === selected.id ? (
              <View style={[styles.changeBox, { borderColor: theme.border, backgroundColor: theme.surfaceMuted }]}>
                <ThemedText type="smallBold">Solicitar cambio de fecha u hora</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Cuéntanos qué día y hora te conviene. El salón revisará tu solicitud (la cita no se mueve automáticamente).
                </ThemedText>
                <TextField
                  label="Nuevo horario preferido"
                  placeholder="Ej.: martes 16 de diciembre a las 2:00 p. m."
                  value={changeMessage}
                  onChangeText={setChangeMessage}
                  multiline
                  numberOfLines={3}
                  maxLength={400}
                  inputStyle={styles.changeInput}
                />
                <Button
                  label="Enviar solicitud"
                  size="sm"
                  loading={busyId === selected.id}
                  onPress={() => void handleRequestChange(selected)}
                />
              </View>
            ) : null}
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

function Section({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ThemedText type="subtitle">{title}</ThemedText>
        <ThemedText type="caption" themeColor="textMuted">
          {count}
        </ThemedText>
      </View>
      <View style={styles.list}>{children}</View>
    </View>
  );
}

function AppointmentRow({
  appointment,
  selected,
  onPress,
}: {
  appointment: Appointment;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.rowCard,
        {
          backgroundColor: selected ? theme.brandSoft : theme.surface,
          borderColor: selected ? theme.brand : theme.border,
        },
      ]}>
      <View style={styles.rowTop}>
        <ThemedText type="bodyStrong" style={styles.grow} numberOfLines={1}>
          {appointment.service?.name ?? 'Servicio'}
        </ThemedText>
        <Badge label={STATUS_LABEL[appointment.status]} tone={statusTone(appointment.status)} />
      </View>
      <ThemedText type="small" themeColor="textSecondary">
        {formatAppointmentDate(appointment.startsAt)} · {formatAppointmentTime(appointment.startsAt)}
      </ThemedText>
      {isChangeRequested(appointment.notes) ? (
        <ThemedText type="caption" themeColor="brand">
          Cambio solicitado
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.detailValue}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { marginTop: Spacing.xl, gap: Spacing.md },
  cta: { alignSelf: 'flex-start' },
  status: { marginTop: Spacing.xl, gap: Spacing.md, alignItems: 'flex-start' },
  empty: { marginTop: Spacing.xl, gap: Spacing.sm, alignItems: 'flex-start' },
  section: { marginTop: Spacing.xl, gap: Spacing.md },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  list: { gap: Spacing.sm },
  rowCard: {
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  grow: { flex: 1 },
  detail: { gap: Spacing.sm },
  detailHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.xs },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
  detailValue: { flexShrink: 1, textAlign: 'right' },
  notesBox: { marginTop: Spacing.xs, gap: Spacing.xs },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginTop: Spacing.sm },
  actionButton: { flexGrow: 1, flexBasis: 140 },
  changeBox: { marginTop: Spacing.sm, gap: Spacing.sm, padding: Spacing.md, borderRadius: Radius.md, borderWidth: BorderWidth.hairline },
  changeInput: { minHeight: 84, paddingTop: Spacing.md, textAlignVertical: 'top' },
  reviewBox: { marginTop: Spacing.md, gap: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: BorderWidth.hairline },
  reviewStatus: { gap: Spacing.xs },
  reviewForm: { gap: Spacing.sm },
  starsRow: { flexDirection: 'row', gap: Spacing.xs },
  starBtn: { padding: 2 },
  star: { fontSize: 28, lineHeight: 32 },
});
