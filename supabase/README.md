# Base de datos de BeautyBook

Todo lo de esta carpeta es **SQL para tu proyecto de Supabase**. No se ejecuta
desde la app: sirve para crear y mantener la base de datos.

```
supabase/
└── migrations/
    ├── 20261213000000_initial_schema.sql              ← esquema completo (Etapa 4)
    ├── 20261213120000_booking_functions.sql           ← disponibilidad y reservas (Etapa 6)
    └── 20261213130000_appointment_change_request.sql  ← solicitud de cambio de cita (Etapa 7)
```

## 1. Crear el esquema

1. Abre tu proyecto en <https://supabase.com/dashboard>.
2. Entra en **SQL Editor** → **New query**.
3. Copia el contenido completo de
   `supabase/migrations/20261213000000_initial_schema.sql`.
4. Pulsa **Run**.
5. Debe terminar con `Success. No rows returned`.

Después, en consultas nuevas, ejecuta estos archivos **en este orden**:
- `supabase/migrations/20261213120000_booking_functions.sql` (disponibilidad y reservas).
- `supabase/migrations/20261213130000_appointment_change_request.sql` (permite pedir cambio de cita desde "Mis citas").

No borran nada: solo crean o reemplazan funciones. Son idempotentes: si algo falla y los vuelves a ejecutar, no duplican filas ni rompen lo que ya existe.

## 2. Crear el archivo local de entorno

En la raíz del proyecto:

```bash
cp .env.example .env.local
```

Luego rellena en `.env.local`:

- `EXPO_PUBLIC_SUPABASE_URL`: la URL de tu proyecto.
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: la clave pública/publishable (también se aceptan `EXPO_PUBLIC_SUPABASE_ANON_KEY` o `EXPO_PUBLIC_SUPABASE_KEY`).

Dónde encontrarlas: en el dashboard, **Project Settings** → **Data API** (URL) y **API Keys** / **Connect** (clave publishable/anon).

> No uses `service_role` ni la clave secreta en la app. Esa clave se salta RLS.

## 2.1 Configurar autenticación (Etapa 5)

En el dashboard de Supabase, entra en **Authentication**:

1. **URL Configuration**
   - **Site URL**: `http://localhost:8081` (desarrollo web).
   - **Redirect URLs**: añade `http://localhost:8081/**` y `beautybook://**`.
2. **Sign In / Providers → Email**
   - Para probar registro sin esperar correo: desactiva temporalmente **Confirm email**.
   - Para probar recuperación de contraseña: actívala y usa un correo real.

Los enlaces de recuperación abren `beautybook://cuenta` en la app móvil.

## 3. Verificar desde la app

```bash
npx expo start
```

La app ya tiene el cliente listo en `src/lib/supabase.ts`. Más adelante lo
usaremos para leer servicios reales y guardar citas.

## 4. Verificar en Supabase

En el **Table Editor** deberías ver las tablas:

- `salons`
- `profiles`
- `services`
- `business_hours`
- `schedule_blocks`
- `appointments`

También puedes comprobar los datos iniciales en el SQL Editor:

```sql
-- Catálogo inicial
select name, category, price, duration_minutes
from public.services
order by sort_order;

-- Funciones de reservas instaladas (deben aparecer dos filas)
select proname
from pg_proc
where pronamespace = 'public'::regnamespace
  and proname in ('get_available_slots', 'book_appointment')
order by proname;
```

Para ver la disponibilidad de un servicio (sustituye el UUID por uno de tu
tabla `services`; lo puedes obtener con `select id, name from public.services`):

```sql
select day, starts_local, starts_at
from public.get_available_slots(
  (select id from public.services where slug = 'corte'),
  current_date,
  7
)
where starts_at is not null
order by starts_at;
```

## 5. Qué crea el esquema

- **Tipos**: `appointment_status`, `service_category`.
- **Tablas**: salón, perfiles, servicios, horarios, bloqueos y citas.
- **Seguridad**: RLS en todas las tablas y políticas separadas.
- **Integridad**:
  - `profiles.role` solo admite `client` o `admin`.
  - un cliente no puede cambiar su propio rol.
  - `updated_at` se actualiza solo.
  - se crea un perfil automático al registrarse un usuario en Auth.
  - las citas calculan `ends_at` según la duración del servicio.
  - no se permiten citas que terminen antes de empezar.
  - no se permiten citas en el pasado.
  - se bloquean citas sobre servicios inactivos.
  - no se permiten citas solapadas en el mismo salón (excepto las canceladas).
  - un cliente solo puede cancelar sus citas (no moverlas ni editarlas).

## 6. Datos iniciales (semilla)

Incluye:

- 1 salón: **BeautyBook**.
- 6 servicios: Tintes, Balayage, Mechas, Corte, Tratamiento capilar, Alisado.
- Horario provisional: lunes a sábado, 9:00–18:00. Domingo cerrado.

Los precios y el horario son provisionales y se podrán editar más adelante.

## 7. Probar la seguridad (recomendado)

En el SQL Editor, con el rol `anon`:

```sql
set local role anon;

-- Debe devolver filas (catálogo público)
select name from public.services;

-- Debe devolver 0 filas (no hay usuario autenticado)
select * from public.appointments;
```

Luego verifica que un usuario autenticado solo ve sus propias citas y que no
puede cambiar su `role` en `profiles`.

## 8. Nota sobre el anti-solapamiento

La regla “no dos citas al mismo tiempo” usa una restricción `EXCLUDE` con
`btree_gist`. El esquema crea la extensión `btree_gist` si no existe. Si tu
proyecto no la permite, el SQL fallará en esa línea: avísame y lo cambio por
una validación equivalente con trigger/función.
