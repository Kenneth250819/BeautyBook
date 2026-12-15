-- =============================================================================
-- BeautyBook — Fase 9B-5: Información del salón (editable por admin)
-- =============================================================================
-- Agrega campos de contacto/redes/mapa/política al salón y tabla de FAQs.
-- RLS: lectura pública; escritura solo admin.
-- No inserta datos de prueba.
-- =============================================================================

alter table public.salons
  add column if not exists whatsapp text,
  add column if not exists instagram_url text,
  add column if not exists facebook_url text,
  add column if not exists map_url text,
  add column if not exists cancellation_policy text;

comment on column public.salons.whatsapp is 'Número o enlace de WhatsApp del salón.';
comment on column public.salons.map_url is 'Enlace a Google Maps/Waze para ubicar el salón.';
comment on column public.salons.cancellation_policy is 'Política de cancelación mostrada a clientes.';

create table if not exists public.salon_faqs (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  question text not null,
  answer text not null,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint salon_faqs_question_length check (char_length(question) <= 200),
  constraint salon_faqs_answer_length check (char_length(answer) <= 1000)
);

comment on table public.salon_faqs is 'Preguntas frecuentes del salón. Editables por admin.';

create index if not exists salon_faqs_salon_idx on public.salon_faqs (salon_id, sort_order, created_at);

drop trigger if exists salon_faqs_set_updated_at on public.salon_faqs;
create trigger salon_faqs_set_updated_at
before update on public.salon_faqs
for each row execute function public.set_updated_at();

alter table public.salon_faqs enable row level security;

drop policy if exists salon_faqs_public_read on public.salon_faqs;
create policy salon_faqs_public_read on public.salon_faqs
  for select to anon, authenticated
  using (is_published = true);

drop policy if exists salon_faqs_admin_all on public.salon_faqs;
create policy salon_faqs_admin_all on public.salon_faqs
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.salon_faqs to anon, authenticated;
grant insert, update, delete on public.salon_faqs to authenticated;
