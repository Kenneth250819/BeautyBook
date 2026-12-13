/**
 * Catálogo de servicios (Etapa 3).
 *
 * ⚠️ DATOS DE EJEMPLO: los nombres siguen el plan del proyecto, pero los textos,
 * precios y duraciones son inventados para poder construir la interfaz.
 * En la Etapa 4 se sustituirán por datos reales guardados en Supabase.
 */

/** Las imágenes llegarán más adelante desde Supabase Storage. */
export const IS_DEMO_DATA = true;

export type ServiceCategory = 'Color' | 'Corte' | 'Tratamiento' | 'Alisado';

export type Service = {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  /** Precio en la moneda configurada en `formatPrice`. */
  price: number;
  /** Duración estimada, en minutos. */
  durationMinutes: number;
  /** Fotografía del servicio. `null` mientras no haya imagen. */
  imageUrl: string | null;
};

export const SERVICES: Service[] = [
  {
    id: 'tintes',
    name: 'Tintes',
    category: 'Color',
    description: 'Color a medida para cubrir canas, iluminar o cambiar por completo tu tono.',
    price: 25000,
    durationMinutes: 90,
    imageUrl: null,
  },
  {
    id: 'balayage',
    name: 'Balayage',
    category: 'Color',
    description: 'Degradado pintado a mano que aporta luz y movimiento natural al cabello.',
    price: 45000,
    durationMinutes: 180,
    imageUrl: null,
  },
  {
    id: 'mechas',
    name: 'Mechas',
    category: 'Color',
    description: 'Iluminaciones clásicas o babylights para un efecto más uniforme y luminoso.',
    price: 38000,
    durationMinutes: 150,
    imageUrl: null,
  },
  {
    id: 'corte',
    name: 'Corte',
    category: 'Corte',
    description: 'Corte personalizado según tu rostro, la textura de tu cabello y tu rutina.',
    price: 12000,
    durationMinutes: 45,
    imageUrl: null,
  },
  {
    id: 'tratamiento-capilar',
    name: 'Tratamiento capilar',
    category: 'Tratamiento',
    description: 'Hidratación y reparación profunda para cabello seco, opaco o dañado.',
    price: 20000,
    durationMinutes: 60,
    imageUrl: null,
  },
  {
    id: 'alisado',
    name: 'Alisado',
    category: 'Alisado',
    description: 'Alisado progresivo con acabado natural, sin perder el movimiento del cabello.',
    price: 35000,
    durationMinutes: 120,
    imageUrl: null,
  },
];
