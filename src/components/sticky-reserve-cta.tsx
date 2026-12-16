import { router } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

type Props = {
  label?: string;
  serviceId?: string;
};

/**
 * Botón "Reservar" fijo y siempre visible (Fase 1).
 * Se coloca sobre la barra de pestañas sin tapar contenido (las pantallas dejan espacio inferior).
 */
export function StickyReserveCta({ label = 'Reservar cita', serviceId }: Props) {
  const insets = useSafeAreaInsets();
  const bottom = (Platform.OS === 'web' ? 16 : BottomTabInset + 12) + Math.max(insets.bottom, 0);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <View style={[styles.inner, { backgroundColor: '#F3E3D3' }]}>
        <Button
          label={label}
          onPress={() =>
            router.push(
              serviceId ? { pathname: '/reservar', params: { servicio: serviceId } } : '/reservar'
            )
          }
          fullWidth
          style={styles.button}
        />
      </View>
    </View>
  );
}

export const STICKY_CTA_SPACE = 96;

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: 8,
  },
  button: {
    shadowOpacity: 0.18,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
});
