import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import {
  Fonts,
  Typography,
  type ThemeColor,
  type TypographyVariant,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Variantes tipográficas disponibles. Los nombres antiguos se mantienen por compatibilidad. */
export type TextType = TypographyVariant | 'default' | 'link' | 'linkPrimary' | 'code';

export type ThemedTextProps = TextProps & {
  type?: TextType;
  themeColor?: ThemeColor;
};

/** Los enlaces usan el color de marca automáticamente. */
const LINK_COLOR: Partial<Record<TextType, ThemeColor>> = {
  link: 'brand',
  linkPrimary: 'brand',
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const colorKey = themeColor ?? LINK_COLOR[type] ?? 'text';

  return <Text style={[styles[type], { color: theme[colorKey] }, style]} {...rest} />;
}

const styles = StyleSheet.create({
  default: Typography.body,
  display: Typography.display,
  title: Typography.title,
  subtitle: Typography.subtitle,
  body: Typography.body,
  bodyStrong: Typography.bodyStrong,
  small: Typography.small,
  smallBold: Typography.smallBold,
  caption: Typography.caption,
  overline: Typography.overline,
  link: Typography.small,
  linkPrimary: Typography.smallBold,
  code: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: Platform.select({ android: '700' }) ?? '500',
  } satisfies TextStyle,
});
