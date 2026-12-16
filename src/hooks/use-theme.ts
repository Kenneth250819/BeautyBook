/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';

export function useTheme() {
  // Diseño editorial fijo (paleta crema/carbón/rosa). Se fuerza modo claro
  // para evitar texto invisible cuando el sistema está en modo oscuro.
  return Colors.light;
}
