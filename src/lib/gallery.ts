import { supabase } from '@/lib/supabase';
import type { ServiceCategory } from '@/data/services';

export type GalleryItem = {
  id: string;
  serviceId: string;
  serviceName: string;
  serviceCategory: ServiceCategory;
  imagePath: string;
  imageUrl: string;
  caption: string | null;
  consentConfirmed: boolean;
  isPublished: boolean;
  createdAt: string;
};

type GalleryRow = {
  id: string;
  service_id: string;
  image_path: string;
  caption: string | null;
  consent_confirmed: boolean;
  is_published: boolean;
  created_at: string;
  service: { name: string; category: ServiceCategory } | { name: string; category: ServiceCategory }[] | null;
};

function one<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? (v[0] ?? null) : v;
}

function publicUrl(imagePath: string) {
  return supabase.storage.from('gallery').getPublicUrl(imagePath).data.publicUrl;
}

function mapRow(row: GalleryRow): GalleryItem {
  const service = one(row.service);
  return {
    id: row.id,
    serviceId: row.service_id,
    serviceName: service?.name ?? 'Servicio',
    serviceCategory: (service?.category ?? 'Color') as ServiceCategory,
    imagePath: row.image_path,
    imageUrl: publicUrl(row.image_path),
    caption: row.caption,
    consentConfirmed: row.consent_confirmed,
    isPublished: row.is_published,
    createdAt: row.created_at,
  };
}

export async function fetchPublishedGallery() {
  const { data, error } = await supabase
    .from('gallery_items')
    .select('id, service_id, image_path, caption, consent_confirmed, is_published, created_at, service:services(name, category)')
    .eq('is_published', true)
    .eq('consent_confirmed', true)
    .order('created_at', { ascending: false });

  if (error) return { items: [] as GalleryItem[], error: 'No se pudo cargar la galería. Inténtalo de nuevo.' };
  return { items: ((data ?? []) as GalleryRow[]).map(mapRow) };
}

export async function fetchAllGalleryItems() {
  const { data, error } = await supabase
    .from('gallery_items')
    .select('id, service_id, image_path, caption, consent_confirmed, is_published, created_at, service:services(name, category)')
    .order('created_at', { ascending: false });

  if (error) return { items: [] as GalleryItem[], error: 'No se pudo cargar la galería.' };
  return { items: ((data ?? []) as GalleryRow[]).map(mapRow) };
}

export type PickedImage = { uri: string; mimeType?: string | null; fileName?: string | null };

function extFromMime(mime?: string | null) {
  if (!mime) return 'jpg';
  const m = mime.toLowerCase();
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('heic')) return 'heic';
  return 'jpg';
}

async function toUploadBody(uri: string): Promise<Blob | ArrayBuffer> {
  const res = await fetch(uri);
  const blob = await res.blob();
  // On web blob is fine; on native fetch(file://) returns a blob that supabase-js accepts.
  return blob;
}

export async function uploadGalleryImage(input: {
  image: PickedImage;
  serviceId: string;
  caption: string;
  consentConfirmed: boolean;
  publishNow: boolean;
}) {
  if (!input.serviceId) return { error: 'Elige el servicio al que pertenece este trabajo.' };
  if (!input.consentConfirmed) return { error: 'Debes confirmar que cuentas con el consentimiento de la clienta antes de guardar.' };
  if (input.publishNow && !input.consentConfirmed) {
    return { error: 'No se puede publicar sin consentimiento de la clienta.' };
  }

  const ext = extFromMime(input.image.mimeType);
  const fileName = `${cryptoRandom()}.${ext}`;
  const path = `works/${fileName}`;

  const body = await toUploadBody(input.image.uri);
  const { error: uploadError } = await supabase.storage.from('gallery').upload(path, body, {
    contentType: input.image.mimeType ?? 'image/jpeg',
    upsert: false,
  });

  if (uploadError) {
    return { error: 'No se pudo subir la imagen. Revisa tu conexión e inténtalo de nuevo.' };
  }

  const { error: insertError } = await supabase.from('gallery_items').insert({
    service_id: input.serviceId,
    image_path: path,
    caption: input.caption.trim() || null,
    consent_confirmed: input.consentConfirmed,
    is_published: input.publishNow && input.consentConfirmed,
  });

  if (insertError) {
    // best-effort cleanup of orphan file
    await supabase.storage.from('gallery').remove([path]);
    const msg = (insertError.message || '').toLowerCase();
    if (msg.includes('consent')) return { error: 'No se puede publicar sin consentimiento de la clienta.' };
    return { error: 'No se pudo guardar la foto en la galería.' };
  }

  return {};
}

export async function setGalleryPublished(item: GalleryItem, isPublished: boolean) {
  if (isPublished && !item.consentConfirmed) {
    return { error: 'No se puede publicar sin consentimiento de la clienta.' };
  }
  const { error } = await supabase
    .from('gallery_items')
    .update({ is_published: isPublished })
    .eq('id', item.id)
    .select('id')
    .single();
  if (error) {
    const msg = (error.message || '').toLowerCase();
    if (msg.includes('consent') || msg.includes('check')) return { error: 'No se puede publicar sin consentimiento de la clienta.' };
    return { error: 'No se pudo actualizar la publicación.' };
  }
  return {};
}

export async function deleteGalleryItem(item: GalleryItem) {
  const { error } = await supabase.from('gallery_items').delete().eq('id', item.id);
  if (error) return { error: 'No se pudo eliminar la foto.' };
  // remove file after DB row deleted (admin-only policy allows it)
  await supabase.storage.from('gallery').remove([item.imagePath]);
  return {};
}

function cryptoRandom() {
  // works on web + modern RN; fallback to Math.random
  const g = globalThis as unknown as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return g.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
