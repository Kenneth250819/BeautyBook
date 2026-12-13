-- =============================================================================
-- BeautyBook · Etapa 4 · Esquema inicial de la base de datos
-- =============================================================================
-- Este archivo se ejecuta UNA vez en el editor SQL de Supabase (o con
-- `supabase db push`). Es idempotente: se puede volver a ejecutar sin duplicar
-- datos ni romper objetos existentes.
--
-- Convenciones:
--   · Todos los identificadores son UUID generados por la base de datos.
--   · Los importes (`price`) son enteros en colones, sin decimales.
--   · Las duraciones (`duration_minutes`) están en minutos.
--   · `weekday` usa la misma numeración que JavaScript: 0 = domingo … 6 = sábado.
--   · `timestamptz` guarda instantes en UTC; el salón define su zona horaria.
--
-- Seguridad:
--   · RLS activado en TODAS las tablas.
--   · Público (anon) solo puede leer información del salón, servicios, horarios
--     y bloqueos. Las citas solo las ve su dueño o un administrador.
--   · El rol `admin` se guarda en `profiles.role` y NO puede cambiarlo un
--     cliente (lo impide el trigger `guard_profile_role`).
-- =============================================================================

-- Extensiones ----------------------------------------------------------------
-- `btree_gist` permite combinar igualdad (salon_id) con solapamiento de rangos
-- (starts_at/ends_at) en una única restricción EXCLUDE.
create schema if not exists extensions;
create extension if not exists "btree_gist" with schema extensions;
create extension if not exists "pgcrypto" with schema extensions;

-- Tipos enumerados -----------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'app_role' and n.nspname = 'public'
  ) then
    create type public.app_role as enum ('client', 'admin');
  end if;

  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'service_category' and n.nspname = 'public'
  ) then
    create type public.service_category as enum ('Color', 'Corte', 'Tratamiento', 'Alisado');
  end if;

  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'appointment_status' and n.nspname = 'public'
  ) then
    create type public.appointment_status as enum (
      'pending',    -- solicitada por el cliente, sin confirmar
      'confirmed',  -- confirmada por el salón
      'cancelled',  -- cancelada por el cliente o el salón
      'completed',  -- atendida
      'no_show'     -- el cliente no se presentó
    );
  end if;
end
$$;

-- Tablas ---------------------------------------------------------------------

-- El salón (de momento BeautyBook; la tabla permite más de uno en el futuro).
create table if not exists public.salons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  address text,
  phone text,
  email text,
  timezone text not null default 'America/Costa_Rica',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint salons_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

comment on table public.salons is 'Datos del salón de belleza.';

-- Perfil público de cada usuario de Supabase Auth (1:1 con auth.users).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  role public.app_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Perfil y rol (cliente/administrador) de cada usuario.';

-- Catálogo de servicios.
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  name text not null,
  slug text not null,
  category public.service_category not null default 'Color',
  description text,
  price integer not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes between 5 and 600),
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (salon_id, slug)
);

comment on column public.services.price is 'Precio en colones, sin decimales.';
comment on column public.services.duration_minutes is 'Duración estimada del servicio, en minutos.';

-- Horario semanal de atención. `weekday`: 0 = domingo … 6 = sábado.
create table if not exists public.business_hours (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),
  opens_at time not null default '09:00',
  closes_at time not null default '18:00',
  break_start time,
  break_end time,
  is_closed boolean not null default false,
  unique (salon_id, weekday),
  constraint business_hours_open_range check (is_closed or opens_at < closes_at),
  constraint business_hours_break_range check (
    (break_start is null and break_end is null)
    or (
      break_start is not null
      and break_end is not null
      and opens_at < break_start
      and break_end < closes_at
    )
  )
);

comment on column public.business_hours.break_start is 'Inicio del descanso (opcional). Ej.: almuerzo.';

-- Días libres, vacaciones o bloqueos puntuales (una cita, una mañana, etc.).
create table if not exists public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint schedule_blocks_range check (ends_at > starts_at)
);

comment on table public.schedule_blocks is 'Bloqueos de agenda: días libres, vacaciones o ausencias.';

-- Citas.
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salons (id) on delete cascade,
  client_id uuid not null references public.profiles (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'pending',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint appointments_range check (ends_at > starts_at),
  constraint appointments_notes_length check (notes is null or char_length(notes) <= 500)
);

comment on table public.appointments is 'Citas reservadas por los clientes.';

-- Índices --------------------------------------------------------------------
create index if not exists services_salon_idx
  on public.services (salon_id, sort_order);

create index if not exists appointments_client_idx
  on public.appointments (client_id, starts_at desc);

create index if not exists appointments_salon_starts_idx
  on public.appointments (salon_id, starts_at);

