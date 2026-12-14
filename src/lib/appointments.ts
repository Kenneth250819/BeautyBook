import { supabase } from '@/lib/supabase';

/**
 * Lectura y acciones de las citas del cliente (Etapa 7).
 *
 * RLS garantiza que cada persona solo ve y toca sus propias citas.
 * Las cancelaciones se guardan cambiando el estado a `cancelled`.
 * Los cambios de fecha/hora se registran como una solicitud en la nota
 * (la migración 20261213130000_appointment_change_request.sql lo permite).
 */

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';

export type AppointmentService = {
  name: string;
  durationMinutes: number;
  price: number;
  category: string;
};

export type Appointment = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: string;
  service: AppointmentService | null;
};

type AppointmentRow = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  notes: string | null;
  created_at: string;
  service:
    | {
        name: string;
        duration_minutes: number;
        price: number;
        category: string;
      }
    | {
        name: string;
        duration_minutes: number;
        price: number;
        category: string;
      }[]
    | null;
};

export type AppointmentsResult = {
  appointments: Appointment[];
  error?: string;
};

function normalizeService(
  service: AppointmentRow['service']
): AppointmentService | null {
  const value = Array.isArray(service) ? service[0] : service;
  if (!value) return null;

  return {
    name: value.name,
    durationMinutes: value.duration_minutes,
    price: value.price,
    category: value.category,
  };
}

/** Citas del usuario actual, de la más próxima a la más lejana. */
export async function fetchMyAppointments(): Promise<AppointmentsResult> {
  const { data, error } = await supabase
    .from('appointments')
    .select('id, starts_at, ends_at, status, notes, created_at, service:services(name, duration_minutes, price, category)')
    .order('starts_at', { ascending: false });

  if (error) {
    return { appointments: [], error: 'No se pudieron cargar tus citas. Inténtalo de nuevo.' };
  }

  const appointments = ((data ?? []) as AppointmentRow[]).map((row) => ({
    id: row.id,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    service: normalizeService(row.service),
  }));

  return { appointments };
}

export type AppointmentActionResult = {
  error?: string;
};

/** Cancela una cita propia (solo si está pendiente o confirmada). */
export async function cancelAppointment(appointmentId: string): Promise<AppointmentActionResult> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'cancelled' })
    .eq('id', appointmentId)
    .select('id')
    .single();

  if (error) {
    return { error: 'No se pudo cancelar la cita. Inténtalo de nuevo.' };
  }

  return {};
}

/**
 * Registra una solicitud de cambio de fecha/hora.
 *
 * No mueve la cita automáticamente: deja una nota para que el salón la revise.
 * Requiere la migración 20261213130000_appointment_change_request.sql.
 */
export async function requestAppointmentChange(
  appointmentId: string,
  message: string
): Promise<AppointmentActionResult> {
  const clean = message.trim();
  if (clean.length < 10) {
    return { error: 'Cuéntanos qué día u hora prefieres (mínimo 10 caracteres).' };
  }

  const note = `[Cambio solicitado] ${clean}`.slice(0, 500);

  const { error } = await supabase
    .from('appointments')
    .update({ notes: note })
    .eq('id', appointmentId)
    .select('id')
    .single();

  if (error) {
    const raw = (error.message || '').toLowerCase();
    if (raw.includes('solo puedes cancelar')) {
      return {
        error:
          'Tu base de datos aún no permite solicitudes de cambio. Ejecuta la migración 20261213130000_appointment_change_request.sql en Supabase.',
      };
    }
    return { error: 'No se pudo enviar la solicitud. Inténtalo de nuevo.' };
  }

  return {};
}
