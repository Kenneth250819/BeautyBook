import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, FontFamilies, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/providers/auth-provider';

/**
 * Menú web editorial: fondo negro, logo serif, enlaces centrados, reserva a la derecha.
 * Mantiene las mismas rutas.
 */
export default function AppTabs() {
  const { isAdmin } = useAuth();

  return (
    <Tabs>
      <View style={styles.barOuter}>
        <View style={styles.bar}>
          <Pressable onPress={() => router.push('/')} style={styles.logoWrap} accessibilityRole="link">
            <ThemedText style={styles.logo}>BEAUTYBOOK</ThemedText>
          </Pressable>

          <TabList style={styles.links}>
            <TabTrigger name="index" href="/" asChild>
              <WebTabButton>Inicio</WebTabButton>
            </TabTrigger>
            <TabTrigger name="servicios" href="/servicios" asChild>
              <WebTabButton>Servicios</WebTabButton>
            </TabTrigger>
            <TabTrigger name="galeria" href="/galeria" asChild>
              <WebTabButton>Galería</WebTabButton>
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

          <View style={styles.ctaWrap}>
            <Pressable
              onPress={() => router.push('/reservar')}
              style={({ hovered, pressed }) => [
                styles.reserveBtn,
                (hovered || pressed) && styles.reserveBtnHover,
              ]}
              accessibilityRole="button">
              <ThemedText style={styles.reserveBtnText}>RESERVAR ↗</ThemedText>
            </Pressable>
          </View>
        </View>
      </View>

      <TabSlot style={styles.slot} />
    </Tabs>
  );
}

type WebTabButtonProps = Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { hidden?: boolean };

function WebTabButton({ children, isFocused, hidden, style, ...props }: WebTabButtonProps) {
  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      aria-selected={isFocused}
      style={(state) => [
        styles.tab,
        hidden ? styles.hidden : null,
        typeof style === 'function' ? style(state) : style,
      ]}>
      {({ hovered, pressed }) => (
        <ThemedText
          style={[
            styles.tabText,
            (isFocused || hovered || pressed) && styles.tabTextActive,
          ]}>
          {children}
        </ThemedText>
      )}
    </Pressable>
  );
}

const INK = '#141414';
const CREAM = '#F3E3D3';
const ROSE = '#B76E79';
const LINE = 'rgba(243, 227, 211, 0.2)';

const styles = StyleSheet.create({
  barOuter: {
    width: '100%',
    backgroundColor: INK,
    borderBottomWidth: BorderWidth.hairline,
    borderBottomColor: LINE,
  },
  bar: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  logoWrap: {
    minWidth: 180,
  },
  logo: {
    fontFamily: FontFamilies.heading,
    fontSize: 26,
    lineHeight: 30,
    color: CREAM,
    letterSpacing: 4,
    textTransform: 'uppercase',
    fontWeight: '300',
  },
  links: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xl,
    flex: 1,
    flexWrap: 'wrap',
  },
  tab: {
    paddingVertical: Spacing.sm,
    backgroundColor: 'transparent',
  },
  tabText: {
    fontFamily: FontFamilies.body,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(243, 227, 211, 0.72)',
    letterSpacing: 0.2,
  },
  tabTextActive: {
    color: CREAM,
  },
  ctaWrap: {
    minWidth: 180,
    alignItems: 'flex-end',
  },
  reserveBtn: {
    backgroundColor: ROSE,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 14,
    minHeight: 46,
    justifyContent: 'center',
  },
  reserveBtnHover: {
    backgroundColor: '#A8626D',
  },
  reserveBtnText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 1.6,
    color: INK,
    textTransform: 'uppercase',
  },
  slot: {
    flexShrink: 1,
    minHeight: 0,
  },
  hidden: {
    display: 'none',
  },
});
