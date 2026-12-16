import { TabList, TabSlot, TabTrigger, Tabs } from 'expo-router/ui';
import { router, usePathname } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, FontFamilies, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/providers/auth-provider';

type AppRoute = '/' | '/servicios' | '/galeria' | '/mis-citas' | '/admin' | '/cuenta';

/**
 * Menú web editorial: fondo negro, logo serif, enlaces centrados, reserva a la derecha.
 * Mantiene las mismas rutas.
 */
export default function AppTabs() {
  const { isAdmin } = useAuth();
  const pathname = usePathname();

  const active = (href: AppRoute) =>
    href === '/' ? pathname === '/' || pathname === '/index' : pathname === href || pathname.startsWith(href + '/');

  const go = (href: AppRoute) => {
    router.push(href);
  };

  return (
    <Tabs style={styles.tabs}>
      <View style={styles.barOuter}>
        <View style={styles.bar}>
          <Pressable onPress={() => go('/')} style={styles.logoWrap} accessibilityRole="link">
            <ThemedText style={styles.logo}>BEAUTYBOOK</ThemedText>
          </Pressable>

          <View style={styles.links}>
            <NavItem label="Inicio" active={active('/')} onPress={() => go('/')} />
            <NavItem label="Servicios" active={active('/servicios')} onPress={() => go('/servicios')} />
            <NavItem label="Galería" active={active('/galeria')} onPress={() => go('/galeria')} />
            <NavItem label="Mis citas" active={active('/mis-citas')} onPress={() => go('/mis-citas')} />
            {isAdmin ? <NavItem label="Admin" active={active('/admin')} onPress={() => go('/admin')} /> : null}
            <NavItem label="Cuenta" active={active('/cuenta')} onPress={() => go('/cuenta')} />
          </View>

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

      {/* Triggers ocultos: registran las rutas del tab navigator para TabSlot */}
      <TabList style={styles.hiddenList}>
        <TabTrigger name="index" href="/" />
        <TabTrigger name="servicios" href="/servicios" />
        <TabTrigger name="galeria" href="/galeria" />
        <TabTrigger name="mis-citas" href="/mis-citas" />
        <TabTrigger name="admin" href="/admin" />
        <TabTrigger name="cuenta" href="/cuenta" />
      </TabList>

      <TabSlot style={styles.slot} />
    </Tabs>
  );
}

function NavItem({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      style={styles.tab}>
      {({ hovered, pressed }) => (
        <View style={[styles.tabInner, (active || hovered || pressed) && styles.tabInnerActive]}>
          <ThemedText style={[styles.tabText, (active || hovered || pressed) && styles.tabTextActive]}>
            {label}
          </ThemedText>
        </View>
      )}
    </Pressable>
  );
}

const INK = '#141414';
const CREAM = '#F3E3D3';
const ROSE = '#B76E79';
const LINE = 'rgba(243, 227, 211, 0.2)';

const styles = StyleSheet.create({
  tabs: {
    flex: 1,
  },
  barOuter: {
    width: '100%',
    backgroundColor: INK,
    borderBottomWidth: BorderWidth.hairline,
    borderBottomColor: LINE,
    zIndex: 20,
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
    backgroundColor: 'transparent',
  },
  tabInner: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  },
  tabInnerActive: {
    borderBottomColor: ROSE,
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
  hiddenList: {
    position: 'absolute',
    opacity: 0,
    height: 0,
    width: 0,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
  slot: {
    flex: 1,
    minHeight: 0,
  },
});
