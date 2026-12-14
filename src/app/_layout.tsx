import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo } from 'react';

import AppTabs from '@/components/app-tabs';
import { AuthGate, SessionLoading } from '@/components/auth/auth-gate';
import { Colors, type ThemeMode } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/providers/auth-provider';

// Mantenemos la pantalla de inicio nativa hasta que el árbol de React esté montado.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme();
  const mode: ThemeMode = scheme === 'dark' ? 'dark' : 'light';
  const colors = Colors[mode];

  // Tema de React Navigation derivado de nuestra paleta:
  // así las cabeceras, fondos y transiciones usan los mismos colores que la app.
  const navigationTheme = useMemo(() => {
    const base = mode === 'dark' ? DarkTheme : DefaultTheme;

    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.brand,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
        notification: colors.brand,
      },
    };
  }, [mode, colors]);

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={navigationTheme}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

/**
 * Decide qué se ve al abrir la app:
 *
 * - mientras se recupera la sesión → indicador de carga,
 * - sin sesión → pantalla de acceso (lo primero),
 * - con sesión → pestañas de la app (Inicio, Servicios, Cuenta).
 *
 * Al cerrar sesión se vuelve automáticamente a la pantalla de acceso.
 */
function RootNavigator() {
  const { session, initializing } = useAuth();

  if (initializing) {
    return <SessionLoading />;
  }

  if (!session) {
    return <AuthGate />;
  }

  return <AppTabs />;
}
