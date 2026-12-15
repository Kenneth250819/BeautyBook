import { router , useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';

import { StickyReserveCta, STICKY_CTA_SPACE } from '@/components/sticky-reserve-cta';
import { ThemedText } from '@/components/themed-text';
import { AppHeader, Badge, Button, Card, Notice, Screen } from '@/components/ui';
import { BorderWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fetchPublishedGallery, type GalleryItem } from '@/lib/gallery';

type Filter = 'Todos' | string;

export default function GalleryScreen() {
  const theme = useTheme();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('Todos');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchPublishedGallery();
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setItems(res.items);
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const it of items) set.add(it.serviceCategory);
    return ['Todos', ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(
    () => (filter === 'Todos' ? items : items.filter((i) => i.serviceCategory === filter)),
    [items, filter]
  );

  return (
    <View style={styles.root}>
      <Screen contentContainerStyle={styles.content}>
        <AppHeader eyebrow="Inspiración" title="Galería" />

        <View style={styles.intro}>
          <ThemedText type="body" themeColor="textSecondary" style={styles.lead}>
            Descubre trabajos reales del salón. Elige un look y reserva el servicio que más te guste.
          </ThemedText>
        </View>

        <View style={styles.filters}>
          {categories.map((cat) => {
            const active = cat === filter;
            return (
              <Pressable
                key={cat}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(cat)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.brand : theme.surface,
                    borderColor: active ? theme.brand : theme.border,
                  },
                ]}>
                <ThemedText type="small" themeColor={active ? 'onBrand' : 'textSecondary'}>
                  {cat}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        {loading ? (
          <View style={styles.status}>
            <ActivityIndicator color={theme.brand} />
            <ThemedText type="small" themeColor="textSecondary">Cargando galería…</ThemedText>
          </View>
        ) : null}

        {error ? (
          <View style={styles.status}>
            <Notice tone="danger">{error}</Notice>
            <Button label="Reintentar" variant="secondary" size="sm" onPress={load} />
          </View>
        ) : null}

        {!loading && !error && filtered.length === 0 ? (
          <Notice tone="info">
            {items.length === 0
              ? 'Aún no hay fotos publicadas. Pronto compartiremos nuestros trabajos.'
              : 'No hay trabajos en esta categoría por ahora.'}
          </Notice>
        ) : null}

        <View style={styles.grid}>
          {filtered.map((item) => (
            <Card key={item.id} padded={false} style={styles.card}>
              <Image source={{ uri: item.imageUrl }} style={styles.image} resizeMode="cover" />
              <View style={styles.cardBody}>
                <View style={styles.cardMeta}>
                  <Badge label={item.serviceCategory} tone="neutral" />
                  <ThemedText type="smallBold" style={styles.serviceName} numberOfLines={1}>
                    {item.serviceName}
                  </ThemedText>
                </View>
                {item.caption ? (
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                    {item.caption}
                  </ThemedText>
                ) : null}
                <Button
                  label="Quiero este look"
                  size="sm"
                  onPress={() => router.push({ pathname: '/reservar', params: { servicio: item.serviceId } })}
                  style={styles.lookButton}
                />
              </View>
            </Card>
          ))}
        </View>

        <ThemedText type="caption" themeColor="textMuted" style={styles.note}>
          Fotos publicadas con consentimiento de la clienta.
        </ThemedText>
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
  filters: { marginTop: Spacing.lg, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
  },
  status: { marginTop: Spacing.xl, gap: Spacing.md, alignItems: 'flex-start' },
  grid: { marginTop: Spacing.xl, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.lg },
  card: { flexBasis: 300, flexGrow: 1, maxWidth: 520, overflow: 'hidden' },
  image: { width: '100%', height: 280, backgroundColor: '#eee' },
  cardBody: { padding: Spacing.lg, gap: Spacing.sm },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  serviceName: { flex: 1 },
  lookButton: { alignSelf: 'flex-start', marginTop: Spacing.xs },
  note: { marginTop: Spacing.xl },
});
