import { supabase } from '@/lib/supabase';
import { Linking } from 'react-native';

export type SalonInfo = {
  id: string;
  name: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  whatsapp: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  mapUrl: string | null;
  cancellationPolicy: string | null;
  timezone: string;
};

export type SalonFaq = {
  id: string;
  salonId: string;
  question: string;
  answer: string;
  sortOrder: number;
  isPublished: boolean;
};

export type BusinessHourPublic = {
  weekday: number;
  opensAt: string;
  closesAt: string;
  breakStart: string | null;
  breakEnd: string | null;
  isClosed: boolean;
};

function mapSalon(row: Record<string, unknown>): SalonInfo {
  return {
    id: row.id as string,
    name: (row.name as string) ?? 'BeautyBook',
    description: (row.description as string | null) ?? null,
    address: (row.address as string | null) ?? null,
    phone: (row.phone as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    whatsapp: (row.whatsapp as string | null) ?? null,
    instagramUrl: (row.instagram_url as string | null) ?? null,
    facebookUrl: (row.facebook_url as string | null) ?? null,
    mapUrl: (row.map_url as string | null) ?? null,
    cancellationPolicy: (row.cancellation_policy as string | null) ?? null,
    timezone: (row.timezone as string) ?? 'America/Costa_Rica',
  };
}

export async function fetchSalonInfo() {
  const { data, error } = await supabase
    .from('salons')
    .select('id, name, description, address, phone, email, whatsapp, instagram_url, facebook_url, map_url, cancellation_policy, timezone')
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) return { salon: null as SalonInfo | null, error: 'No se pudo cargar la información del salón.' };
  return { salon: data ? mapSalon(data as Record<string, unknown>) : null };
}

export async function fetchPublicBusinessHours() {
  const { data, error } = await supabase
    .from('business_hours')
    .select('weekday, opens_at, closes_at, break_start, break_end, is_closed')
    .order('weekday', { ascending: true });
  if (error) return { hours: [] as BusinessHourPublic[], error: 'No se pudo cargar el horario.' };
  return {
    hours: ((data ?? []) as Record<string, unknown>[]).map((r) => ({
      weekday: r.weekday as number,
      opensAt: String(r.opens_at).slice(0, 5),
      closesAt: String(r.closes_at).slice(0, 5),
      breakStart: r.break_start ? String(r.break_start).slice(0, 5) : null,
      breakEnd: r.break_end ? String(r.break_end).slice(0, 5) : null,
      isClosed: !!r.is_closed,
    })),
  };
}

export async function fetchPublishedFaqs() {
  const { data, error } = await supabase
    .from('salon_faqs')
    .select('id, salon_id, question, answer, sort_order, is_published')
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) return { faqs: [] as SalonFaq[], error: 'No se pudieron cargar las preguntas frecuentes.' };
  return { faqs: ((data ?? []) as Record<string, unknown>[]).map(mapFaq) };
}

export async function fetchAllFaqsForAdmin() {
  const { data, error } = await supabase
    .from('salon_faqs')
    .select('id, salon_id, question, answer, sort_order, is_published')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) return { faqs: [] as SalonFaq[], error: 'No se pudieron cargar las preguntas frecuentes.' };
  return { faqs: ((data ?? []) as Record<string, unknown>[]).map(mapFaq) };
}

function mapFaq(r: Record<string, unknown>): SalonFaq {
  return {
    id: r.id as string,
    salonId: r.salon_id as string,
    question: (r.question as string) ?? '',
    answer: (r.answer as string) ?? '',
    sortOrder: (r.sort_order as number) ?? 0,
    isPublished: !!r.is_published,
  };
}

export async function updateSalonInfo(id: string, patch: Partial<Omit<SalonInfo, 'id' | 'timezone'>>) {
  const payload: Record<string, unknown> = {};
  if (patch.name !== undefined) payload.name = patch.name;
  if (patch.description !== undefined) payload.description = emptyToNull(patch.description);
  if (patch.address !== undefined) payload.address = emptyToNull(patch.address);
  if (patch.phone !== undefined) payload.phone = emptyToNull(patch.phone);
  if (patch.email !== undefined) payload.email = emptyToNull(patch.email);
  if (patch.whatsapp !== undefined) payload.whatsapp = emptyToNull(patch.whatsapp);
  if (patch.instagramUrl !== undefined) payload.instagram_url = emptyToNull(patch.instagramUrl);
  if (patch.facebookUrl !== undefined) payload.facebook_url = emptyToNull(patch.facebookUrl);
  if (patch.mapUrl !== undefined) payload.map_url = emptyToNull(patch.mapUrl);
  if (patch.cancellationPolicy !== undefined) payload.cancellation_policy = emptyToNull(patch.cancellationPolicy);

  const { error } = await supabase.from('salons').update(payload).eq('id', id).select('id').single();
  if (error) return { error: 'No se pudo guardar la información del salón.' };
  return {};
}

export async function upsertFaq(input: { id?: string; salonId: string; question: string; answer: string; sortOrder: number; isPublished: boolean }) {
  const question = input.question.trim();
  const answer = input.answer.trim();
  if (!question || !answer) return { error: 'La pregunta y la respuesta son obligatorias.' };
  if (input.id) {
    const { error } = await supabase
      .from('salon_faqs')
      .update({ question, answer, sort_order: input.sortOrder, is_published: input.isPublished })
      .eq('id', input.id)
      .select('id')
      .single();
    if (error) return { error: 'No se pudo actualizar la pregunta.' };
    return {};
  }
  const { error } = await supabase.from('salon_faqs').insert({
    salon_id: input.salonId,
    question,
    answer,
    sort_order: input.sortOrder,
    is_published: input.isPublished,
  });
  if (error) return { error: 'No se pudo crear la pregunta.' };
  return {};
}

export async function deleteFaq(id: string) {
  const { error } = await supabase.from('salon_faqs').delete().eq('id', id);
  if (error) return { error: 'No se pudo eliminar la pregunta.' };
  return {};
}

function emptyToNull(v: string | null | undefined) {
  const t = (v ?? '').trim();
  return t ? t : null;
}

export function whatsappUrl(raw: string) {
  const v = raw.trim();
  if (!v) return null;
  if (v.startsWith('http://') || v.startsWith('https://')) return v;
  const digits = v.replace(/[^\d]/g, '');
  if (!digits) return null;
  // Costa Rica numbers often come as 8888-8888; assume CR country code when 8 digits.
  const full = digits.length === 8 ? `506${digits}` : digits;
  return `https://wa.me/${full}`;
}

export async function openExternalUrl(url: string) {
  const safe = url.trim();
  if (!safe) return;
  const can = await Linking.canOpenURL(safe);
  if (can) await Linking.openURL(safe);
}
