import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

import { supabase } from '@/lib/supabase';
import { translateAuthError } from '@/utils/auth-errors';

/** Rol del usuario según la tabla `profiles`. */
export type ProfileRole = 'client' | 'admin';

/** Fila de `public.profiles` que usa la app. */
export type Profile = {
  id: string;
  full_name: string;
  phone: string | null;
  role: ProfileRole;
  created_at: string;
};

type AuthResult = {
  /** Mensaje en español listo para mostrar. */
  error?: string;
  /** El registro se hizo, pero Supabase pide confirmar el correo. */
  needsConfirmation?: boolean;
};

type SignUpInput = {
  email: string;
  password: string;
  fullName: string;
};

type ProfileInput = {
  fullName: string;
  phone: string;
};

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  /** `true` mientras se recupera la sesión guardada al abrir la app. */
  initializing: boolean;
  profileLoading: boolean;
  /** `true` cuando el usuario llegó desde un enlace de recuperación. */
  passwordRecovery: boolean;
  /** Problema al abrir un enlace de correo (caducado, inválido...). */
  linkError: string | null;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: SignUpInput) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  updatePassword: (password: string) => Promise<AuthResult>;
  updateProfile: (input: ProfileInput) => Promise<AuthResult>;
  clearPasswordRecovery: () => void;
  clearLinkError: () => void;
  refreshProfile: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * URL a la que Supabase devuelve al usuario tras un correo de confirmación o
 * recuperación.
 *
 * - Web: la misma página `/cuenta` del servidor actual.
 * - Móvil: el esquema de la app (`beautybook://cuenta`).
 *
 * Estas URLs deben estar permitidas en Supabase:
 * Authentication → URL Configuration → Redirect URLs.
 */
function getRedirectUrl() {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return undefined;
    return `${window.location.origin}/cuenta`;
  }

  return Linking.createURL('/cuenta');
}

/**
 * Extrae los parámetros de un enlace de Supabase.
 *
 * Con el flujo "implicit" (el que usa la app), los tokens vienen después del
 * `#`: `beautybook://cuenta#access_token=...&refresh_token=...&type=recovery`.
 * También aceptamos parámetros de error (`error_description`).
 */
function readLinkParams(url: string) {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');
  const raw =
    hashIndex >= 0
      ? url.slice(hashIndex + 1)
      : queryIndex >= 0
        ? url.slice(queryIndex + 1)
        : '';

  const params: Record<string, string> = {};

  for (const pair of raw.split('&')) {
    if (!pair) continue;

    const separator = pair.indexOf('=');
    const rawKey = separator >= 0 ? pair.slice(0, separator) : pair;
    const rawValue = separator >= 0 ? pair.slice(separator + 1) : '';

    params[decodeURIComponent(rawKey)] = decodeURIComponent(rawValue.replace(/\+/g, ' '));
  }

  return params;
}

