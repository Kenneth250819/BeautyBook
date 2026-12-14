-- =============================================================================
-- BeautyBook · Etapa 7 · Solicitud de cambio de cita
-- =============================================================================
-- Permite que la clienta solicite un cambio de fecha u hora sin perder la cita.
-- El administrador verá la solicitud en el panel (Etapa 8).
--
-- Se ajusta la guarda de actualizaciones para permitir SOLO este caso:
--   - la cita es del mismo cliente y sigue pendiente/confirmada,
--   - el estado no cambia,
--   - lo único que cambia es `notes`, con el prefijo "[Cambio solicitado]".
--
-- Todo lo demás sigue bloqueado para el cliente (no puede mover la hora,
-- cambiar el servicio ni tocar citas ajenas).
-- =============================================================================

create or replace function public.guard_appointment_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_notes text := btrim(coalesce(new.notes, ''));
begin
  -- Editor SQL / service key: sin usuario autenticado, sin restricciones.
  if (select auth.uid()) is null or public.is_admin() then
    return new;
  end if;

  if old.status not in ('pending', 'confirmed') then
    raise exception 'Esta cita ya no se puede modificar';
  end if;

  -- Caso 1: cancelar la cita (lo único permitido antes).
  if new.status is distinct from old.status then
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
  end if;

  -- Caso 2: solicitar cambio de fecha/hora (solo cambia la nota).
  if new.status = old.status
     and new.salon_id = old.salon_id
     and new.client_id = old.client_id
     and new.service_id = old.service_id
     and new.starts_at = old.starts_at
     and new.ends_at = old.ends_at
     and new.notes is distinct from old.notes
     and v_notes like '[Cambio solicitado]%'
     and char_length(v_notes) between 20 and 500 then
    new.notes := v_notes;
    return new;
  end if;

  raise exception 'Solo puedes cancelar tu cita o solicitar un cambio';
end;
$$;
