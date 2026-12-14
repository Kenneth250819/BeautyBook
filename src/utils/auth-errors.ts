/**
 * Traduce los mensajes de error de Supabase Auth a español.
 *
 * Los mostramos en la interfaz, así que conviene que sean claros y que no
 * revelen información sensible (por ejemplo, si un correo existe o no).
 */
export function translateAuthError(message?: string | null, fallback?: string) {
  const text = (message ?? '').toLowerCase();

  if (!text) {
    return fallback ?? 'No se pudo completar la operación. Inténtalo de nuevo.';
  }

  if (text.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.';
  }

  if (text.includes('email not confirmed')) {
    return 'Todavía no has confirmado tu correo. Revisa tu bandeja de entrada.';
  }

  if (text.includes('user already registered') || text.includes('already been registered')) {
    return 'Ya existe una cuenta con ese correo. Prueba a iniciar sesión.';
  }

  if (text.includes('password should be at least')) {
    return 'La contraseña debe tener al menos 6 caracteres.';
  }

  if (text.includes('invalid email')) {
    return 'El correo electrónico no parece válido.';
  }

  if (
    text.includes('rate limit') ||
    text.includes('too many requests') ||
    text.includes('email rate limit exceeded')
  ) {
    return 'Demasiados intentos seguidos. Espera un momento y vuelve a probar.';
  }

  if (text.includes('signup is disabled')) {
    return 'El registro está desactivado en este momento.';
  }

  if (text.includes('password recovery') && text.includes('disabled')) {
    return 'La recuperación de contraseña no está disponible.';
  }

  if (text.includes('failed to fetch') || text.includes('network request failed')) {
    return 'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.';
  }

  if (text.includes('auth session missing')) {
    return 'Tu sesión ha caducado. Vuelve a iniciar sesión.';
  }

  return fallback ?? 'No se pudo completar la operación. Inténtalo de nuevo.';
}
