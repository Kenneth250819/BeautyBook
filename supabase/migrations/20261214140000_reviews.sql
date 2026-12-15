-- =============================================================================
-- BeautyBook — Fase 9B-4: Reseñas
-- =============================================================================
-- Reglas:
--   - Solo clientas con cita COMPLETADA pueden reseñar esa cita.
--   - Una sola reseña por cita.
--   - Las reseñas se publican solo tras moderación del admin.
--   - Público solo ve reseñas publicadas.
-- No inserta datos de prueba.
-- =============================================================================

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  client_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text,
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_appointment unique (appointment_id),
  constraint reviews_comment_length check (comment is null or char_length(comment) <= 600)
);

comment on table public.reviews is 'Reseñas de clientas. Solo se permiten para citas completadas y se moderan antes de publicar.';
comment on column public.reviews.status is 'pending = pendiente de moderación, published = visible al público, rejected = rechazada.';

create index if not exists reviews_status_created_idx on public.reviews (status, created_at desc);
create index if not exists reviews_client_idx on public.reviews (client_id, created_at desc);

create trigger reviews_set_updated_at
before update on public.reviews
for each row execute function public.set_updated_at();

alter table public.reviews enable row level security;

-- Público/usuarios: solo reseñas publicadas.
drop policy if exists reviews_public_read_published on public.reviews;
create policy reviews_public_read_published on public.reviews
  for select to anon, authenticated
  using (status = 'published');

-- La clienta puede ver sus propias reseñas (cualquier estado).
drop policy if exists reviews_owner_read on public.reviews;
create policy reviews_owner_read on public.reviews
  for select to authenticated
  using (client_id = (select auth.uid()));

-- La clienta puede crear reseña solo de SU cita COMPLETADA, una por cita.
drop policy if exists reviews_owner_insert_completed on public.reviews;
create policy reviews_owner_insert_completed on public.reviews
  for insert to authenticated
  with check (
    client_id = (select auth.uid())
    and status = 'pending'
    and exists (
      select 1
      from public.appointments a
      where a.id = appointment_id
        and a.client_id = (select auth.uid())
        and a.status = 'completed'
    )
  );

-- Admin puede moderar/gestionar todas.
drop policy if exists reviews_admin_all on public.reviews;
create policy reviews_admin_all on public.reviews
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.reviews to anon, authenticated;
grant insert on public.reviews to authenticated;
grant update, delete on public.reviews to authenticated;
