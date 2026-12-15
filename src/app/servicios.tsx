import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ServiceCard } from '@/components/service-card';
import { ThemedText } from '@/components/themed-text';
import { AppHeader, Button, Notice, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { Service } from '@/data/services';
import { useTheme } from '@/hooks/use-theme';
import { fetchServices } from '@/lib/services';
import { StickyReserveCta, STICKY_CTA_SPACE } from '@/components/sticky-reserve-cta';

export default function ServicesScreen() {
  const theme = useTheme();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await fetchServices();

    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setServices(result.services);
  }, []);

  useEffect(() => {
    let active = true;

    fetchServices()
      .then((result) => {
        if (!active) return;
        setLoading(false);
        if (result.error) {
          setError(result.error);
          return;
        }
        setServices(result.services);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        setError('No se pudieron cargar los servicios. Inténtalo de nuevo.');
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <View style={styles.root}>
      <Screen contentContainerStyle={styles.content}>
        <AppHeader eyebrow="Catálogo" title="Servicios" />

        <View style={styles.intro}>
          <ThemedText type="body" themeColor="textSecondary" style={styles.lead}>
            Consulta el precio y la duración estimada de cada servicio antes de reservar. Los horarios
            disponibles se calculan con el horario real del salón.
          </ThemedText>
        </View>

        {loading ? (
          <View style={styles.status}>
            <ActivityIndicator color={theme.brand} />
            <ThemedText type="small" themeColor="textSecondary">
              Cargando servicios…
            </ThemedText>
          </View>
        ) : null}

        {error ? (
          <View style={styles.status}>
            <Notice tone="danger">{error}</Notice>
            <Button label="Reintentar" variant="secondary" size="sm" onPress={loadServices} />
          </View>
        ) : null}

        {!loading && !error && services.length === 0 ? (
          <View style={styles.status}>
            <Notice tone="info">Todavía no hay servicios publicados. Vuelve a intentarlo más tarde.</Notice>
          </View>
        ) : null}

        <View style={styles.grid}>
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              onBook={() => router.push({ pathname: '/reservar', params: { servicio: service.id } })}
              style={styles.card}
            />
          ))}
        </View>
      </Screen>
      <StickyReserveCta />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingBottom: STICKY_CTA_SPACE },
  intro: { marginTop: Spacing.xl, gap: Spacing.md },
  lead: { maxWidth: 560, lineHeight: 26 },
  status: { marginTop: Spacing.xl, gap: Spacing.md, alignItems: 'flex-start' },
  grid: { marginTop: Spacing.xl, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.lg },
  card: { flexBasis: 320, flexGrow: 1 },
});
