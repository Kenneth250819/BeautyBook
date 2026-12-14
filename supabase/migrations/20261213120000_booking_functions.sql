-- =============================================================================
-- BeautyBook · Etapa 6 · Funciones del sistema de reservas
-- =============================================================================
-- Este archivo se ejecuta DESPUÉS del esquema inicial
-- (`20261213000000_initial_schema.sql`), una sola vez, en el editor SQL de
-- Supabase. Es idempotente: se puede volver a ejecutar sin duplicar nada.
--
-- Contiene las dos piezas que hacen que la disponibilidad sea confiable:
--
--   1. `get_available_slots`: devuelve los huecos libres de un servicio para
--      los próximos días. Tiene en cuenta:
--        · el horario semanal del salón y su zona horaria,
--        · el descanso (por ejemplo, el almuerzo),
--        · los bloqueos puntuales (`schedule_blocks`),
--        · las citas ya reservadas (pendientes o confirmadas),
--        · la duración real del servicio,
--        · que la hora no haya pasado.
--
--      Es `security definer` porque necesita leer las citas de TODOS los
--      clientes para no ofrecer una hora ocupada. Solo devuelve horas libres:
--      nunca nombres, correos ni datos de otras personas.
--
--   2. `book_appointment`: crea la cita validando en el servidor que el hueco
--      siga disponible. Aunque alguien manipule la app, la base de datos
--      rechaza horas fuera de horario, en descansos, bloqueadas u ocupadas.
--
-- La restricción `appointments_no_overlap` del esquema inicial sigue siendo la
-- última defensa: si dos personas confirman el mismo hueco a la vez, una de
-- las dos recibe un error y la app le pide elegir otra hora.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Disponibilidad
-- -----------------------------------------------------------------------------
create or replace function public.get_available_slots(
  p_service_id uuid,
  p_from date default null,
  p_days integer default 21
)
returns table (
  day date,
  starts_at timestamptz,
  ends_at timestamptz,
  starts_local timestamp
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_service public.services%rowtype;
  v_timezone text;
  v_from date;
  v_days integer;
begin
  select *
  into v_service
  from public.services
  where id = p_service_id
    and is_active = true;

  if not found then
    raise exception 'El servicio no existe o no está disponible';
  end if;

  select s.timezone
  into v_timezone
  from public.salons s
  where s.id = v_service.salon_id;

  if v_timezone is null then
    raise exception 'El salón del servicio no existe';
  end if;

  -- Si la app no envía una fecha de inicio, empezamos "hoy" en la zona del
  -- salón (no en la del dispositivo, que puede estar en otro país).
  v_from := coalesce(p_from, (now() at time zone v_timezone)::date);

  -- Un rango razonable: de 1 a 60 días.
  v_days := greatest(1, least(coalesce(p_days, 21), 60));

  return query
  with days as (
    select (v_from + g.n)::date as day
    from generate_series(0, v_days - 1) as g(n)
  ),
  open_days as (
    select
      d.day,
      bh.opens_at,
      bh.closes_at,
      bh.break_start,
      bh.break_end
    from days d
    left join public.business_hours bh
      on bh.salon_id = v_service.salon_id
     and bh.weekday = extract(dow from d.day)::smallint
     and bh.is_closed = false
  ),
  -- Posibles inicios cada 30 minutos, en hora local del salón.
  candidates as (
    select
      o.day,
      s.slot_local
    from open_days o
    cross join lateral generate_series(
      (o.day::timestamp + o.opens_at),
      (o.day::timestamp + o.closes_at
        - make_interval(mins => v_service.duration_minutes)),
      interval '30 minutes'
    ) as s(slot_local)
    where o.opens_at is not null
      and (
        o.break_start is null
        or not (
          s.slot_local::time < o.break_end
          and (s.slot_local
            + make_interval(mins => v_service.duration_minutes))::time > o.break_start
        )
      )
  ),
  available as (
    select
      c.day,
      c.slot_local,
      (c.slot_local at time zone v_timezone) as starts_at,
      ((c.slot_local
        + make_interval(mins => v_service.duration_minutes)) at time zone v_timezone) as ends_at
    from candidates c
    where (c.slot_local at time zone v_timezone) > now()
      and not exists (
        select 1
        from public.schedule_blocks b
        where b.salon_id = v_service.salon_id
          and b.starts_at < ((c.slot_local
            + make_interval(mins => v_service.duration_minutes)) at time zone v_timezone)
          and b.ends_at > (c.slot_local at time zone v_timezone)
      )
      and not exists (
        select 1
        from public.appointments a
        where a.salon_id = v_service.salon_id
          and a.status in ('pending', 'confirmed')
          and a.starts_at < ((c.slot_local
            + make_interval(mins => v_service.duration_minutes)) at time zone v_timezone)
          and a.ends_at > (c.slot_local at time zone v_timezone)
      )
  )
  -- Todos los días del rango aparecen. Si un día está cerrado o completo,
  -- llega una fila con `starts_at` nulo para que la app lo muestre como
  -- "sin espacio" en lugar de hacerlo desaparecer.
  select
    d.day,
    a.starts_at,
    a.ends_at,
    a.slot_local
  from days d
  left join available a on a.day = d.day
  order by d.day, a.slot_local;
end;
$$;

comment on function public.get_available_slots(uuid, date, integer) is
  'Huecos libres de un servicio respetando horario, descansos, bloqueos y citas.';

-- -----------------------------------------------------------------------------
-- Crear una cita
-- -----------------------------------------------------------------------------
create or replace function public.book_appointment(
  p_service_id uuid,
  p_starts_at timestamptz,
  p_notes text default null
)
returns public.appointments
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := (select auth.uid());
  v_service public.services%rowtype;
  v_timezone text;
  v_appointment public.appointments%rowtype;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para reservar una cita';
  end if;

  if p_starts_at is null then
    raise exception 'Elige una hora para tu cita';
  end if;

  select *
  into v_service
  from public.services
  where id = p_service_id
    and is_active = true;

  if not found then
    raise exception 'El servicio no está disponible';
  end if;

  select s.timezone
  into v_timezone
  from public.salons s
  where s.id = v_service.salon_id;

  if v_timezone is null then
    raise exception 'El salón no está disponible';
  end if;

  -- La misma función que usa la app para pintar los huecos valida aquí el
  -- horario, los descansos, los bloqueos y las citas existentes. Así no hay
  -- dos reglas distintas que puedan desincronizarse.
  if not exists (
    select 1
    from public.get_available_slots(
      p_service_id,
      (p_starts_at at time zone v_timezone)::date,
      1
    ) as slot
    where slot.starts_at = p_starts_at
  ) then
    raise exception 'La hora elegida ya no está disponible';
  end if;

  begin
    insert into public.appointments (
      client_id,
      salon_id,
      service_id,
      starts_at,
      status,
      notes
    )
    values (
      v_uid,
      v_service.salon_id,
      v_service.id,
      p_starts_at,
      'pending',
      nullif(btrim(coalesce(p_notes, '')), '')
    )
    returning * into v_appointment;
  exception
    when exclusion_violation then
      -- Carrera entre dos personas que confirman el mismo hueco casi a la vez.
      raise exception 'Otra persona acaba de reservar esa hora. Elige otra.';
  end;

  return v_appointment;
end;
$$;

comment on function public.book_appointment(uuid, timestamptz, text) is
  'Crea una cita pendiente validando la disponibilidad en el servidor.';

-- -----------------------------------------------------------------------------
-- Permisos
-- -----------------------------------------------------------------------------
-- Solo usuarios con sesión pueden consultar huecos y reservar. Las funciones
-- se ejecutan con la identidad del usuario (`security invoker` en la reserva),
-- así que las políticas RLS de `appointments` siguen aplicándose.
revoke all on function public.get_available_slots(uuid, date, integer) from public;
grant execute on function public.get_available_slots(uuid, date, integer) to authenticated;

revoke all on function public.book_appointment(uuid, timestamptz, text) from public;
grant execute on function public.book_appointment(uuid, timestamptz, text) to authenticated;
