/**
 * Almacenamiento de sesión de Supabase en Android e iOS.
 *
 * `expo-sqlite/localStorage/install` crea un `localStorage` global respaldado
 * por SQLite para que la sesión sobreviva al cerrar la app.
 *
 * En web este archivo no se usa: Metro resuelve `supabase-storage.web.ts`,
 * porque el navegador ya tiene `localStorage` y así evitamos cargar el motor
 * SQLite/WASM.
 */
import "expo-sqlite/localStorage/install";
