/**
 * Sistema de diseño de BeautyBook.
 *
 * Todos los colores, tipografías, espaciados, radios y sombras viven aquí.
 * Los componentes NUNCA deben escribir colores "a mano": deben leerlos de este archivo
 * (directamente o mediante los hooks/componentes de tema).
 *
 * Nombres de color: describen su función (surface, border, brand...) en lugar del tono,
 * así se puede ajustar la paleta sin tocar los componentes.
 */

import '@/global.css';

import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/** Colores base de la marca. Se usan para construir los temas claro y oscuro. */
export const Brand = {
  rose: '#C45B83',
  roseDark: '#A9456B',
  roseLight: '#E8AFC4',
  roseSoft: '#FBE9F0',
  cream: '#FFF8FA',
  plum: '#2E1F27',
} as const;

export const Colors = {
  light: {
    /** Texto principal */
    text: '#2E1F27',
    /** Texto secundario */
    textSecondary: '#75656D',
    /** Texto de apoyo (muy suave) */
    textMuted: '#9C8791',
    /** Fondo de pantalla */
    background: '#FFF8FA',
    /** Fondo de tarjetas y barras */
    surface: '#FFFFFF',
    /** Fondo tenue dentro de superficies */
    surfaceMuted: '#FBE9F0',
    /** Fondo de elementos (chips, botones suaves) */
    backgroundElement: '#FBE9F0',
    /** Fondo de elementos seleccionados */
    backgroundSelected: '#F5D3E0',
    /** Líneas y separadores */
    border: '#F2DFE7',
    /** Color de marca */
    brand: '#C45B83',
    /** Marca oscurecida (pulsado, énfasis) */
    brandDark: '#A9456B',
    /** Marca muy suave (fondos de acento) */
    brandSoft: '#FBE9F0',
    /** Texto sobre fondo de marca */
    onBrand: '#FFFFFF',
    success: '#3F8F6B',
    danger: '#C0455F',
    shadow: '#2E1F27',
  },
  dark: {
    text: '#FDF6F9',
    textSecondary: '#C9B8C0',
    textMuted: '#9E8A94',
    background: '#191114',
    surface: '#22161B',
    surfaceMuted: '#2C1D24',
    backgroundElement: '#2C1D24',
    backgroundSelected: '#3A2831',
    border: '#3A2831',
    brand: '#E88CAE',
    brandDark: '#F0A7C1',
    brandSoft: '#3A2230',
    onBrand: '#2E1F27',
    success: '#6FBF97',
    danger: '#F08AA0',
    shadow: '#000000',
  },
} as const;

/** Cualquier clave de color válida en ambos temas. */
export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export type ThemeMode = keyof typeof Colors;

/**
 * Escala tipográfica. `type` en <ThemedText> acepta estas variantes.
 * Los pesos se expresan como cadenas para ser consistentes en Android, iOS y web.
 */
export const Typography = {
  display: { fontSize: 38, lineHeight: 44, fontWeight: '700', letterSpacing: -0.8 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.4 },
  subtitle: { fontSize: 20, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  small: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  smallBold: { fontSize: 14, lineHeight: 20, fontWeight: '700' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  overline: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof Typography;

/** Espaciado en múltiplos de 4. Usar siempre estos valores. */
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

/**
 * Sombras equivalentes en las tres plataformas:
 * - web: `boxShadow`
 * - iOS: shadowColor/Offset/Opacity/Radius
 * - Android: elevation
 */
export const Shadows = {
  card: Platform.select<ViewStyle>({
    web: { boxShadow: '0 2px 12px rgba(46, 31, 39, 0.06)' },
    default: {
      shadowColor: '#2E1F27',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.07,
      shadowRadius: 12,
      elevation: 2,
    },
  }) as ViewStyle,
  floating: Platform.select<ViewStyle>({
    web: { boxShadow: '0 8px 24px rgba(46, 31, 39, 0.10)' },
    default: {
      shadowColor: '#2E1F27',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
      elevation: 6,
    },
  }) as ViewStyle,
} as const;

/**
 * Fuentes por plataforma. Por ahora usamos las fuentes del sistema:
 * no hace falta descargar ni empaquetar archivos de fuente.
 */
export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
})!;

/** Ancho máximo del contenido en pantallas grandes (web/tablet). */
export const MaxContentWidth = 720;

/** Altura reservada para la barra de pestañas nativa al final del contenido. */
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
