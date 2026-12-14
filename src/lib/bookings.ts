import { supabase } from '@/lib/supabase';

/**
 * Acceso al sistema de reservas (Etapa 6).
 *
 * Toda la disponibilidad y la creación de citas pasan por funciones SQL
 * (`supabase/migrations/20261213120000_booking_functions.sql`). La app nunca
 * decide por su cuenta si una hora está libre: así dos clientes no pueden
 * reservar el mismo espacio aunque tengan la pantalla abierta a la vez.
 */

/** Un hueco concreto que el cliente puede elegir. */
export type BookingSlot = {
  /** Instante exacto en UTC, listo para enviar al servidor. */
  startsAt: string;
  /** Fin calculado por la base según la duración del servicio. */
  endsAt: string;
  /** Hora local del salón en formato `HH:MM` (por ejemplo, `09:30`). */
  time: string;
};

/** Día del calendario con sus huecos. Puede estar vacío (cerrado o completo). */
export type AvailabilityDay = {
  /** Fecha local del salón en formato `YYYY-MM-DD`. */
  day: string;
  slots: BookingSlot[];
};

type SlotRow = {
  day: string;
  starts_at: string | null;
  ends_at: string | null;
  /** `timestamp` sin zona: la base lo devuelve en hora local del salón. */
  starts_local: string | null;
};

export type AvailabilityResult = {
  days: AvailabilityDay[];
  error?: string;
};

/** Huecos libres del servicio para los próximos `days` días. */
export async function fetchAvailability(
  serviceId: string,
  days = 21
): Promise<AvailabilityResult> {
  const { data, error } = await supabase.rpc('get_available_slots', {
    p_service_id: serviceId,
    p_days: days,
  });

  if (error) {
    return {
      days: [],
      error:
        'No se pudo consultar la disponibilidad. Revisa tu conexión e inténtalo de nuevo.',
    };
  }

  const grouped = new Map<string, BookingSlot[]>();

  for (const row of (data ?? []) as SlotRow[]) {
    if (!grouped.has(row.day)) {
      grouped.set(row.day, []);
    }

    if (row.starts_at && row.ends_at && row.starts_local) {
      grouped.get(row.day)!.push({
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        time: row.starts_local.slice(11, 16),
      });
    }
  }

  return {
    days: Array.from(grouped, ([day, slots]) => ({ day, slots })),
  };
}

export type CreateBookingInput = {
  serviceId: string;
  startsAt: string;
  notes: string;
};

export type CreateBookingResult = {
  error?: string;
};

/**
 * Crea la cita como `pending` (pendiente de confirmar por el salón).
 *
 * El servidor vuelve a comprobar el hueco y la restricción anti-solapamiento
 * de la base es la última defensa ante dos reservas simultáneas.
 */
export async function createBooking(
  input: CreateBookingInput
): Promise<CreateBookingResult> {
  const { data, error } = await supabase.rpc('book_appointment', {
    p_service_id: input.serviceId,
    p_starts_at: input.startsAt,
    p_notes: input.notes.trim() || null,
  });

  if (error) {
    return {
      error: error.message || 'No se pudo confirmar tu cita. Inténtalo de nuevo.',
    };
  }

  if (!data) {
    return { error: 'No se pudo confirmar tu cita. Inténtalo de nuevo.' };
  }

  return {};
}
