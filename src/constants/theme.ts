import '@/global.css';

import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Sistema de diseño de BeautyBook (rediseño editorial / salón de lujo).
 *
 * Paleta: negro carbón, crema rosado, rosa viejo.
 * Títulos: Cormorant Garamond (ligera). Texto/UI: Manrope.
 * Sin sombras; separación por líneas finas y mucho espacio en blanco.
 */

export const Brand = {
  charcoal: '#141414',
  cream: '#F3E3D3',
  rose: '#B76E79',
  roseHover: '#A8626D',
  onRose: '#141414',
} as const;

const lineOnDark = 'rgba(243, 227, 211, 0.2)';
const lineOnLight = 'rgba(20, 20, 20, 0.2)';

export const Colors = {
  light: {
    text: '#141414',
    textSecondary: 'rgba(20, 20, 20, 0.72)',
    textMuted: 'rgba(20, 20, 20, 0.52)',
    background: '#F3E3D3',
    surface: '#F3E3D3',
    surfaceMuted: '#EBD8C6',
    backgroundElement: '#EBD8C6',
    backgroundSelected: '#E2CFC0',
    border: lineOnLight,
    brand: '#B76E79',
    brandDark: '#A8626D',
    brandSoft: '#E9D4CA',
    onBrand: '#141414',
    success: '#4F7A5A',
    danger: '#A84A4A',
    shadow: '#141414',
    inverseBackground: '#141414',
    inverseText: '#F3E3D3',
    inverseTextMuted: 'rgba(243, 227, 211, 0.72)',
    inverseBorder: lineOnDark,
  },
  dark: {
    text: '#F3E3D3',
    textSecondary: 'rgba(243, 227, 211, 0.78)',
    textMuted: 'rgba(243, 227, 211, 0.56)',
    background: '#141414',
    surface: '#1B1B1B',
    surfaceMuted: '#1B1B1B',
    backgroundElement: '#222222',
    backgroundSelected: '#2A2A2A',
    border: lineOnDark,
    brand: '#B76E79',
    brandDark: '#C98993',
    brandSoft: '#2A1F1E',
    onBrand: '#141414',
    success: '#8BC7A0',
    danger: '#D98A8A',
    shadow: '#000000',
    inverseBackground: '#F3E3D3',
    inverseText: '#141414',
    inverseTextMuted: 'rgba(20, 20, 20, 0.72)',
    inverseBorder: lineOnLight,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type ThemeMode = keyof typeof Colors;

export const FontFamilies = {
  heading: 'CormorantGaramond_300Light',
  headingRegular: 'CormorantGaramond_400Regular',
  headingMedium: 'CormorantGaramond_500Medium',
  headingItalic: 'CormorantGaramond_400Regular_Italic',
  body: 'Manrope_400Regular',
  bodyMedium: 'Manrope_500Medium',
  bodySemiBold: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_600SemiBold',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) as string,
} as const;

export const Typography = {
  display: {
    fontSize: 72,
    lineHeight: 72,
    fontWeight: '300',
    letterSpacing: -1.5,
    fontFamily: FontFamilies.heading,
  },
  title: {
    fontSize: 44,
    lineHeight: 48,
    fontWeight: '300',
    letterSpacing: -0.8,
    fontFamily: FontFamilies.heading,
  },
  subtitle: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '400',
    letterSpacing: -0.2,
    fontFamily: FontFamilies.headingRegular,
  },
  body: {
    fontSize: 16,
    lineHeight: 27,
    fontWeight: '400',
    fontFamily: FontFamilies.body,
  },
  bodyStrong: {
    fontSize: 16,
    lineHeight: 27,
    fontWeight: '600',
    fontFamily: FontFamilies.bodySemiBold,
  },
  small: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '400',
    fontFamily: FontFamilies.body,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '600',
    fontFamily: FontFamilies.bodySemiBold,
  },
  caption: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    fontFamily: FontFamilies.bodyMedium,
  },
  overline: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    letterSpacing: 2.4,
    textTransform: 'uppercase',
    fontFamily: FontFamilies.bodySemiBold,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof Typography;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 72,
} as const;

export const Radius = {
  sm: 0,
  md: 0,
  lg: 0,
  xl: 0,
  pill: 0,
} as const;

export const BorderWidth = {
  hairline: 1,
} as const;

export const Shadows = {
  card: Platform.select<ViewStyle>({
    web: { boxShadow: 'none' } as ViewStyle,
    default: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
  }) as ViewStyle,
  floating: Platform.select<ViewStyle>({
    web: { boxShadow: 'none' } as ViewStyle,
    default: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
  }) as ViewStyle,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'Manrope_400Regular',
    serif: 'CormorantGaramond_300Light',
    rounded: 'Manrope_500Medium',
    mono: 'ui-monospace',
  },
  android: {
    sans: 'Manrope_400Regular',
    serif: 'CormorantGaramond_300Light',
    rounded: 'Manrope_500Medium',
    mono: 'monospace',
  },
  default: {
    sans: 'Manrope_400Regular',
    serif: 'CormorantGaramond_300Light',
    rounded: 'Manrope_500Medium',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-body)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-body)',
    mono: 'var(--font-mono)',
  },
})!;

export const MaxContentWidth = 1280;
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