create index if not exists schedule_blocks_salon_idx
  on public.schedule_blocks (salon_id, starts_at);

-- Funciones auxiliares -------------------------------------------------------

-- Mantiene `updated_at` al día en cada modificación.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ¿El usuario autenticado es administrador?
-- Es `security definer` a propósito: se consulta dentro de políticas RLS y
-- debe poder leer `profiles` sin entrar en recursión con su propia política.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

-- Crea el perfil automáticamente cuando Supabase Auth registra un usuario.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Un cliente puede editar su perfil, pero no su rol.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- `auth.uid()` es NULL cuando se ejecuta desde el editor SQL o con la
  -- service key (tareas de mantenimiento). Ahí no hay usuario que proteger.
  if new.role is distinct from old.role
     and (select auth.uid()) is not null
     and not public.is_admin() then
    raise exception 'No puedes cambiar el rol de tu perfil';
  end if;

  return new;
end;
$$;

-- Completa los datos de una cita antes de guardarla:
--   · toma el salón y la duración del servicio (el cliente no puede falsearlos),
--   · calcula `ends_at`,
--   · impide reservar en el pasado (salvo a un administrador).
create or replace function public.prepare_appointment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_service public.services%rowtype;
begin
  select *
  into v_service
  from public.services
  where id = new.service_id;

  if not found then
    raise exception 'El servicio seleccionado no existe';
  end if;

  if not v_service.is_active then
    raise exception 'El servicio seleccionado no está disponible';
  end if;

  new.salon_id := v_service.salon_id;
  new.ends_at := new.starts_at + make_interval(mins => v_service.duration_minutes);

  if (select auth.uid()) is not null and not public.is_admin() then
    if tg_op = 'INSERT' and new.starts_at <= now() then
      raise exception 'No se pueden crear citas en el pasado';
    end if;

    if tg_op = 'UPDATE'
       and new.starts_at is distinct from old.starts_at
       and new.starts_at <= now() then
      raise exception 'No se pueden mover citas al pasado';
    end if;
  end if;

  return new;
end;
$$;

-- Un cliente solo puede cancelar una cita pendiente o confirmada; el resto de
-- columnas se conservan tal cual (aunque la petición intente cambiarlas).
create or replace function public.guard_appointment_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- Editor SQL / service key: sin usuario autenticado, sin restricciones.
  if (select auth.uid()) is null or public.is_admin() then
    return new;
  end if;

  if old.status not in ('pending', 'confirmed') then
    raise exception 'Esta cita ya no se puede modificar';
  end if;

  if new.status is distinct from 'cancelled' then
    raise exception 'Solo puedes cancelar tu cita';
  end if;

  new.salon_id := old.salon_id;
  new.client_id := old.client_id;
  new.service_id := old.service_id;
  new.starts_at := old.starts_at;
  new.ends_at := old.ends_at;
  new.notes := old.notes;

  return new;
end;
$$;

-- Triggers -------------------------------------------------------------------

drop trigger if exists set_salons_updated_at on public.salons;
create trigger set_salons_updated_at
  before update on public.salons
  for each row execute function public.set_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists set_services_updated_at on public.services;
create trigger set_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

drop trigger if exists set_appointments_updated_at on public.appointments;
create trigger set_appointments_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

drop trigger if exists prepare_appointment on public.appointments;
create trigger prepare_appointment
  before insert or update on public.appointments
  for each row execute function public.prepare_appointment();

drop trigger if exists guard_appointment_update on public.appointments;
create trigger guard_appointment_update
  before update on public.appointments
  for each row execute function public.guard_appointment_update();

-- Perfil automático al registrarse (Etapa 5).
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Evita dos citas solapadas en el mismo salón (la comprobación final la hace
-- la base de datos, no el cliente). Solo cuentan las citas activas.
alter table public.appointments
  drop constraint if exists appointments_no_overlap;
alter table public.appointments
  add constraint appointments_no_overlap
  exclude using gist (
    salon_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status in ('pending', 'confirmed'));

-- Seguridad: RLS -------------------------------------------------------------
alter table public.salons enable row level security;
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.business_hours enable row level security;
alter table public.schedule_blocks enable row level security;
alter table public.appointments enable row level security;

-- Salones: lectura pública del salón activo; escritura solo administradores.
drop policy if exists salons_public_read on public.salons;
create policy salons_public_read on public.salons
  for select to anon, authenticated
  using (is_active = true);

drop policy if exists salons_admin_write on public.salons;
create policy salons_admin_write on public.salons
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Servicios: cualquiera ve los activos; el administrador ve y gestiona todo.
drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services
  for select to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists services_admin_write on public.services;
