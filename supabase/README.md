# Base de datos de BeautyBook

Todo lo de esta carpeta es **SQL para tu proyecto de Supabase**. No se ejecuta
desde la app: sirve para crear y mantener la base de datos.

```
supabase/
└── migrations/
    ├── 20261213000000_initial_schema.sql       ← esquema completo (Etapa 4)
    └── 20261213120000_booking_functions.sql    ← disponibilidad y reservas (Etapa 6)
```

## 1. Crear el esquema

1. Abre tu proyecto en <https://supabase.com/dashboard>.
2. Entra en **SQL Editor** → **New query**.
3. Copia el contenido completo de
   `supabase/migrations/20261213000000_initial_schema.sql`.
4. Pulsa **Run**.
5. Debe terminar con `Success. No rows returned`.

Después, en una consulta nueva, ejecuta
`supabase/migrations/20261213120000_booking_functions.sql` **en ese orden**.
Ese segundo archivo añade las funciones que calculan la disponibilidad y crean
las citas. No borra nada: solo crea o reemplaza funciones.

Ambos archivos son idempotentes: si algo falla y los vuelves a ejecutar, no
duplican filas ni rompen lo que ya existe.

### Qué crea

| Tabla | Para qué |
|---|---|
| `salons` | Datos del salón (nombre, dirección, teléfono, zona horaria). |
| `profiles` | Perfil de cada usuario de Auth + su rol (`client` / `admin`). |
| `services` | Catálogo: nombre, categoría, descripción, precio, duración, imagen. |
| `business_hours` | Horario semanal de atención (con descanso opcional). |
| `schedule_blocks` | Días libres, vacaciones y bloqueos puntuales. |
| `appointments` | Citas: cliente, servicio, inicio, fin, estado y observaciones. |

Además:

- **Roles** con el tipo `app_role` (`client`, `admin`).
- **Estados de cita** con `appointment_status` (`pending`, `confirmed`,
  `cancelled`, `completed`, `no_show`).
- **Restricción anti-solapamiento**: dos citas activas del mismo salón no
  pueden compartir horario, aunque la app tenga un error.
- **Cálculo automático de la duración**: `ends_at` se obtiene de
  `services.duration_minutes`; el cliente no puede falsearla.
- **Perfil automático** al registrarse un usuario (lo usará la Etapa 5).
- **Datos iniciales**: el salón BeautyBook, sus 6 servicios y el horario
  provisional (lunes a sábado, 9:00–18:00; domingo cerrado).

### Funciones de reservas (Etapa 6)

| Función | Para qué |
|---|---|
| `get_available_slots(service_id, from, days)` | Devuelve los huecos libres de un servicio respetando horario, descanso, bloqueos y citas existentes. |
| `book_appointment(service_id, starts_at, notes)` | Crea la cita pendiente después de volver a validar el hueco en el servidor. |

`get_available_slots` trabaja en la zona horaria del salón
(`America/Costa_Rica`), no en la del teléfono. Devuelve todos los días del
rango, con `starts_at` nulo cuando el día está cerrado o completo.

`book_appointment` se ejecuta con la identidad del usuario, así que las reglas
RLS de `appointments` siguen aplicándose. Si dos personas confirman la misma
hora a la vez, la restricción `appointments_no_overlap` rechaza la segunda.

### Seguridad (RLS)

RLS está activado en todas las tablas. Resumen de lo que puede hacer cada rol:

| Tabla | `anon` (sin sesión) | `authenticated` | `admin` |
|---|---|---|---|
| `salons` | leer | leer | todo |
| `services` | leer activos | leer activos | todo |
| `business_hours` | leer | leer | todo |
| `schedule_blocks` | leer | leer | todo |
| `profiles` | — | ver/editar el suyo (no el rol) | ver todos |
| `appointments` | — | crear y ver las suyas; cancelar | todo |

Las claves públicas (`publishable`/`anon`) solo pueden hacer lo que permitan
estas políticas. **Nunca** uses en la app una `service_role`/secret key: esa
clave se salta RLS.

## 2. Comprobar que quedó bien

En el **SQL Editor**:

```sql
-- Tablas creadas
select table_name
from information_schema.tables
where table_schema = 'public'
order by table_name;

-- RLS activo en todas
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relkind = 'r'
order by relname;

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

Fuera de la base (REST API), con la clave pública:

```bash
curl "https://TU_PROYECTO.supabase.co/rest/v1/services?select=name,price&order=sort_order" \
  -H "apikey: TU_CLAVE_PUBLICA"
```

Debe devolver los 6 servicios. Si responde `permission denied`, faltan los
`GRANT`; si responde `[]`, faltan políticas. Ambos ya vienen en el archivo.

> Supabase cachea el esquema unos segundos. Si una tabla recién creada da
> "Could not find the table … in the schema cache", repite la consulta.

## 3. Conectar la app

1. Copia `.env.example` a `.env.local`.
2. En Supabase: **Project Settings → API Keys**.
3. Pega la **Project URL** en `EXPO_PUBLIC_SUPABASE_URL`.
4. Pega la **Publishable key** (o la **anon key** en proyectos antiguos) en
   `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. También se acepta el nombre corto
   `EXPO_PUBLIC_SUPABASE_KEY` que muestra el panel **Connect**.
5. Reinicia el servidor de Expo (`Ctrl + C` y `npx expo start`).

`.env.local` está en `.gitignore`, así que tus claves no se suben al
repositorio. Las dos variables son públicas por diseño; la privacidad la
garantizan las políticas RLS.

## 4. Configurar los enlaces de los correos (Etapa 5)

El registro, la confirmación de correo y la recuperación de contraseña
necesitan que Supabase sepa a dónde devolver al usuario.

En el panel de Supabase:

1. **Authentication → URL Configuration**.
2. **Site URL**: `http://localhost:8081` (mientras desarrollas en local).
3. **Redirect URLs** (añade las dos):
   - `http://localhost:8081/**`
   - `beautybook://**`

`beautybook` es el esquema definido en `app.json` (`"scheme": "beautybook"`).
Cuando publiques la app, añade también la URL real de tu web.

### Confirmación de correo

Por defecto Supabase exige confirmar el correo antes de iniciar sesión. Si
quieres probar el registro sin esperar al correo:

- **Authentication → Sign In / Providers → Email** → desactiva
  **Confirm email** (solo para desarrollo).

Con la confirmación activada, la app avisa de que revise la bandeja de entrada
y el enlace del correo abre `/cuenta` para completar el acceso.

## 5. Convertir un usuario en administrador

Los usuarios nuevos siempre entran como `client`. Para ascender a alguien
(por ejemplo, a la dueña del salón), regístralo primero desde la app y luego
ejecuta en el SQL Editor:

```sql
update public.profiles p
set role = 'admin'
from auth.users u
where u.id = p.id
  and u.email = 'correo@ejemplo.com';
```

## 6. Tipos de TypeScript (más adelante)

Cuando haya Supabase CLI disponible se pueden generar los tipos reales del
esquema:

```bash
npx supabase gen types typescript --project-id TU_PROYECTO > src/lib/database.types.ts
```

Así la app sabrá exactamente qué columnas existen. Se hará al integrar las
consultas, no antes.
