import { supabase } from '@/lib/supabase';
import type { Appointment, AppointmentStatus } from '@/lib/appointments';

export type AdminAppointment = Appointment & {
  clientId: string;
  clientName: string | null;
  clientPhone: string | null;
};

type AdminAppointmentRow = {
  id: string;
  client_id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  service:
    | { name: string; duration_minutes: number; price: number; category: string }
    | { name: string; duration_minutes: number; price: number; category: string }[]
    | null;
  client:
    | { full_name: string | null; phone: string | null }
    | { full_name: string | null; phone: string | null }[]
    | null;
};

function one<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value;
}

function mapAdminAppointment(row: AdminAppointmentRow): AdminAppointment {
  const service = one(row.service);
  const client = one(row.client);
  return {
    id: row.id,
    clientId: row.client_id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    service: service
      ? {
          name: service.name,
          durationMinutes: service.duration_minutes,
          price: service.price,
          category: service.category,
        }
      : null,
    clientName: client?.full_name ?? null,
    clientPhone: client?.phone ?? null,
  };
}

const SELECT =
  'id, client_id, starts_at, ends_at, status, notes, created_at, service:services(name, duration_minutes, price, category), client:profiles!appointments_client_id_fkey(full_name, phone)';

export async function fetchAppointmentsInRange(startIso: string, endIso: string) {
  const { data, error } = await supabase
    .from('appointments')
    .select(SELECT)
    .gte('starts_at', startIso)
    .lt('starts_at', endIso)
    .order('starts_at', { ascending: true });

  if (error) return { appointments: [] as AdminAppointment[], error: 'No se pudieron cargar las citas.' };
  return { appointments: ((data ?? []) as AdminAppointmentRow[]).map(mapAdminAppointment) };
}

export async function fetchRecentAppointments(limit = 60) {
  const { data, error } = await supabase
    .from('appointments')
    .select(SELECT)
    .order('starts_at', { ascending: false })
    .limit(limit);

  if (error) return { appointments: [] as AdminAppointment[], error: 'No se pudieron cargar las citas.' };
  return { appointments: ((data ?? []) as AdminAppointmentRow[]).map(mapAdminAppointment) };
}

export async function updateAppointmentStatus(id: string, status: AppointmentStatus) {
  const { error } = await supabase.from('appointments').update({ status }).eq('id', id).select('id').single();
  if (error) return { error: 'No se pudo actualizar el estado de la cita.' };
  return {};
}

export type AdminClient = {
  id: string;
  fullName: string;
  phone: string | null;
  role: string;
  createdAt: string;
};

export async function fetchClients() {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, phone, role, created_at')
    .order('created_at', { ascending: false });

  if (error) return { clients: [] as AdminClient[], error: 'No se pudieron cargar los clientes.' };

  return {
    clients: ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: r.id as string,
      fullName: ((r.full_name as string) ?? '').trim(),
      phone: (r.phone as string | null) ?? null,
      role: (r.role as string) ?? 'client',
      createdAt: r.created_at as string,
    })),
  };
}

export async function createManualAppointment(input: {
  clientId: string;
  serviceId: string;
  startsAtIso: string;
  notes?: string;
  status?: AppointmentStatus;
}) {
  // Inserción directa: RLS permite al admin; el trigger calcula ends_at/salon_id.
  const { data, error } = await supabase
    .from('appointments')
    .insert({
      client_id: input.clientId,
      service_id: input.serviceId,
      starts_at: input.startsAtIso,
      status: input.status ?? 'confirmed',
      notes: input.notes?.trim() || null,
    })
    .select('id')
    .single();

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('solap') || msg.includes('overlap') || error.code === '23P01') {
      return { error: 'Ya existe una cita en ese horario.' };
    }
    if (msg.includes('pasado')) return { error: 'No se pueden crear citas en el pasado.' };
    if (msg.includes('no está disponible') || msg.includes('no esta disponible')) {
      return { error: 'El servicio no está disponible.' };
    }
    return { error: error.message || 'No se pudo registrar la cita.' };
  }

  return { id: (data as { id: string }).id };
}

export type AdminService = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  durationMinutes: number;
  isActive: boolean;
  sortOrder: number;
};

