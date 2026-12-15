-- =============================================================================
-- BeautyBook — Fase 9B-2: Galería de trabajos
-- =============================================================================
-- Crea la galería pública (filtrable por servicio) y su almacenamiento.
-- Reglas:
--   - Solo se muestran al público fotos publicadas Y con consentimiento.
--   - La BD impide publicar sin consentimiento (constraint).
--   - Solo administradores pueden subir, publicar/despublicar y eliminar.
-- Datos de prueba: NO se insertan filas de ejemplo.
-- =============================================================================

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services (id) on delete restrict,
  image_path text not null,
  caption text,
  consent_confirmed boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint gallery_items_caption_length check (caption is null or char_length(caption) <= 160),
  constraint gallery_items_publish_requires_consent check (not is_published or consent_confirmed)
);

comment on table public.gallery_items is 'Galería de trabajos del salón. Solo se publican con consentimiento de la clienta.';
comment on column public.gallery_items.image_path is 'Ruta del objeto dentro del bucket de Storage "gallery".';
comment on column public.gallery_items.consent_confirmed is 'La clienta autorizó publicar su foto.';

create index if not exists gallery_items_service_idx on public.gallery_items (service_id);
create index if not exists gallery_items_published_idx on public.gallery_items (is_published, created_at desc);

alter table public.gallery_items enable row level security;

-- Lectura pública: solo fotos publicadas y con consentimiento.
drop policy if exists gallery_items_public_read on public.gallery_items;
create policy gallery_items_public_read on public.gallery_items
  for select to anon, authenticated
  using (is_published = true and consent_confirmed = true);

-- Administración completa (incluye ver borradores/no publicadas).
drop policy if exists gallery_items_admin_all on public.gallery_items;
create policy gallery_items_admin_all on public.gallery_items
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.gallery_items to anon, authenticated;
grant insert, update, delete on public.gallery_items to authenticated;

-- Storage: bucket para imágenes de la galería --------------------------------
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do nothing;

-- Lectura pública de archivos del bucket (las rutas usan UUID no adivinables).
drop policy if exists gallery_objects_public_read on storage.objects;
create policy gallery_objects_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'gallery');

-- Solo admin puede subir/modificar/eliminar archivos del bucket gallery.
drop policy if exists gallery_objects_admin_insert on storage.objects;
create policy gallery_objects_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'gallery' and public.is_admin());

drop policy if exists gallery_objects_admin_update on storage.objects;
create policy gallery_objects_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'gallery' and public.is_admin())
  with check (bucket_id = 'gallery' and public.is_admin());

drop policy if exists gallery_objects_admin_delete on storage.objects;
create policy gallery_objects_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'gallery' and public.is_admin());