create policy services_admin_write on public.services
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Horarios: lectura pública; gestión solo administradores.
drop policy if exists business_hours_public_read on public.business_hours;
create policy business_hours_public_read on public.business_hours
  for select to anon, authenticated
  using (true);

drop policy if exists business_hours_admin_write on public.business_hours;
create policy business_hours_admin_write on public.business_hours
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Bloqueos: se leen para calcular disponibilidad; gestión solo administradores.
drop policy if exists schedule_blocks_public_read on public.schedule_blocks;
create policy schedule_blocks_public_read on public.schedule_blocks
  for select to anon, authenticated
  using (true);

drop policy if exists schedule_blocks_admin_write on public.schedule_blocks;
create policy schedule_blocks_admin_write on public.schedule_blocks
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Perfiles: cada usuario ve y edita el suyo; el administrador ve todos.
drop policy if exists profiles_read_own_or_admin on public.profiles;
create policy profiles_read_own_or_admin on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Citas: el cliente crea y ve las suyas; solo puede cancelarlas.
-- El administrador puede ver y gestionar todas.
drop policy if exists appointments_read_own_or_admin on public.appointments;
create policy appointments_read_own_or_admin on public.appointments
  for select to authenticated
  using (client_id = (select auth.uid()) or public.is_admin());

drop policy if exists appointments_insert_own on public.appointments;
create policy appointments_insert_own on public.appointments
  for insert to authenticated
  with check (client_id = (select auth.uid()) and status = 'pending');

drop policy if exists appointments_update_own_cancel on public.appointments;
create policy appointments_update_own_cancel on public.appointments
  for update to authenticated
  using (client_id = (select auth.uid()))
  with check (client_id = (select auth.uid()));

drop policy if exists appointments_admin_all on public.appointments;
create policy appointments_admin_all on public.appointments
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Permisos -------------------------------------------------------------------
-- Las políticas RLS deciden QUÉ filas se ven; estos GRANT deciden si el rol
-- puede intentar la operación. Se incluyen explícitamente porque Supabase está
-- haciendo que los permisos por defecto sean opt-in.
grant usage on schema public to anon, authenticated;

grant select on public.salons, public.services, public.business_hours, public.schedule_blocks
  to anon, authenticated;

grant insert, update, delete
  on public.salons, public.services, public.business_hours, public.schedule_blocks
  to authenticated;

grant select, update on public.profiles to authenticated;

grant select, insert, update on public.appointments to authenticated;

-- Datos iniciales ------------------------------------------------------------
-- Salón y catálogo de ejemplo, coherentes con `src/data/services.ts`.
-- Los precios son provisionales.

insert into public.salons (name, slug, description, timezone)
values (
  'BeautyBook',
  'beautybook',
  'Salón de belleza especializado en color, corte y tratamientos capilares.',
  'America/Costa_Rica'
)
on conflict (slug) do nothing;

insert into public.services (
  salon_id, name, slug, category, description, price, duration_minutes, sort_order
)
select
  s.id,
  v.name,
  v.slug,
  v.category::public.service_category,
  v.description,
  v.price,
  v.duration_minutes,
  v.sort_order
from public.salons s
cross join (
  values
    ('Tintes', 'tintes', 'Color',
     'Color a medida para cubrir canas, iluminar o cambiar por completo tu tono.',
     25000, 90, 1),
    ('Balayage', 'balayage', 'Color',
     'Degradado pintado a mano que aporta luz y movimiento natural al cabello.',
     45000, 180, 2),
    ('Mechas', 'mechas', 'Color',
     'Iluminaciones clásicas o babylights para un efecto más uniforme y luminoso.',
     38000, 150, 3),
    ('Corte', 'corte', 'Corte',
     'Corte personalizado según tu rostro, la textura de tu cabello y tu rutina.',
     12000, 45, 4),
    ('Tratamiento capilar', 'tratamiento-capilar', 'Tratamiento',
     'Hidratación y reparación profunda para cabello seco, opaco o dañado.',
     20000, 60, 5),
    ('Alisado', 'alisado', 'Alisado',
     'Alisado progresivo con acabado natural, sin perder el movimiento del cabello.',
     35000, 120, 6)
) as v (name, slug, category, description, price, duration_minutes, sort_order)
where s.slug = 'beautybook'
on conflict (salon_id, slug) do nothing;

-- Horario provisional: lunes a sábado de 9:00 a 18:00, domingo cerrado.
insert into public.business_hours (salon_id, weekday, opens_at, closes_at, is_closed)
select
  s.id,
  d.weekday,
  time '09:00',
  time '18:00',
  d.weekday = 0
from public.salons s
cross join (
  values (0), (1), (2), (3), (4), (5), (6)
) as d (weekday)
where s.slug = 'beautybook'
on conflict (salon_id, weekday) do nothing;
