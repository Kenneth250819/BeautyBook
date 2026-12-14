import type { Service, ServiceCategory } from '@/data/services';
import { supabase } from '@/lib/supabase';

/**
 * Acceso al catálogo real de servicios guardado en Supabase.
 *
 * La pantalla de Servicios y el asistente de reservas leen de aquí, así no
 * hay dos listas distintas. Los datos iniciales de la base se parecen a los de
 * `src/data/services.ts`, pero el identificador real de cada servicio es un
 * UUID: los datos de ejemplo no sirven para reservar.
 */

type ServiceRow = {
  id: string;
  name: string;
  category: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  image_url: string | null;
};

const CATEGORIES: ServiceCategory[] = ['Color', 'Corte', 'Tratamiento', 'Alisado'];

function toCategory(value: string): ServiceCategory {
  return CATEGORIES.includes(value as ServiceCategory) ? (value as ServiceCategory) : 'Color';
}

export type ServicesResult = {
  services: Service[];
  error?: string;
};

/** Servicios activos, en el orden que definió el salón. */
export async function fetchServices(): Promise<ServicesResult> {
  const { data, error } = await supabase
    .from('services')
    .select('id, name, category, description, price, duration_minutes, image_url')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    return { services: [], error: 'No se pudieron cargar los servicios. Inténtalo de nuevo.' };
  }

  return {
    services: ((data ?? []) as ServiceRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      category: toCategory(row.category),
      description: row.description ?? '',
      price: row.price,
      durationMinutes: row.duration_minutes,
      imageUrl: row.image_url,
    })),
  };
}
