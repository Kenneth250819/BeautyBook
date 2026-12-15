import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image as RNImage, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { AppHeader, Badge, Button, Card, Notice, Screen, TextField } from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';
import {
  createManualAppointment,
  createScheduleBlock,
  deleteScheduleBlock,
  fetchAllServices,
  fetchAppointmentsInRange,
  fetchBusinessHours,
  fetchClients,
  fetchRecentAppointments,
  fetchScheduleBlocks,
  fetchSalonId,
  updateAppointmentStatus,
  updateBusinessHour,
  updateService,
  type AdminAppointment,
  type AdminClient,
  type AdminService,
  type BusinessHour,
  type ScheduleBlock,
} from '@/lib/admin';
import type { AppointmentStatus } from '@/lib/appointments';
import * as ImagePicker from 'expo-image-picker';
import {
  deleteGalleryItem,
  fetchAllGalleryItems,
  setGalleryPublished,
  uploadGalleryImage,
  type GalleryItem,
} from '@/lib/gallery';
import {
  deleteReview,
  fetchAllReviewsForAdmin,
  setReviewStatus,
  type Review,
  type ReviewStatus,
} from '@/lib/reviews';
import {
  deleteFaq,
  fetchAllFaqsForAdmin,
  fetchSalonInfo,
  updateSalonInfo,
  upsertFaq,
  type SalonFaq,
  type SalonInfo,
} from '@/lib/salon';
import {
  appointmentDateKey,
  formatAppointmentDate,
  formatAppointmentTime,
} from '@/utils/format';

type AdminSection = 'agenda' | 'citas' | 'clientes' | 'servicios' | 'horarios' | 'bloqueos' | 'galeria' | 'resenas' | 'salon';

const SECTIONS: { key: AdminSection; label: string }[] = [
  { key: 'agenda', label: 'Agenda' },
  { key: 'citas', label: 'Citas' },
  { key: 'clientes', label: 'Clientas' },
  { key: 'servicios', label: 'Servicios' },
  { key: 'horarios', label: 'Horarios' },
  { key: 'bloqueos', label: 'Bloqueos' },
  { key: 'galeria', label: 'Galería' },
  { key: 'resenas', label: 'Reseñas' },
  { key: 'salon', label: 'Salón' },
];

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelada',
  completed: 'Completada',
  no_show: 'No asistió',
};

const STATUS_OPTIONS: AppointmentStatus[] = ['pending', 'confirmed', 'completed', 'cancelled', 'no_show'];

const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function toDateInputValue(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function addDays(dateStr: string, days: number) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateInputValue(d);
}

function startOfWeek(dateStr: string) {
  const d = new Date(`${dateStr}T12:00:00`);
  const day = d.getDay(); // 0 domingo
  const diff = day === 0 ? -6 : 1 - day; // lunes como inicio
  d.setDate(d.getDate() + diff);
  return toDateInputValue(d);
}

function endOfMonth(dateStr: string) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setMonth(d.getMonth() + 1, 1);
  return toDateInputValue(d);
}

function startOfMonth(dateStr: string) {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(1);
  return toDateInputValue(d);
}

/** Construye ISO en zona del salón (Costa Rica, UTC-6 fijo) a partir de fecha y hora local. */
function salonLocalToIso(dateStr: string, timeStr: string) {
  // timeStr "HH:MM"
  return `${dateStr}T${timeStr}:00-06:00`;
}