export async function fetchAllServices() {
  const { data, error } = await supabase
    .from('services')
    .select('id, name, category, description, price, duration_minutes, is_active, sort_order')
    .order('sort_order', { ascending: true });

  if (error) return { services: [] as AdminService[], error: 'No se pudieron cargar los servicios.' };

  return {
    services: ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: r.id as string,
      name: r.name as string,
      category: r.category as string,
      description: (r.description as string) ?? '',
      price: r.price as number,
      durationMinutes: r.duration_minutes as number,
      isActive: !!r.is_active,
      sortOrder: (r.sort_order as number) ?? 0,
    })),
  };
}

export async function updateService(
  id: string,
  patch: Partial<Pick<AdminService, 'name' | 'category' | 'description' | 'price' | 'durationMinutes' | 'isActive' | 'sortOrder'>>
) {
  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.category !== undefined) payload.category = patch.category;
  if (patch.description !== undefined) payload.description = patch.description;
  if (patch.price !== undefined) payload.price = patch.price;
  if (patch.durationMinutes !== undefined) payload.duration_minutes = patch.durationMinutes;
  if (patch.isActive !== undefined) payload.is_active = patch.isActive;
  if (patch.sortOrder !== undefined) payload.sort_order = patch.sortOrder;

  const { error } = await supabase.from('services').update(payload).eq('id', id).select('id').single();
  if (error) return { error: 'No se pudo actualizar el servicio. Revisa los datos.' };
  return {};
}

export type BusinessHour = {
  id: string;
  weekday: number;
  opensAt: string;
  closesAt: string;
  breakStart: string | null;
  breakEnd: string | null;
  isClosed: boolean;
};

export async function fetchBusinessHours() {
  const { data, error } = await supabase
    .from('business_hours')
    .select('id, weekday, opens_at, closes_at, break_start, break_end, is_closed')
    .order('weekday', { ascending: true });

  if (error) return { hours: [] as BusinessHour[], error: 'No se pudieron cargar los horarios.' };

  return {
    hours: ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: r.id as string,
      weekday: r.weekday as number,
      opensAt: String(r.opens_at).slice(0, 5),
      closesAt: String(r.closes_at).slice(0, 5),
      breakStart: r.break_start ? String(r.break_start).slice(0, 5) : null,
      breakEnd: r.break_end ? String(r.break_end).slice(0, 5) : null,
      isClosed: !!r.is_closed,
    })),
  };
}

export async function updateBusinessHour(
  id: string,
  patch: { opensAt: string; closesAt: string; breakStart: string | null; breakEnd: string | null; isClosed: boolean }
) {
  const { error } = await supabase
    .from('business_hours')
    .update({
      opens_at: patch.opensAt,
      closes_at: patch.closesAt,
      break_start: patch.breakStart || null,
      break_end: patch.breakEnd || null,
      is_closed: patch.isClosed,
    })
    .eq('id', id)
    .select('id')
    .single();

  if (error) return { error: 'No se pudo actualizar el horario. Revisa los valores.' };
  return {};
}

export type ScheduleBlock = { id: string; startsAt: string; endsAt: string; reason: string | null };

export async function fetchScheduleBlocks() {
  const { data, error } = await supabase
    .from('schedule_blocks')
    .select('id, starts_at, ends_at, reason')
    .order('starts_at', { ascending: false })
    .limit(100);

  if (error) return { blocks: [] as ScheduleBlock[], error: 'No se pudieron cargar los bloqueos.' };

  return {
    blocks: ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: r.id as string,
      startsAt: r.starts_at as string,
      endsAt: r.ends_at as string,
      reason: (r.reason as string | null) ?? null,
    })),
  };
}

export async function createScheduleBlock(input: {
  salonId: string;
  startsAt: string;
  endsAt: string;
  reason: string;
}) {
  const { error } = await supabase.from('schedule_blocks').insert({
    salon_id: input.salonId,
    starts_at: input.startsAt,
    ends_at: input.endsAt,
    reason: input.reason.trim() || null,
  });

  if (error) return { error: 'No se pudo crear el bloqueo. Revisa las fechas.' };
  return {};
}

export async function deleteScheduleBlock(id: string) {
  const { error } = await supabase.from('schedule_blocks').delete().eq('id', id);
  if (error) return { error: 'No se pudo eliminar el bloqueo.' };
  return {};
}

export async function fetchSalonId() {
  const { data, error } = await supabase.from('salons').select('id').limit(1).single();
  if (error || !data) return { salonId: null as string | null, error: 'No se encontró el salón.' };
  return { salonId: (data as { id: string }).id };
}
