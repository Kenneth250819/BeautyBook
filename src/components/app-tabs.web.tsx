import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';

/**
 * Navegación superior para la versión web.
 *
 * La pestaña Admin solo se muestra a administradores. Las acciones de admin
 * están protegidas por RLS en Supabase (no basta con ocultar botones).
 */
export default function AppTabs() {
  const theme = useTheme();
  const { isAdmin } = useAuth();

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
        <TabTrigger name="galeria" href="/galeria" asChild>
          <WebTabButton>Galería</WebTabButton>
        </TabTrigger>
        <TabTrigger name="reservar" href="/reservar" asChild>
          <WebTabButton>Reservar</WebTabButton>
        </TabTrigger>
        <TabTrigger name="mis-citas" href="/mis-citas" asChild>
          <WebTabButton>Mis citas</WebTabButton>
        </TabTrigger>
        <TabTrigger name="admin" href="/admin" asChild>
          <WebTabButton hidden={!isAdmin}>Admin</WebTabButton>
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
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { hidden?: boolean };

function WebTabButton({ children, isFocused, hidden, style, ...props }: WebTabButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      style={(state) => [
        styles.tab,
        {
          backgroundColor: isFocused
            ? theme.brandSoft
            : state.pressed
              ? theme.backgroundElement
              : 'transparent',
          borderColor: isFocused ? theme.border : 'transparent',
        },
        hidden ? styles.hidden : null,
        typeof style === 'function' ? style(state) : style,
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
  hidden: {
    display: 'none',
  },
});
