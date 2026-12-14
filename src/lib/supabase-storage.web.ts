/**
 * En web no hay que instalar nada: el navegador ya proporciona `localStorage`,
 * que es el almacenamiento que Supabase usa para recordar la sesión.
 *
 * Este archivo existe para que Metro no incluya `expo-sqlite` (y su worker
 * WASM) en la versión web.
 */
export {};
