import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BorderWidth, FontFamilies, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AppHeaderProps = {
  eyebrow?: string;
  title?: string;
  right?: ReactNode;
  showMark?: boolean;
};

export function AppHeader({
  eyebrow,
  title = 'BeautyBook',
  right,
  showMark = true,
}: AppHeaderProps) {
  const theme = useTheme();

  return (
    <View style={styles.container}>
      {showMark && (
        <View
          style={[
            styles.mark,
            { backgroundColor: theme.brandSoft, borderColor: theme.border },
          ]}>
          <ThemedText style={[styles.markLetter, { color: theme.brand }]}>B</ThemedText>
        </View>
      )}

      <View style={styles.titles}>
        {eyebrow ? (
          <ThemedText type="overline" themeColor="brand">
            {eyebrow}
          </ThemedText>
        ) : null}
        <ThemedText type="title" numberOfLines={1}>
          {title}
        </ThemedText>
      </View>

      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  mark: {
    width: 46,
    height: 46,
    borderRadius: Radius.pill,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markLetter: {
    fontFamily: FontFamilies.heading,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  titles: {
    flex: 1,
    gap: Spacing.xs / 2,
  },
  right: {
    marginLeft: Spacing.sm,
  },
});
