import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button, Card, Notice, TextField, type NoticeTone } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useAuth } from '@/providers/auth-provider';

type Mode = 'login' | 'signup' | 'recovery';

type FieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

/**
 * Formulario de acceso, registro y recuperación de contraseña.
 *
 * Es el mismo formulario en tres modos para no duplicar campos ni estilos.
 * Cuando el usuario inicia sesión, el proveedor cambia el estado global y esta
 * pantalla se sustituye automáticamente por el perfil.
 */
export function AuthPanel() {
  const { signIn, signUp, requestPasswordReset, clearLinkError } = useAuth();

  const [mode, setMode] = useState<Mode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<{ tone: NoticeTone; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSignup = mode === 'signup';
  const isRecovery = mode === 'recovery';

  function switchMode(next: Mode) {
    setMode(next);
    setErrors({});
    setPassword('');
    setConfirmPassword('');
    setNotice(null);
  }

  function validate() {
    const next: FieldErrors = {};

    if (!EMAIL_PATTERN.test(email.trim())) {
      next.email = 'Escribe un correo válido.';
    }

    if (isSignup && fullName.trim().length < 2) {
      next.fullName = 'Escribe tu nombre completo.';
    }

    if (!isRecovery) {
      if (!password) {
        next.password = 'Escribe una contraseña.';
      } else if (password.length < MIN_PASSWORD_LENGTH) {
        next.password = `Debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
      }
    }

    if (isSignup && confirmPassword !== password) {
      next.confirmPassword = 'Las contraseñas no coinciden.';
    }

    return next;
  }

  async function handleSubmit() {
    if (submitting) return;

    setNotice(null);
    clearLinkError();

    const nextErrors = validate();

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    const result =
      mode === 'login'
        ? await signIn(email, password)
        : mode === 'signup'
          ? await signUp({ email, password, fullName })
          : await requestPasswordReset(email);

    setSubmitting(false);

    if (result.error) {
      setNotice({ tone: 'danger', message: result.error });
      return;
    }

    if (isRecovery) {
      setMode('login');
      setNotice({
        tone: 'success',
        message:
          'Si ese correo tiene una cuenta, te enviamos un enlace para elegir una nueva contraseña. Revisa también la carpeta de spam.',
      });
      return;
    }

    if (isSignup) {
      if (result.needsConfirmation) {
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setFullName('');
        setNotice({
          tone: 'success',
          message:
            'Te enviamos un correo para confirmar tu cuenta. Ábrelo desde este dispositivo y vuelve a iniciar sesión.',
        });
      }

      // Si Supabase ya creó la sesión, el perfil aparece automáticamente.
    }
  }

  const title = isRecovery ? 'Recupera tu contraseña' : isSignup ? 'Crea tu cuenta' : 'Inicia sesión';

  const subtitle = isRecovery
    ? 'Te enviaremos un enlace para que elijas una contraseña nueva.'
    : isSignup
      ? 'Solo necesitas tu nombre, un correo y una contraseña.'
      : 'Entra para reservar tu cita y consultar tus reservas.';

  const submitLabel = isRecovery ? 'Enviar enlace' : isSignup ? 'Crear cuenta' : 'Entrar';

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <ThemedText type="title">{title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {subtitle}
        </ThemedText>
      </View>

      {notice ? <Notice tone={notice.tone}>{notice.message}</Notice> : null}

      <View style={styles.fields}>
        {isSignup ? (
          <TextField
            label="Nombre completo"
            value={fullName}
            onChangeText={setFullName}
            placeholder="Por ejemplo, Ana Jiménez"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            editable={!submitting}
            error={errors.fullName}
          />
        ) : null}

        <TextField
          label="Correo electrónico"
          value={email}
          onChangeText={setEmail}
          placeholder="tucorreo@ejemplo.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          editable={!submitting}
          error={errors.email}
          onSubmitEditing={isRecovery ? handleSubmit : undefined}
        />

        {!isRecovery ? (
          <TextField
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            placeholder={isSignup ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            textContentType={isSignup ? 'newPassword' : 'password'}
            editable={!submitting}
            error={errors.password}
            onSubmitEditing={isSignup ? undefined : handleSubmit}
          />
        ) : null}

        {isSignup ? (
          <TextField
            label="Repite la contraseña"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="Vuelve a escribirla"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!submitting}
            error={errors.confirmPassword}
            onSubmitEditing={handleSubmit}
          />
        ) : null}
      </View>

      <Button
        label={submitLabel}
        onPress={handleSubmit}
        loading={submitting}
        disabled={submitting}
        fullWidth
      />

      <View style={styles.footer}>
        {mode === 'login' ? (
          <Button
            label="¿Olvidaste tu contraseña?"
            variant="ghost"
            size="sm"
            onPress={() => switchMode('recovery')}
          />
        ) : null}

        {isRecovery ? (
          <TextLink label="Volver al inicio de sesión" onPress={() => switchMode('login')} />
        ) : (
          <View style={styles.footerRow}>
            <ThemedText type="small" themeColor="textSecondary">
              {isSignup ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'}
            </ThemedText>
            <TextLink
              label={isSignup ? 'Inicia sesión' : 'Crear una cuenta'}
              onPress={() => switchMode(isSignup ? 'login' : 'signup')}
            />
          </View>
        )}
      </View>
    </Card>
  );
}

type TextLinkProps = {
  label: string;
  onPress: () => void;
};

/** Enlace de texto con el color de marca y área de pulsación cómoda. */
function TextLink({ label, onPress }: TextLinkProps) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => (pressed ? styles.linkPressed : undefined)}>
      <ThemedText type="smallBold" themeColor="brand">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: Spacing.xl,
    gap: Spacing.lg,
  },
  header: {
    gap: Spacing.xs,
  },
  fields: {
    gap: Spacing.lg,
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  linkPressed: {
    opacity: 0.6,
  },
});
