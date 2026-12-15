import { supabase } from '@/lib/supabase';

export type ReviewStatus = 'pending' | 'published' | 'rejected';

export type Review = {
  id: string;
  appointmentId: string;
  clientId: string;
  clientName: string;
  serviceName: string;
  rating: number;
  comment: string | null;
  status: ReviewStatus;
  createdAt: string;
};

type ReviewRow = {
  id: string;
  appointment_id: string;
  client_id: string;
  rating: number;
  comment: string | null;
  status: ReviewStatus;
  created_at: string;
  client: { full_name: string | null } | { full_name: string | null }[] | null;
  appointment:
    | { service: { name: string } | { name: string }[] | null }
    | { service: { name: string } | { name: string }[] | null }[]
    | null;
};

function one<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

function mapRow(row: ReviewRow): Review {
  const client = one(row.client);
  const appointment = one(row.appointment);
  const service = one(appointment?.service ?? null);
  return {
    id: row.id,
    appointmentId: row.appointment_id,
    clientId: row.client_id,
    clientName: client?.full_name?.trim() || 'Clienta',
    serviceName: service?.name ?? 'Servicio',
    rating: row.rating,
    comment: row.comment,
    status: row.status,
    createdAt: row.created_at,
  };
}

const SELECT = 'id, appointment_id, client_id, rating, comment, status, created_at, client:profiles(full_name), appointment:appointments(service:services(name))';

export async function fetchPublishedReviews() {
  const { data, error } = await supabase
    .from('reviews')
    .select(SELECT)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(12);

  if (error) return { reviews: [] as Review[], error: 'No se pudieron cargar las reseñas.' };
  return { reviews: ((data ?? []) as ReviewRow[]).map(mapRow) };
}

export async function fetchMyReviews() {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, appointment_id, client_id, rating, comment, status, created_at')
    .order('created_at', { ascending: false });

  if (error) return { reviews: [] as Pick<Review, 'id' | 'appointmentId' | 'clientId' | 'rating' | 'comment' | 'status' | 'createdAt'>[], error: 'No se pudieron cargar tus reseñas.' };
  const reviews = ((data ?? []) as any[]).map((r) => ({
    id: r.id as string,
    appointmentId: r.appointment_id as string,
    clientId: r.client_id as string,
    rating: r.rating as number,
    comment: (r.comment ?? null) as string | null,
    status: r.status as ReviewStatus,
    createdAt: r.created_at as string,
  }));
  return { reviews };
}

export async function fetchAllReviewsForAdmin() {
  const { data, error } = await supabase
    .from('reviews')
    .select(SELECT)
    .order('created_at', { ascending: false });

  if (error) return { reviews: [] as Review[], error: 'No se pudieron cargar las reseñas.' };
  return { reviews: ((data ?? []) as ReviewRow[]).map(mapRow) };
}

export async function createReview(input: { appointmentId: string; rating: number; comment: string }) {
  const comment = input.comment.trim();
  if (input.rating < 1 || input.rating > 5) return { error: 'Elige una calificación de 1 a 5 estrellas.' };
  if (comment.length > 600) return { error: 'El comentario es demasiado largo (máximo 600 caracteres).' };

  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) return { error: 'Tu sesión no es válida. Inicia sesión de nuevo.' };

  const { error } = await supabase.from('reviews').insert({
    appointment_id: input.appointmentId,
    client_id: userId,
    rating: input.rating,
    comment: comment || null,
    status: 'pending',
  });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('duplicate') || msg.includes('unique')) return { error: 'Ya dejaste una reseña para esta cita.' };
    if (msg.includes('row-level security') || msg.includes('policy')) {
      return { error: 'Solo puedes reseñar una cita completada que sea tuya.' };
    }
    return { error: 'No se pudo enviar la reseña. Inténtalo de nuevo.' };
  }

  return {};
}

export async function setReviewStatus(reviewId: string, status: ReviewStatus) {
  const { error } = await supabase.from('reviews').update({ status }).eq('id', reviewId).select('id').single();
  if (error) return { error: 'No se pudo actualizar la reseña.' };
  return {};
}

export async function deleteReview(reviewId: string) {
  const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
  if (error) return { error: 'No se pudo eliminar la reseña.' };
  return {};
}
