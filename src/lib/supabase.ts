import './supabase-storage';

import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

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

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');

const supabaseKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ??
  // Algunos ejemplos del panel de Supabase usan este nombre más corto.
  process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Falta configurar Supabase. Copia .env.example a .env.local y rellena ' +
      'EXPO_PUBLIC_SUPABASE_URL y la clave pública ' +
      '(EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY; también se aceptan ' +
      'EXPO_PUBLIC_SUPABASE_ANON_KEY y EXPO_PUBLIC_SUPABASE_KEY).'
  );
}

/**
 * Al generar la versión web, Expo renderiza las pantallas en el servidor,
 * donde no existe `localStorage`. En ese caso usamos memoria temporal; en el
 * navegador y en el móvil se usa el almacenamiento real.
 */
const memoryStorage = new Map<string, string>();

const authStorage = {
  getItem(key: string) {
    if (typeof localStorage === 'undefined') {
      return memoryStorage.get(key) ?? null;
    }
    return localStorage.getItem(key);
  },
  setItem(key: string, value: string) {
    if (typeof localStorage === 'undefined') {
      memoryStorage.set(key, value);
      return;
    }
    localStorage.setItem(key, value);
  },
  removeItem(key: string) {
    if (typeof localStorage === 'undefined') {
      memoryStorage.delete(key);
      return;
    }
    localStorage.removeItem(key);
  },
};

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    storage: authStorage,
    autoRefreshToken: true,
    persistSession: true,
    // En web, Supabase lee el enlace de recuperación de la URL.
    // En móvil lo gestionamos a mano (ver `auth-provider.tsx`).
    detectSessionInUrl: Platform.OS === 'web',
  },
});

/**
 * En Android/iOS el refresco automático del token sigue corriendo en segundo
 * plano. Lo pausamos cuando la app no está visible para no gastar batería.
 */
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