function formatDateHuman(dateStr: string) {
  const d = new Date(`${dateStr}T12:00:00`);
  const names = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  return `${names[d.getDay()]} ${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
}

function statusTone(status: AppointmentStatus): 'brand' | 'neutral' {
  return status === 'pending' || status === 'confirmed' ? 'brand' : 'neutral';
}

export default function AdminScreen() {
  const { isAdmin, profileLoading } = useAuth();
  const theme = useTheme();
  const [section, setSection] = useState<AdminSection>('agenda');

  if (profileLoading) {
    return (
      <Screen>
        <AppHeader eyebrow="Administración" title="Panel" />
        <View style={styles.center}>
          <ActivityIndicator color={theme.brand} />
          <ThemedText type="small" themeColor="textSecondary">Cargando…</ThemedText>
        </View>
      </Screen>
    );
  }

  // Protección real en UI: aunque la pestaña esté oculta, la ruta existe.
  if (!isAdmin) {
    return (
      <Screen>
        <AppHeader eyebrow="Administración" title="Acceso restringido" />
        <View style={styles.section}>
          <Notice tone="danger">No tienes permisos para acceder al panel administrativo.</Notice>
          <ThemedText type="small" themeColor="textSecondary">
            Si necesitas acceso, un administrador debe asignarte el rol en la base de datos.
          </ThemedText>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <AppHeader eyebrow="Administración" title="Panel del salón" />

      <View style={styles.tabs}>
        {SECTIONS.map((s) => {
          const active = s.key === section;
          return (
            <Pressable
              key={s.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setSection(s.key)}
              style={[
                styles.tab,
                {
                  backgroundColor: active ? theme.brandSoft : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}>
              <ThemedText type="caption" themeColor={active ? 'brand' : 'textSecondary'}>
                {s.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      {section === 'agenda' ? <AgendaSection /> : null}
      {section === 'citas' ? <AppointmentsSection /> : null}
      {section === 'clientes' ? <ClientsSection /> : null}
      {section === 'servicios' ? <ServicesSection /> : null}
      {section === 'horarios' ? <HoursSection /> : null}
      {section === 'bloqueos' ? <BlocksSection /> : null}
      {section === 'galeria' ? <GallerySection /> : null}
      {section === 'resenas' ? <ReviewsSection /> : null}
      {section === 'salon' ? <SalonSection /> : null}
    </Screen>
  );
}

/* -------------------------------------------------------------------------- */
/* Agenda                                                                      */
/* -------------------------------------------------------------------------- */
function AgendaSection() {
  const theme = useTheme();
  const today = toDateInputValue(new Date());
  const [mode, setMode] = useState<'day' | 'week' | 'month'>('day');
  const [anchor, setAnchor] = useState(today);
  const [items, setItems] = useState<AdminAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(() => {
    if (mode === 'day') return { start: anchor, end: addDays(anchor, 1), label: formatDateHuman(anchor) };
    if (mode === 'week') {
      const start = startOfWeek(anchor);
      const end = addDays(start, 7);
      return { start, end, label: `Semana del ${formatDateHuman(start)}` };
    }
    const start = startOfMonth(anchor);
    const end = endOfMonth(anchor);
    return { start, end, label: `Mes de ${formatDateHuman(start).split(' de ').slice(1).join(' de ')}` };
  }, [mode, anchor]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const startIso = salonLocalToIso(range.start, '00:00');
    const endIso = salonLocalToIso(range.end, '00:00');
    const res = await fetchAppointmentsInRange(startIso, endIso);
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    setItems(res.appointments);
  }, [range.start, range.end]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  function move(delta: number) {
    if (mode === 'day') setAnchor((d) => addDays(d, delta));
    else if (mode === 'week') setAnchor((d) => addDays(d, delta * 7));
    else {
      const d = new Date(`${anchor}T12:00:00`);
      d.setMonth(d.getMonth() + delta);
      setAnchor(toDateInputValue(d));
    }
  }

  const grouped = useMemo(() => {
    const map = new Map<string, AdminAppointment[]>();
    for (const a of items) {
      const key = appointmentDateKey(a.startsAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(a);
    }
    return Array.from(map.entries());
  }, [items]);

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Agenda</ThemedText>
      <View style={styles.rowWrap}>
        {(['day', 'week', 'month'] as const).map((m) => {
          const active = m === mode;
          const label = m === 'day' ? 'Día' : m === 'week' ? 'Semana' : 'Mes';
          return (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={[styles.chip, { backgroundColor: active ? theme.brand : theme.surface, borderColor: active ? theme.brand : theme.border }]}>
              <ThemedText type="caption" themeColor={active ? 'onBrand' : 'textSecondary'}>{label}</ThemedText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.rowWrap}>
        <Button label="←" variant="secondary" size="sm" onPress={() => move(-1)} />
        <Button label="Hoy" variant="secondary" size="sm" onPress={() => setAnchor(today)} />
        <Button label="→" variant="secondary" size="sm" onPress={() => move(1)} />
      </View>

      <ThemedText type="bodyStrong">{range.label}</ThemedText>

      {loading ? <LoadingRow text="Cargando agenda…" /> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      {!loading && !error && items.length === 0 ? (
        <Notice tone="info">No hay citas en este período.</Notice>
      ) : null}

      {grouped.map(([day, list]) => (
        <Card key={day} variant="soft" style={styles.groupCard}>
          <ThemedText type="bodyStrong">{formatDateHuman(day)}</ThemedText>
          {list.map((a) => (
            <View key={a.id} style={[styles.agendaRow, { borderTopColor: theme.border }]}>
              <ThemedText type="bodyStrong" style={styles.timeCol}>
                {formatAppointmentTime(a.startsAt)}
              </ThemedText>
              <View style={styles.grow}>
                <ThemedText type="smallBold">{a.service?.name ?? 'Servicio'}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {a.clientName || 'Cliente'}{a.clientPhone ? ` · ${a.clientPhone}` : ''}
                </ThemedText>
              </View>
              <Badge label={STATUS_LABEL[a.status]} tone={statusTone(a.status)} />
            </View>
          ))}
        </Card>
      ))}
    </View>
  );
}/* -------------------------------------------------------------------------- */
/* Citas (lista + cambio de estado + registro manual)                          */
/* -------------------------------------------------------------------------- */
function AppointmentsSection() {
  const theme = useTheme();
  const [items, setItems] = useState<AdminAppointment[]>([]);
  const [clients, setClients] = useState<AdminClient[]>([]);
  const [services, setServices] = useState<AdminService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [clientId, setClientId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [time, setTime] = useState('09:00');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [aRes, cRes, sRes] = await Promise.all([fetchRecentAppointments(60), fetchClients(), fetchAllServices()]);
    setLoading(false);
    if (aRes.error) { setError(aRes.error); return; }
    setItems(aRes.appointments);
    setClients(cRes.clients);
    const active = sRes.services.filter((s) => s.isActive);
    setServices(active);
    if (!clientId && cRes.clients[0]) setClientId(cRes.clients[0].id);
    if (!serviceId && active[0]) setServiceId(active[0].id);
  }, [clientId, serviceId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function changeStatus(id: string, status: AppointmentStatus) {
    setBusyId(id);
    setNotice(null);
    const res = await updateAppointmentStatus(id, status);
    setBusyId(null);
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNotice({ tone: 'success', text: 'Estado actualizado.' });
    void load();
  }

  async function handleCreate() {
    if (!clientId || !serviceId) { setNotice({ tone: 'danger', text: 'Selecciona cliente y servicio.' }); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
      setNotice({ tone: 'danger', text: 'Usa fecha YYYY-MM-DD y hora HH:MM.' });
      return;
    }
    setSaving(true);
    setNotice(null);
    const res = await createManualAppointment({ clientId, serviceId, startsAtIso: salonLocalToIso(date, time), notes, status: 'confirmed' });
    setSaving(false);
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNotice({ tone: 'success', text: 'Cita registrada.' });
    setNotes('');
    void load();
  }

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Citas</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Consulta y cambia el estado de las citas. También puedes registrar una cita manual.
      </ThemedText>

      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {loading ? <LoadingRow text="Cargando citas…" /> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Card variant="soft" style={styles.block}>
        <ThemedText type="bodyStrong">Registrar cita manual</ThemedText>
        <PickerField label="Cliente" value={clientId} options={clients.map((c) => ({ value: c.id, label: c.fullName || c.id.slice(0, 8) }))} onChange={setClientId} />
        <PickerField label="Servicio" value={serviceId} options={services.map((s) => ({ value: s.id, label: s.name + ' (' + s.durationMinutes + ' min)' }))} onChange={setServiceId} />
        <TextField label="Fecha (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-14" />
        <TextField label="Hora (HH:MM, 24h)" value={time} onChangeText={setTime} placeholder="09:00" />
        <TextField label="Notas (opcional)" value={notes} onChangeText={setNotes} placeholder="Nota interna" />
        <Button label="Registrar cita" onPress={() => void handleCreate()} loading={saving} />
        <ThemedText type="caption" themeColor="textMuted">
          La cita se crea como confirmada. La base de datos bloquea solapamientos y horarios pasados.
        </ThemedText>
      </Card>

      {items.map((a) => (
        <Card key={a.id} style={styles.block}>
          <View style={styles.rowBetween}>
            <ThemedText type="bodyStrong" style={styles.grow}>{a.service?.name ?? 'Servicio'}</ThemedText>
            <Badge label={STATUS_LABEL[a.status]} tone={statusTone(a.status)} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {formatAppointmentDate(a.startsAt)} · {formatAppointmentTime(a.startsAt)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Cliente: {a.clientName || 'Sin nombre'}{a.clientPhone ? ' · ' + a.clientPhone : ''}
          </ThemedText>
          {a.notes ? <ThemedText type="caption" themeColor="textMuted">Nota: {a.notes}</ThemedText> : null}
          <View style={styles.rowWrap}>
            {STATUS_OPTIONS.map((st) => (
              <Pressable
                key={st}
                disabled={busyId === a.id || a.status === st}
                onPress={() => void changeStatus(a.id, st)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: a.status === st ? theme.brand : theme.surface,
                    borderColor: a.status === st ? theme.brand : theme.border,
                    opacity: busyId === a.id ? 0.6 : 1,
                  },
                ]}>
                <ThemedText type="caption" themeColor={a.status === st ? 'onBrand' : 'textSecondary'}>
                  {STATUS_LABEL[st]}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </Card>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Clientas                                                                    */
/* -------------------------------------------------------------------------- */
function ClientsSection() {
  const [clients, setClients] = useState<AdminClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchClients();
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    setClients(res.clients);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Clientas</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Información de perfiles registrados. (El correo está en Auth; aquí se muestra el perfil).
      </ThemedText>
      {loading ? <LoadingRow text="Cargando clientas…" /> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {clients.map((c) => (
        <Card key={c.id} style={styles.rowCard}>
          <View style={styles.rowBetween}>
            <ThemedText type="bodyStrong" style={styles.grow}>{c.fullName || 'Sin nombre'}</ThemedText>
            <Badge label={c.role === 'admin' ? 'Admin' : 'Cliente'} tone={c.role === 'admin' ? 'brand' : 'neutral'} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {c.phone ? 'Tel: ' + c.phone : 'Sin teléfono'}
          </ThemedText>
          <ThemedText type="caption" themeColor="textMuted">ID: {c.id.slice(0, 8)}…</ThemedText>
        </Card>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Servicios                                                                   */
/* -------------------------------------------------------------------------- */
function ServicesSection() {
  const [services, setServices] = useState<AdminService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchAllServices();
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    setServices(res.services);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Servicios</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Edita precio, duración, nombre y disponibilidad. Los cambios se guardan en Supabase.
      </ThemedText>
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {loading ? <LoadingRow text="Cargando servicios…" /> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {services.map((s) => (
        <ServiceEditor
          key={s.id}
          service={s}
          onSaved={(msg) => { setNotice({ tone: 'success', text: msg }); void load(); }}
          onError={(msg) => setNotice({ tone: 'danger', text: msg })}
        />
      ))}
    </View>
  );
}

function ServiceEditor({ service, onSaved, onError }: { service: AdminService; onSaved: (m: string) => void; onError: (m: string) => void }) {
  const [name, setName] = useState(service.name);
  const [price, setPrice] = useState(String(service.price));
  const [duration, setDuration] = useState(String(service.durationMinutes));
  const [description, setDescription] = useState(service.description);
  const [isActive, setIsActive] = useState(service.isActive);
  const [saving, setSaving] = useState(false);

  async function save() {
    const priceNum = Number(price);
    const durationNum = Number(duration);
    if (!name.trim()) { onError('El nombre es obligatorio.'); return; }
    if (!Number.isFinite(priceNum) || priceNum < 0) { onError('Precio inválido.'); return; }
    if (!Number.isFinite(durationNum) || durationNum < 5) { onError('Duración inválida (mínimo 5 min).'); return; }
    setSaving(true);
    const res = await updateService(service.id, { name: name.trim(), description: description.trim(), price: Math.round(priceNum), durationMinutes: Math.round(durationNum), isActive });
    setSaving(false);
    if (res.error) { onError(res.error); return; }
    onSaved('Servicio "' + name.trim() + '" actualizado.');
  }

  return (
    <Card style={styles.block}>
      <View style={styles.rowBetween}>
        <ThemedText type="bodyStrong" style={styles.grow}>{service.name}</ThemedText>
        <Badge label={isActive ? 'Activo' : 'Inactivo'} tone={isActive ? 'brand' : 'neutral'} />
      </View>
      <TextField label="Nombre" value={name} onChangeText={setName} />
      <TextField label="Precio (colones)" value={price} onChangeText={setPrice} keyboardType="numeric" />
      <TextField label="Duración (minutos)" value={duration} onChangeText={setDuration} keyboardType="numeric" />
      <TextField label="Descripción" value={description} onChangeText={setDescription} multiline />
      <View style={styles.rowWrap}>
        <Pressable onPress={() => setIsActive((v) => !v)} style={styles.chip}>
          <ThemedText type="caption" themeColor="textSecondary">{isActive ? 'Marcar como inactivo' : 'Marcar como activo'}</ThemedText>
        </Pressable>
      </View>
      <Button label="Guardar cambios" onPress={() => void save()} loading={saving} />
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Horarios                                                                    */
/* -------------------------------------------------------------------------- */
function HoursSection() {
  const [hours, setHours] = useState<BusinessHour[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchBusinessHours();
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    setHours(res.hours);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Horarios</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Configura apertura, cierre y descanso por día. Usa formato HH:MM (24h).
      </ThemedText>
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {loading ? <LoadingRow text="Cargando horarios…" /> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {hours.map((h) => (
        <HourEditor
          key={h.id}
          hour={h}
          onSaved={() => { setNotice({ tone: 'success', text: 'Horario actualizado.' }); void load(); }}
          onError={(m) => setNotice({ tone: 'danger', text: m })}
        />
      ))}
    </View>
  );
}

function HourEditor({ hour, onSaved, onError }: { hour: BusinessHour; onSaved: () => void; onError: (m: string) => void }) {
  const [opensAt, setOpensAt] = useState(hour.opensAt);
  const [closesAt, setClosesAt] = useState(hour.closesAt);
  const [breakStart, setBreakStart] = useState(hour.breakStart ?? '');
  const [breakEnd, setBreakEnd] = useState(hour.breakEnd ?? '');
  const [isClosed, setIsClosed] = useState(hour.isClosed);
  const [saving, setSaving] = useState(false);

  async function save() {
    const ok = (v: string) => /^\d{2}:\d{2}$/.test(v);
    if (!isClosed && (!ok(opensAt) || !ok(closesAt))) { onError('Formato de hora inválido.'); return; }
    if ((breakStart && !ok(breakStart)) || (breakEnd && !ok(breakEnd))) { onError('Formato de descanso inválido.'); return; }
    setSaving(true);
    const res = await updateBusinessHour(hour.id, { opensAt, closesAt, breakStart: breakStart || null, breakEnd: breakEnd || null, isClosed });
    setSaving(false);
    if (res.error) { onError(res.error); return; }
    onSaved();
  }

  return (
    <Card style={styles.block}>
      <View style={styles.rowBetween}>
        <ThemedText type="bodyStrong">{WEEKDAY_NAMES[hour.weekday]}</ThemedText>
        <Badge label={isClosed ? 'Cerrado' : 'Abierto'} tone={isClosed ? 'neutral' : 'brand'} />
      </View>
      <View style={styles.rowWrap}>
        <Pressable onPress={() => setIsClosed((v) => !v)} style={styles.chip}>
          <ThemedText type="caption" themeColor="textSecondary">{isClosed ? 'Marcar abierto' : 'Marcar cerrado'}</ThemedText>
        </Pressable>
      </View>
      {!isClosed ? (
        <>
          <TextField label="Abre (HH:MM)" value={opensAt} onChangeText={setOpensAt} placeholder="09:00" />
          <TextField label="Cierra (HH:MM)" value={closesAt} onChangeText={setClosesAt} placeholder="18:00" />
          <TextField label="Descanso inicio (opcional)" value={breakStart} onChangeText={setBreakStart} placeholder="12:00" />
          <TextField label="Descanso fin (opcional)" value={breakEnd} onChangeText={setBreakEnd} placeholder="13:00" />
        </>
      ) : null}
      <Button label="Guardar día" onPress={() => void save()} loading={saving} />
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Bloqueos                                                                    */
/* -------------------------------------------------------------------------- */
function BlocksSection() {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [salonId, setSalonId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [date, setDate] = useState(toDateInputValue(new Date()));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('18:00');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [bRes, sRes] = await Promise.all([fetchScheduleBlocks(), fetchSalonId()]);
    setLoading(false);
    if (bRes.error) { setError(bRes.error); return; }
    setBlocks(bRes.blocks);
    if (sRes.salonId) setSalonId(sRes.salonId);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function addBlock() {
    if (!salonId) { setNotice({ tone: 'danger', text: 'No se encontró el salón.' }); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      setNotice({ tone: 'danger', text: 'Usa fecha YYYY-MM-DD y horas HH:MM.' }); return;
    }
    setSaving(true);
    setNotice(null);
    const res = await createScheduleBlock({ salonId, startsAt: salonLocalToIso(date, startTime), endsAt: salonLocalToIso(date, endTime), reason });
    setSaving(false);
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNotice({ tone: 'success', text: 'Bloqueo creado.' });
    setReason('');
    void load();
  }

  async function removeBlock(id: string) {
    const doIt = async () => {
      const res = await deleteScheduleBlock(id);
      if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
      setNotice({ tone: 'success', text: 'Bloqueo eliminado.' });
      void load();
    };
    if (Platform.OS === 'web') { if (window.confirm('¿Eliminar este bloqueo?')) await doIt(); return; }
    Alert.alert('Eliminar bloqueo', '¿Eliminar este bloqueo?', [
      { text: 'No', style: 'cancel' },
      { text: 'Sí, eliminar', style: 'destructive', onPress: () => void doIt() },
    ]);
  }

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Bloqueos de horario</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Bloquea fechas u horas (vacaciones, mantenimiento, etc.). Las horas bloqueadas no aparecerán como disponibles.
      </ThemedText>
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {loading ? <LoadingRow text="Cargando bloqueos…" /> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Card variant="soft" style={styles.block}>
        <ThemedText type="bodyStrong">Nuevo bloqueo</ThemedText>
        <TextField label="Fecha (YYYY-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-12-25" />
        <TextField label="Inicio (HH:MM)" value={startTime} onChangeText={setStartTime} placeholder="09:00" />
        <TextField label="Fin (HH:MM)" value={endTime} onChangeText={setEndTime} placeholder="18:00" />
        <TextField label="Motivo (opcional)" value={reason} onChangeText={setReason} placeholder="Vacaciones" />
        <Button label="Crear bloqueo" onPress={() => void addBlock()} loading={saving} />
      </Card>

      {blocks.map((b) => (
        <Card key={b.id} style={styles.rowCard}>
          <ThemedText type="bodyStrong">{formatAppointmentDate(b.startsAt)}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {formatAppointmentTime(b.startsAt)} – {formatAppointmentTime(b.endsAt)}
          </ThemedText>
          {b.reason ? <ThemedText type="small" themeColor="textSecondary">{b.reason}</ThemedText> : null}
          <Button label="Eliminar" variant="secondary" size="sm" onPress={() => void removeBlock(b.id)} />
        </Card>
      ))}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Galería                                                                     */
/* -------------------------------------------------------------------------- */
function GallerySection() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [services, setServices] = useState<AdminService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [serviceId, setServiceId] = useState('');
  const [caption, setCaption] = useState('');
  const [consent, setConsent] = useState(false);
  const [publishNow, setPublishNow] = useState(false);
  const [image, setImage] = useState<{ uri: string; mimeType?: string | null; fileName?: string | null } | null>(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [g, s] = await Promise.all([fetchAllGalleryItems(), fetchAllServices()]);
    setLoading(false);
    if (g.error) { setError(g.error); return; }
    setItems(g.items);
    setServices(s.services);
    if (!serviceId && s.services[0]) setServiceId(s.services[0].id);
  }, [serviceId]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function pickImage() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setNotice({ tone: 'danger', text: 'Necesitamos permiso para acceder a tus fotos.' });
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [4, 5],
    });
    if (result.canceled || !result.assets[0]) return;
    const a = result.assets[0];
    setImage({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName });
    setNotice(null);
  }

  async function handleUpload() {
    if (!image) { setNotice({ tone: 'danger', text: 'Elige una foto primero.' }); return; }
    if (!consent) { setNotice({ tone: 'danger', text: 'Debes confirmar el consentimiento de la clienta antes de guardar/publicar.' }); return; }
    setUploading(true);
    setNotice(null);
    const res = await uploadGalleryImage({ image, serviceId, caption, consentConfirmed: consent, publishNow });
    setUploading(false);
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNotice({ tone: 'success', text: publishNow ? 'Foto publicada en la galería.' : 'Foto guardada (no publicada).' });
    setImage(null); setCaption(''); setConsent(false); setPublishNow(false);
    void load();
  }

  async function togglePublish(item: GalleryItem) {
    const res = await setGalleryPublished(item, !item.isPublished);
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNotice({ tone: 'success', text: !item.isPublished ? 'Foto publicada.' : 'Foto quitada de la galería pública.' });
    void load();
  }

  async function remove(item: GalleryItem) {
    const doIt = async () => {
      const res = await deleteGalleryItem(item);
      if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
      setNotice({ tone: 'success', text: 'Foto eliminada.' });
      void load();
    };
    if (Platform.OS === 'web') { if (window.confirm('¿Eliminar esta foto de la galería?')) await doIt(); return; }
    Alert.alert('Eliminar foto', '¿Eliminar esta foto de la galería?', [
      { text: 'No', style: 'cancel' },
      { text: 'Sí, eliminar', style: 'destructive', onPress: () => void doIt() },
    ]);
  }

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Galería de trabajos</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Sube fotos reales solo con consentimiento de la clienta. Una foto solo puede publicarse si el consentimiento está confirmado.
      </ThemedText>
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Card variant="soft" style={styles.block}>
        <ThemedText type="bodyStrong">Subir foto</ThemedText>
        <PickerField label="Servicio" value={serviceId} options={services.map((sv) => ({ value: sv.id, label: sv.name }))} onChange={setServiceId} />
        <TextField label="Descripción (opcional)" value={caption} onChangeText={setCaption} placeholder="Ej.: Balayage miel en cabello largo" />
        <View style={styles.rowWrap}>
          <Pressable onPress={() => setConsent((v) => !v)} style={styles.chip}>
            <ThemedText type="caption" themeColor={consent ? 'brand' : 'textSecondary'}>{consent ? '☑ Consentimiento confirmado' : '☐ Confirmo consentimiento de la clienta'}</ThemedText>
          </Pressable>
          <Pressable onPress={() => setPublishNow((v) => !v)} style={styles.chip}>
            <ThemedText type="caption" themeColor={publishNow ? 'brand' : 'textSecondary'}>{publishNow ? '☑ Publicar ahora' : '☐ Publicar ahora'}</ThemedText>
          </Pressable>
        </View>
        <View style={styles.rowWrap}>
          <Button label={image ? 'Cambiar foto' : 'Elegir foto'} variant="secondary" onPress={() => void pickImage()} />
          <Button label="Subir a galería" onPress={() => void handleUpload()} loading={uploading} />
        </View>
        {image ? <ThemedText type="caption" themeColor="textMuted">Foto seleccionada: {image.fileName ?? 'imagen'}</ThemedText> : null}
      </Card>

      {loading ? <LoadingRow text="Cargando galería…" /> : null}
      {items.map((item) => (
        <Card key={item.id} style={styles.block}>
          <RNImage source={{ uri: item.imageUrl }} style={{ width: '100%', height: 220, borderRadius: 12, backgroundColor: '#eee' }} resizeMode="cover" />
          <View style={styles.rowBetween}>
            <ThemedText type="bodyStrong" style={styles.grow}>{item.serviceName}</ThemedText>
            <Badge label={item.isPublished ? 'Publicada' : 'No publicada'} tone={item.isPublished ? 'brand' : 'neutral'} />
          </View>
          <ThemedText type="caption" themeColor="textSecondary">
            {item.serviceCategory}{item.caption ? ` · ${item.caption}` : ''}
          </ThemedText>
          <ThemedText type="caption" themeColor={item.consentConfirmed ? 'success' : 'danger'}>
            {item.consentConfirmed ? 'Consentimiento: confirmado' : 'Consentimiento: NO confirmado'}
          </ThemedText>
          <View style={styles.rowWrap}>
            <Button label={item.isPublished ? 'Quitar publicación' : 'Publicar'} variant="secondary" size="sm" onPress={() => void togglePublish(item)} />
            <Button label="Eliminar" variant="secondary" size="sm" onPress={() => void remove(item)} />
          </View>
        </Card>
      ))}
      {!loading && items.length === 0 ? <Notice tone="info">No hay fotos en la galería. Sube la primera (con consentimiento).</Notice> : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Reseñas                                                                     */
/* -------------------------------------------------------------------------- */
function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchAllReviewsForAdmin();
    setLoading(false);
    if (res.error) { setError(res.error); return; }
    setReviews(res.reviews);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function moderate(id: string, status: ReviewStatus) {
    const res = await setReviewStatus(id, status);
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNotice({ tone: 'success', text: status === 'published' ? 'Reseña publicada.' : 'Reseña rechazada.' });
    void load();
  }

  async function remove(id: string) {
    const doIt = async () => {
      const res = await deleteReview(id);
      if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
      setNotice({ tone: 'success', text: 'Reseña eliminada.' });
      void load();
    };
    if (Platform.OS === 'web') { if (window.confirm('¿Eliminar esta reseña?')) await doIt(); return; }
    Alert.alert('Eliminar reseña', '¿Eliminar esta reseña?', [
      { text: 'No', style: 'cancel' },
      { text: 'Sí, eliminar', style: 'destructive', onPress: () => void doIt() },
    ]);
  }

  const statusLabel: Record<ReviewStatus, string> = { pending: 'Pendiente', published: 'Publicada', rejected: 'Rechazada' };
  const statusTone = (st: ReviewStatus) => (st === 'published' ? 'brand' : 'neutral') as 'brand' | 'neutral';

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Reseñas</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Solo clientas con cita completada pueden dejar reseña (una por cita). Revisa y publica las que quieras mostrar.
      </ThemedText>
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {loading ? <LoadingRow text="Cargando reseñas…" /> : null}
      {reviews.map((r) => (
        <Card key={r.id} style={styles.block}>
          <View style={styles.rowBetween}>
            <ThemedText type="bodyStrong" style={styles.grow}>{r.clientName}</ThemedText>
            <Badge label={statusLabel[r.status]} tone={statusTone(r.status)} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">{r.serviceName}</ThemedText>
          <ThemedText type="small">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</ThemedText>
          {r.comment ? <ThemedText type="small" themeColor="textSecondary">{r.comment}</ThemedText> : null}
          <View style={styles.rowWrap}>
            {r.status !== 'published' ? <Button label="Publicar" size="sm" onPress={() => void moderate(r.id, 'published')} /> : null}
            {r.status !== 'rejected' ? <Button label="Rechazar" variant="secondary" size="sm" onPress={() => void moderate(r.id, 'rejected')} /> : null}
            <Button label="Eliminar" variant="secondary" size="sm" onPress={() => void remove(r.id)} />
          </View>
        </Card>
      ))}
      {!loading && reviews.length === 0 ? <Notice tone="info">No hay reseñas todavía.</Notice> : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Salón (info editable)                                                       */
/* -------------------------------------------------------------------------- */
function SalonSection() {
  const [salon, setSalon] = useState<SalonInfo | null>(null);
  const [faqs, setFaqs] = useState<SalonFaq[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [cancellationPolicy, setCancellationPolicy] = useState('');

  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [sRes, fRes] = await Promise.all([fetchSalonInfo(), fetchAllFaqsForAdmin()]);
    setLoading(false);
    if (sRes.error) { setError(sRes.error); return; }
    if (!sRes.salon) { setError('No se encontró el salón.'); return; }
    const s0 = sRes.salon;
    setSalon(s0);
    setName(s0.name); setDescription(s0.description ?? ''); setAddress(s0.address ?? '');
    setPhone(s0.phone ?? ''); setEmail(s0.email ?? ''); setWhatsapp(s0.whatsapp ?? '');
    setInstagramUrl(s0.instagramUrl ?? ''); setFacebookUrl(s0.facebookUrl ?? '');
    setMapUrl(s0.mapUrl ?? ''); setCancellationPolicy(s0.cancellationPolicy ?? '');
    if (fRes.error) setError(fRes.error); else setFaqs(fRes.faqs);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function saveSalon() {
    if (!salon) return;
    if (!name.trim()) { setNotice({ tone: 'danger', text: 'El nombre del salón es obligatorio.' }); return; }
    setSaving(true); setNotice(null);
    const res = await updateSalonInfo(salon.id, { name, description, address, phone, email, whatsapp, instagramUrl, facebookUrl, mapUrl, cancellationPolicy });
    setSaving(false);
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNotice({ tone: 'success', text: 'Información del salón guardada.' });
    void load();
  }

  async function addFaq() {
    if (!salon) return;
    const res = await upsertFaq({ salonId: salon.id, question: newQ, answer: newA, sortOrder: faqs.length, isPublished: true });
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    setNewQ(''); setNewA(''); setNotice({ tone: 'success', text: 'Pregunta agregada.' });
    void load();
  }

  async function toggleFaq(faq: SalonFaq) {
    const res = await upsertFaq({ id: faq.id, salonId: faq.salonId, question: faq.question, answer: faq.answer, sortOrder: faq.sortOrder, isPublished: !faq.isPublished });
    if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
    void load();
  }

  async function removeFaq(id: string) {
    const doIt = async () => {
      const res = await deleteFaq(id);
      if (res.error) { setNotice({ tone: 'danger', text: res.error }); return; }
      void load();
    };
    if (Platform.OS === 'web') { if (window.confirm('¿Eliminar esta pregunta?')) await doIt(); return; }
    Alert.alert('Eliminar pregunta', '¿Eliminar esta pregunta frecuente?', [
      { text: 'No', style: 'cancel' },
      { text: 'Sí, eliminar', style: 'destructive', onPress: () => void doIt() },
    ]);
  }

  if (loading) return <LoadingRow text="Cargando información del salón…" />;
  if (error && !salon) return <Notice tone="danger">{error}</Notice>;

  return (
    <View style={styles.section}>
      <ThemedText type="subtitle">Información del salón</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">Esta información se muestra en la página principal.</ThemedText>
      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Card style={styles.block}>
        <TextField label="Nombre" value={name} onChangeText={setName} />
        <TextField label="Descripción" value={description} onChangeText={setDescription} multiline />
        <TextField label="Dirección" value={address} onChangeText={setAddress} />
        <TextField label="Teléfono" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <TextField label="WhatsApp (número o enlace)" value={whatsapp} onChangeText={setWhatsapp} keyboardType="phone-pad" />
        <TextField label="Correo" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <TextField label="Enlace de mapa (Google Maps/Waze)" value={mapUrl} onChangeText={setMapUrl} autoCapitalize="none" />
        <TextField label="Instagram (URL)" value={instagramUrl} onChangeText={setInstagramUrl} autoCapitalize="none" />
        <TextField label="Facebook (URL)" value={facebookUrl} onChangeText={setFacebookUrl} autoCapitalize="none" />
        <TextField label="Política de cancelación" value={cancellationPolicy} onChangeText={setCancellationPolicy} multiline />
        <Button label="Guardar información" onPress={() => void saveSalon()} loading={saving} />
      </Card>

      <Card variant="soft" style={styles.block}>
        <ThemedText type="bodyStrong">Preguntas frecuentes</ThemedText>
        <TextField label="Pregunta" value={newQ} onChangeText={setNewQ} />
        <TextField label="Respuesta" value={newA} onChangeText={setNewA} multiline />
        <Button label="Agregar pregunta" variant="secondary" onPress={() => void addFaq()} />
      </Card>

      {faqs.map((faq) => (
        <Card key={faq.id} style={styles.block}>
          <View style={styles.rowBetween}>
            <ThemedText type="smallBold" style={styles.grow}>{faq.question}</ThemedText>
            <Badge label={faq.isPublished ? 'Publicada' : 'Oculta'} tone={faq.isPublished ? 'brand' : 'neutral'} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">{faq.answer}</ThemedText>
          <View style={styles.rowWrap}>
            <Button label={faq.isPublished ? 'Ocultar' : 'Publicar'} variant="secondary" size="sm" onPress={() => void toggleFaq(faq)} />
            <Button label="Eliminar" variant="secondary" size="sm" onPress={() => void removeFaq(faq.id)} />
          </View>
        </Card>
      ))}
      {faqs.length === 0 ? <Notice tone="info">No hay preguntas frecuentes todavía.</Notice> : null}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared                                                                      */
/* -------------------------------------------------------------------------- */
function LoadingRow({ text }: { text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.loadingRow}>
      <ActivityIndicator color={theme.brand} />
      <ThemedText type="small" themeColor="textSecondary">{text}</ThemedText>
    </View>
  );
}

function PickerField({ label, value, options, onChange }: { label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.rowWrap}>
        {options.length === 0 ? <ThemedText type="caption" themeColor="textMuted">No hay opciones.</ThemedText> : null}
        {options.slice(0, 30).map((o) => {
          const active = o.value === value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              style={[styles.chip, { backgroundColor: active ? theme.brandSoft : theme.surface, borderColor: active ? theme.brand : theme.border }]}>
              <ThemedText type="caption" themeColor={active ? 'brand' : 'textSecondary'} numberOfLines={1}>
                {o.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { marginTop: Spacing.xxl, alignItems: 'center', gap: Spacing.md },
  section: { marginTop: Spacing.xl, gap: Spacing.md },
  tabs: { marginTop: Spacing.lg, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  tab: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: Radius.pill, borderWidth: BorderWidth.hairline },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.pill, borderWidth: BorderWidth.hairline },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  grow: { flex: 1 },
  block: { gap: Spacing.sm },
  rowCard: { gap: Spacing.xs },
  groupCard: { gap: Spacing.sm },
  agendaRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: BorderWidth.hairline },
  timeCol: { width: 72 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  field: { gap: Spacing.xs },
});



