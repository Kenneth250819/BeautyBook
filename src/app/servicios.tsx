import { StyleSheet, View } from 'react-native';

import { ServiceCard } from '@/components/service-card';
import { ThemedText } from '@/components/themed-text';
import { AppHeader, Badge, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { IS_DEMO_DATA, SERVICES } from '@/data/services';

export default function ServicesScreen() {
  return (
    <Screen>
      <AppHeader eyebrow="Catálogo" title="Servicios" />

      <View style={styles.intro}>
        {IS_DEMO_DATA ? <Badge label="Datos de ejemplo" tone="neutral" /> : null}

        <ThemedText themeColor="textSecondary">
          {IS_DEMO_DATA
            ? 'Los servicios, precios y duraciones que ves son de demostración: sirven para construir la pantalla. Pronto llegarán los datos reales del salón junto con las fotografías.'
            : 'Consulta el precio y la duración estimada de cada servicio antes de reservar.'}
        </ThemedText>
      </View>

      <View style={styles.grid}>
        {SERVICES.map((service) => (
          <ServiceCard key={service.id} service={service} style={styles.card} />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginTop: Spacing.xl,
    gap: Spacing.sm,
  },
  grid: {
    marginTop: Spacing.xl,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  card: {
    flexBasis: 300,
    flexGrow: 1,
  },
});
