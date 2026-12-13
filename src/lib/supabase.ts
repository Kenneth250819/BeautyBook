import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

/**
 * Cliente de Supabase.
 *
 * `expo-sqlite/localStorage/install` (arriba) proporciona el `localStorage`
 * que Supabase usa en Android/iOS para recordar la sesión entre aperturas.
 * En web no hace nada: el navegador ya tiene `localStorage`.
 *
 * Las dos variables son PÚBLICAS: viajan dentro de la app y cualquiera puede
 * verlas. La seguridad real la dan las políticas RLS del archivo
 * `supabase/migrations/..._initial_schema.sql`.
 *
 * Nunca pongas aquí la contraseña de la base de datos ni una `service_role`
 * / secret key: esas claves se saltan RLS por completo.
 */

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;

const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Falta configurar Supabase. Copia .env.example a .env.local y rellena ' +
      'EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ' +
      '(o EXPO_PUBLIC_SUPABASE_ANON_KEY en proyectos antiguos).'
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/**
 * En Android/iOS el refresco automático del token sigue corriendo en segundo
 * plano. Lo pausamos cuando la app no está visible para no gastar batería.
 */
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
