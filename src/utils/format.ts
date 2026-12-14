/**
 * Utilidades de formato compartidas.
 *
 * Se escriben a mano (en lugar de usar `Intl`) para que el resultado sea idéntico
 * en Android, iOS y web, sin depender de los datos de idioma del dispositivo.
 */

/** Símbolo de la moneda de los datos de ejemplo. Cámbialo si el salón usa otra. */
const CURRENCY_SYMBOL = '₡';

const THIN_SPACE = '\u00A0';

/** Agrupa los miles: `25000` → `25 000`. */
function groupThousands(value: number) {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, THIN_SPACE);
}

/** `25000` → `₡25 000` */
export function formatPrice(amount: number) {
  return `${CURRENCY_SYMBOL}${groupThousands(amount)}`;
}

/** `90` → `1 h 30 min`; `120` → `2 h`; `45` → `45 min` */
export function formatDuration(minutes: number) {
  if (minutes < 60) {
    return `${minutes} min`;
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

/**
 * `2026-12-13T...` → `diciembre de 2026`.
 *
 * Devuelve `null` si la fecha no es válida, para que quien lo use decida qué
 * mostrar en su lugar.
 */
export function formatMonthYear(value: string | Date | null | undefined) {
  if (!value) return null;

  const date = typeof value === 'string' ? new Date(value) : value;

  if (Number.isNaN(date.getTime())) return null;

  return `${MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
}
