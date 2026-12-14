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

const MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

const WEEKDAYS = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
] as const;

const WEEKDAYS_SHORT = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'] as const;

/**
 * Convierte `YYYY-MM-DD` en una fecha local.
 *
 * Se construye con año, mes y día por separado para que el navegador o el
 * teléfono no la interprete como UTC y muestre el día anterior.
 */
function parseDateOnly(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (!match) return null;

  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));

  return Number.isNaN(date.getTime()) ? null : date;
}

/** `2026-12-14` → `lun`, para las fichas del calendario. */
export function formatWeekdayShort(value: string) {
  const date = parseDateOnly(value);
  return date ? WEEKDAYS_SHORT[date.getDay()] : '—';
}

/** `2026-12-14` → `14`, para las fichas del calendario. */
export function formatDayNumber(value: string) {
  const date = parseDateOnly(value);
  return date ? String(date.getDate()) : '—';
}

/** `2026-12-14` → `dic`, para las fichas del calendario. */
export function formatMonthShort(value: string) {
  const date = parseDateOnly(value);
  return date ? MONTHS_SHORT[date.getMonth()] : '—';
}

/** `2026-12-14` → `lunes 14 de diciembre de 2026`. */
export function formatLongDate(value: string) {
  const date = parseDateOnly(value);

  if (!date) return value;

  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} de ${MONTHS[date.getMonth()]} de ${date.getFullYear()}`;
}

/**
 * Hora del salón en formato de 12 horas.
 *
 * Acepta tanto `HH:MM` como una marca de tiempo completa
 * (`2026-12-14T09:30:00`): en ambos casos devuelve `9:30 a. m.`.
 */
export function formatTime(value: string) {
  const match = /(\d{1,2}):(\d{2})/.exec(value);

  if (!match) return value;

  const hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours < 12 ? 'a. m.' : 'p. m.';
  const hour12 = hours % 12 || 12;

  return `${hour12}:${minutes} ${suffix}`;
}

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
