import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthPanel } from '@/components/auth/auth-panel';
import { ThemedText } from '@/components/themed-text';
import { AppHeader, Badge, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Pantalla de entrada de la app.
 *
 * Se muestra mientras no hay sesión, antes de cualquier pantalla principal.
 * Al iniciar sesión, el layout raíz la sustituye automáticamente por las
 * pestañas de la aplicación.
 */
export function AuthGate() {
  return (
    <Screen>
      <AppHeader eyebrow="Bienvenida" title="BeautyBook" />

      <View style={styles.hero}>
        <Badge label="Reservas en línea" tone="neutral" />

        <ThemedText type="display">Tu belleza,{'\n'}a tu tiempo.</ThemedText>

        <ThemedText themeColor="textSecondary">
          Inicia sesión o crea tu cuenta para reservar tu cita, consultar tus reservas y guardar tus
          datos.
        </ThemedText>
      </View>

      <AuthPanel />
    </Screen>
  );
}

/**
 * Pantalla breve mientras se recupera la sesión guardada.
 *
 * Evita que aparezca el formulario de acceso durante un instante a quien ya
 * tenía la sesión iniciada.
 */
export function SessionLoading() {
  const theme = useTheme();

  return (
    <View style={[styles.loading, { backgroundColor: theme.background }]}>
      <ActivityIndicator color={theme.brand} />
      <ThemedText type="small" themeColor="textSecondary">
        Cargando…
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginTop: Spacing.xxl,
    gap: Spacing.lg,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
});
