import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthPanel } from '@/components/auth/auth-panel';
import { ProfilePanel } from '@/components/auth/profile-panel';
import { ThemedText } from '@/components/themed-text';
import { AppHeader, Card, Notice, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

/**
 * Pantalla de cuenta.
 *
 * Decide qué mostrar según el estado de Supabase Auth:
 * - recuperando la sesión → indicador de carga,
 * - sin sesión → formulario de acceso/registro/recuperación,
 * - con sesión → perfil del usuario.
 *
 * El cambio es automático: al iniciar o cerrar sesión no hay que navegar a mano.
 */
export default function AccountScreen() {
  const { session, initializing, linkError, clearLinkError } = useAuth();
  const theme = useTheme();

  // Un enlace caducado no debe quedarse como aviso permanente.
  useEffect(() => {
    if (!linkError) return;

    const timer = setTimeout(clearLinkError, 12000);
    return () => clearTimeout(timer);
  }, [linkError, clearLinkError]);

  return (
    <Screen>
      <AppHeader eyebrow="Tu cuenta" title={session ? 'Mi perfil' : 'Acceso'} />

      <View style={styles.content}>
        {linkError ? <Notice tone="danger">{linkError}</Notice> : null}

        {initializing ? (
          <Card variant="soft" style={styles.loading}>
            <ActivityIndicator color={theme.brand} />
            <ThemedText type="small" themeColor="textSecondary">
              Comprobando tu sesión…
            </ThemedText>
          </Card>
        ) : session ? (
          <ProfilePanel />
        ) : (
          <AuthPanel />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    marginTop: Spacing.xl,
    gap: Spacing.md,
  },
  loading: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xxl,
  },
});
