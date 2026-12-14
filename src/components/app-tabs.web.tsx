import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Navegación superior para la versión web.
 *
 * En web no existe una barra de pestañas del sistema, así que usamos las
 * pestañas "headless" de Expo Router (`expo-router/ui`) y dibujamos una
 * barra propia con la identidad de BeautyBook.
 *
 * Importante: los `TabTrigger` deben ser hijos DIRECTOS de `TabList`;
 * si se envuelven en otras `View`, Expo Router no los registra como rutas.
 */
export default function AppTabs() {
  const theme = useTheme();

  return (
    <Tabs>
      <TabList
        style={[
          styles.bar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}>
        <TabTrigger name="index" href="/" asChild>
          <WebTabButton>Inicio</WebTabButton>
        </TabTrigger>
        <TabTrigger name="servicios" href="/servicios" asChild>
          <WebTabButton>Servicios</WebTabButton>
        </TabTrigger>
        <TabTrigger name="reservar" href="/reservar" asChild>
          <WebTabButton>Reservar</WebTabButton>
        </TabTrigger>
        <TabTrigger name="mis-citas" href="/mis-citas" asChild>
          <WebTabButton>Mis citas</WebTabButton>
        </TabTrigger>
        <TabTrigger name="cuenta" href="/cuenta" asChild>
          <WebTabButton>Cuenta</WebTabButton>
        </TabTrigger>
      </TabList>

      <TabSlot style={styles.slot} />
    </Tabs>
  );
}

type WebTabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'>;

function WebTabButton({ children, isFocused, ...props }: WebTabButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      style={({ pressed }) => [
        styles.tab,
        {
          backgroundColor: isFocused
            ? theme.brandSoft
            : pressed
              ? theme.backgroundElement
              : 'transparent',
          borderColor: isFocused ? theme.border : 'transparent',
        },
      ]}>
      <ThemedText
        type={isFocused ? 'smallBold' : 'small'}
        themeColor={isFocused ? 'brand' : 'textSecondary'}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    borderBottomWidth: BorderWidth.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  slot: {
    // `TabSlot` crea su contenedor con `flexShrink: 0`. Dentro de una columna con
    // la barra arriba, eso lo hace crecer hasta la altura del contenido y la
    // página queda recortada (no se puede hacer scroll). Dejándolo encoger, el
    // ScrollView de cada pantalla recibe la altura disponible y desplaza.
    flexShrink: 1,
    minHeight: 0,
  },
  tab: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    borderCurve: 'continuous',
  },
});
