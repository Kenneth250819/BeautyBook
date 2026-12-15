import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Badge, Button, Card } from '@/components/ui';
import { BorderWidth, FontFamilies, Spacing } from '@/constants/theme';
import type { Service } from '@/data/services';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration, formatPrice } from '@/utils/format';

type ServiceCardProps = {
  service: Service;
  onBook?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function ServiceCard({ service, onBook, style }: ServiceCardProps) {
  const theme = useTheme();

  return (
    <Card padded={false} style={style}>
      {service.imageUrl ? (
        <Image
          source={{ uri: service.imageUrl }}
          style={styles.image}
          resizeMode="cover"
          accessibilityLabel={`Fotografía de ${service.name}`}
        />
      ) : (
        <View
          style={[styles.image, styles.placeholder, { backgroundColor: theme.brandSoft }]}
          accessibilityLabel={`Sin fotografía de ${service.name}`}>
          <ThemedText style={[styles.initial, { color: theme.brand }]}>
            {service.name.charAt(0)}
          </ThemedText>
        </View>
      )}

      <View style={styles.body}>
        <Badge label={service.category} tone="neutral" />

        <ThemedText type="subtitle">{service.name}</ThemedText>

        <ThemedText type="small" themeColor="textSecondary" style={styles.description}>
          {service.description}
        </ThemedText>

        <View style={[styles.meta, { borderTopColor: theme.border }]}>
          <ThemedText type="bodyStrong" themeColor="brand">
            {formatPrice(service.price)}
          </ThemedText>

          <ThemedText type="small" themeColor="textSecondary">
            {formatDuration(service.durationMinutes)}
          </ThemedText>
        </View>

        {onBook ? (
          <Button label="Reservar" size="sm" onPress={onBook} fullWidth style={styles.bookButton} />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  image: {
    width: '100%',
    height: 190,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: FontFamilies.heading,
    fontSize: 60,
    lineHeight: 68,
    fontWeight: '700',
  },
  body: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  description: {
    marginTop: 2,
  },
  meta: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.md,
    borderTopWidth: BorderWidth.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  bookButton: {
    marginTop: Spacing.sm,
  },
});
