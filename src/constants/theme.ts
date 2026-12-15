import '@/global.css';

import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Sistema de diseño de BeautyBook (Etapa 9B - Fase 1: "Elegante cálido").
 *
 * Paleta: crema, rosa empolvado, terracota y café oscuro.
 * Títulos: Playfair Display. Texto/UI: Inter.
 * Todos los componentes leen tokens de aquí (nunca colores "a mano").
 */

export const Brand = {
  terracotta: '#B85C43',
  terracottaDark: '#9C4A35',
  terracottaSoft: '#F6EAE6',
  roseDust: '#D8B8AE',
  cream: '#FBF6F1',
  coffee: '#3B2A22',
} as const;

export const Colors = {
  light: {
    text: '#3B2A22',
    textSecondary: '#6E5C54',
    textMuted: '#8A7A72',
    background: '#FBF6F1',
    surface: '#FFFDFC',
    surfaceMuted: '#F6EFEB',
    backgroundElement: '#F3EAE5',
    backgroundSelected: '#ECDDD5',
    border: '#E7D9D2',
    brand: '#B85C43',
    brandDark: '#9C4A35',
    brandSoft: '#F6EAE6',
    onBrand: '#FFFFFF',
    success: '#4F7A5A',
    danger: '#B24A4A',
    shadow: '#3B2A22',
  },
  dark: {
    text: '#F6F0EC',
    textSecondary: '#D2C4BC',
    textMuted: '#A99A92',
    background: '#1B1412',
    surface: '#251C19',
    surfaceMuted: '#2E2320',
    backgroundElement: '#332826',
    backgroundSelected: '#3E2E2A',
    border: '#433532',
    brand: '#D88B74',
    brandDark: '#E7A18D',
    brandSoft: '#3C2A26',
    onBrand: '#2A1814',
    success: '#8BC7A0',
    danger: '#E28A8A',
    shadow: '#000000',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;
export type ThemeMode = keyof typeof Colors;

/**
 * Nombres de fuentes cargadas en _layout.tsx (expo-google-fonts).
 * En web, las variables CSS de global.css ofrecen fallback.
 */
export const FontFamilies = {
  heading: 'PlayfairDisplay_700Bold',
  headingSemiBold: 'PlayfairDisplay_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' }) as string,
} as const;

export const Typography = {
  display: { fontSize: 40, lineHeight: 46, fontWeight: '700', letterSpacing: -0.6, fontFamily: FontFamilies.heading },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.3, fontFamily: FontFamilies.heading },
  subtitle: { fontSize: 20, lineHeight: 28, fontWeight: '600', letterSpacing: -0.1, fontFamily: FontFamilies.headingSemiBold },
  body: { fontSize: 16, lineHeight: 25, fontWeight: '400', fontFamily: FontFamilies.body },
  bodyStrong: { fontSize: 16, lineHeight: 25, fontWeight: '600', fontFamily: FontFamilies.bodySemiBold },
  small: { fontSize: 14, lineHeight: 21, fontWeight: '500', fontFamily: FontFamilies.bodyMedium },
  smallBold: { fontSize: 14, lineHeight: 21, fontWeight: '700', fontFamily: FontFamilies.bodyBold },
  caption: { fontSize: 12, lineHeight: 18, fontWeight: '500', fontFamily: FontFamilies.bodyMedium },
  overline: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    fontFamily: FontFamilies.bodyBold,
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
  huge: 64,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const BorderWidth = {
  hairline: 1,
} as const;

export const Shadows = {
  card: Platform.select<ViewStyle>({
    web: { boxShadow: '0 4px 20px rgba(59, 42, 34, 0.06)' },
    default: {
      shadowColor: '#3B2A22',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.07,
      shadowRadius: 16,
      elevation: 2,
    },
  }) as ViewStyle,
  floating: Platform.select<ViewStyle>({
    web: { boxShadow: '0 10px 28px rgba(59, 42, 34, 0.12)' },
    default: {
      shadowColor: '#3B2A22',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
      elevation: 6,
    },
  }) as ViewStyle,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'Inter_400Regular',
    serif: 'PlayfairDisplay_700Bold',
    rounded: 'Inter_500Medium',
    mono: 'ui-monospace',
  },
  android: {
    sans: 'Inter_400Regular',
    serif: 'PlayfairDisplay_700Bold',
    rounded: 'Inter_500Medium',
    mono: 'monospace',
  },
  default: {
    sans: 'Inter_400Regular',
    serif: 'PlayfairDisplay_700Bold',
    rounded: 'Inter_500Medium',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-body)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-body)',
    mono: 'var(--font-mono)',
  },
})!;

export const MaxContentWidth = 720;
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