/**
 * Proveedor global de autenticación.
 *
 * Mantiene una única sesión de Supabase para toda la app y expone:
 * - el usuario y su perfil (con rol),
 * - las acciones de registro, acceso, salida, recuperación y perfil,
 * - el estado de los enlaces que llegan por correo (web y móvil).
 *
 * Se monta una sola vez en `src/app/_layout.tsx`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profileState, setProfileState] = useState<{
    userId: string;
    profile: Profile | null;
  } | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [profileVersion, setProfileVersion] = useState(0);

  const userId = session?.user.id ?? null;

  // El perfil se deriva del usuario actual: si cambia la cuenta, no se muestra
  // ni un instante el perfil anterior.
  const profile = userId && profileState?.userId === userId ? profileState.profile : null;
  const profileLoading = Boolean(userId) && profileState?.userId !== userId;

  // 1. Sesión guardada + cambios futuros (acceso, salida, refresco de token).
  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;

        if (error) {
          setLinkError(translateAuthError(error.message));
        }

        setSession(data.session);
        setInitializing(false);
      })
      .catch(() => {
        if (!active) return;
        setInitializing(false);
      });

    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setInitializing(false);

      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
      }

      if (event === 'SIGNED_OUT') {
        setPasswordRecovery(false);
      }
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // 2. Enlaces que abren la app (confirmación de correo o nueva contraseña).
  //    En web lo resuelve Supabase (`detectSessionInUrl`); en móvil lo hacemos
  //    a mano porque el sistema entrega la URL a Expo.
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const handleUrl = async (url: string | null) => {
      if (!url) return;

      const params = readLinkParams(url);
      const { access_token: accessToken, refresh_token: refreshToken, type } = params;

      if (params.error_description || params.error_code) {
        setLinkError(
          'El enlace ha caducado o no es válido. Solicita uno nuevo desde la pantalla de acceso.'
        );
        return;
      }

      if (!accessToken || !refreshToken) return;

      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });

      if (error) {
        setLinkError(
          'El enlace ha caducado o no es válido. Solicita uno nuevo desde la pantalla de acceso.'
        );
        return;
      }

      setLinkError(null);

      if (type === 'recovery') {
        setPasswordRecovery(true);
      }
    };

    // Enlace que abrió la app desde cero.
    Linking.getInitialURL().then(handleUrl);

    // Enlaces recibidos con la app ya abierta.
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleUrl(url);
    });

    return () => subscription.remove();
  }, []);

  // 3. Perfil y rol del usuario con sesión.
  useEffect(() => {
    if (!userId) return;

    let active = true;

    supabase
      .from('profiles')
      .select('id, full_name, phone, role, created_at')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;

        if (error) {
          setProfileState({ userId, profile: null });
          setLinkError(translateAuthError(error.message, 'No se pudo cargar tu perfil.'));
          return;
        }

        const row = data as {
          id: string;
          full_name: string | null;
          phone: string | null;
          role: string;
          created_at: string;
        } | null;

        setProfileState({
          userId,
          profile: row
            ? {
                id: row.id,
                full_name: row.full_name ?? '',
                phone: row.phone ?? null,
                role: row.role === 'admin' ? 'admin' : 'client',
                created_at: row.created_at,
              }
            : null,
        });
      });

    return () => {
      active = false;
    };
  }, [userId, profileVersion]);

  const refreshProfile = useCallback(() => {
    setProfileVersion((version) => version + 1);
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      return { error: translateAuthError(error.message) };
    }

    setLinkError(null);
    return {};
  }, []);

  const signUp = useCallback(async (input: SignUpInput): Promise<AuthResult> => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: { full_name: input.fullName.trim() },
        emailRedirectTo: getRedirectUrl(),
      },
    });

    if (error) {
      return { error: translateAuthError(error.message) };
    }

    setLinkError(null);

    // Con "Confirm email" activado, Supabase no devuelve sesión todavía.
    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async (): Promise<AuthResult> => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      return { error: translateAuthError(error.message) };
    }

    return {};
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getRedirectUrl(),
    });

    if (error) {
      return { error: translateAuthError(error.message) };
    }

    return {};
  }, []);

  const updatePassword = useCallback(async (password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      return { error: translateAuthError(error.message) };
    }

    setPasswordRecovery(false);
    return {};
  }, []);

  const updateProfile = useCallback(
    async (input: ProfileInput): Promise<AuthResult> => {
      if (!userId) {
        return { error: 'Tu sesión ha caducado. Vuelve a iniciar sesión.' };
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: input.fullName.trim(),
          phone: input.phone.trim() || null,
        })
        .eq('id', userId);

      if (error) {
        return { error: translateAuthError(error.message, 'No se pudo guardar tu perfil.') };
      }

      setProfileVersion((version) => version + 1);
      return {};
    },
    [userId]
  );

  const clearPasswordRecovery = useCallback(() => setPasswordRecovery(false), []);
  const clearLinkError = useCallback(() => setLinkError(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      initializing,
      profileLoading,
      passwordRecovery,
      linkError,
      isAdmin: profile?.role === 'admin',
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      clearPasswordRecovery,
      clearLinkError,
      refreshProfile,
    }),
    [
      session,
      profile,
      initializing,
      profileLoading,
      passwordRecovery,
      linkError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
      updateProfile,
      clearPasswordRecovery,
      clearLinkError,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Acceso al contexto de autenticación. */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  }

  return context;
}
