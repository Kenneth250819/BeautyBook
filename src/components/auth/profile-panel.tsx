import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import {
  Badge,
  Button,
  Card,
  Notice,
  TextField,
  type NoticeTone,
} from '@/components/ui';
import { BorderWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/providers/auth-provider';
import { formatMonthYear } from '@/utils/format';

const MIN_PASSWORD_LENGTH = 6;

/**
 * Vista del usuario con sesión iniciada.
 *
 * Muestra sus datos, permite editar el nombre y el teléfono, cambiar la
 * contraseña y cerrar sesión. El rol (`client`/`admin`) se lee de la base de
 * datos; aquí solo se muestra, nunca se cambia desde la app.
 */
export function ProfilePanel() {
  const { user, profile, profileLoading, passwordRecovery, signOut, updateProfile } = useAuth();
  const theme = useTheme();

  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [notice, setNotice] = useState<{ tone: NoticeTone; message: string } | null>(null);

  const metadataName =
    typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';

  const displayName =
    profile?.full_name.trim() ||
    metadataName.trim() ||
    user?.email?.split('@')[0] ||
    'Tu cuenta';

  const memberSince = formatMonthYear(profile?.created_at);
  const isAdmin = profile?.role === 'admin';

  async function handleSaveProfile() {
    if (fullName.trim().length < 2) {
      setNameError('Escribe tu nombre completo.');
      return;
    }

    setNameError(undefined);
    setSavingProfile(true);

    const result = await updateProfile({ fullName, phone });

    setSavingProfile(false);

    if (result.error) {
      setNotice({ tone: 'danger', message: result.error });
      return;
    }

    setEditing(false);
    setNotice({ tone: 'success', message: 'Tus datos se guardaron correctamente.' });
  }

  function handleCancelEdit() {
    setEditing(false);
    setNameError(undefined);
    setFullName(profile?.full_name ?? '');
    setPhone(profile?.phone ?? '');
  }

  async function handleSignOut() {
    setSigningOut(true);
    const result = await signOut();
    setSigningOut(false);

    if (result.error) {
      setNotice({ tone: 'danger', message: result.error });
    }
  }

  // La sesión viene de un enlace de recuperación: pedimos la contraseña nueva
  // antes de mostrar el perfil.
  if (passwordRecovery) {
    return (
      <Card style={styles.card}>
        <Badge label="Recuperación de contraseña" tone="neutral" />

        <View style={styles.header}>
          <ThemedText type="title">Elige una nueva contraseña</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Has entrado desde el enlace de recuperación. Define una contraseña nueva para terminar.
          </ThemedText>
        </View>

        <PasswordForm
          submitLabel="Guardar contraseña"
          onSuccess={() =>
            setNotice({ tone: 'success', message: 'Tu contraseña se actualizó correctamente.' })
          }
        />
      </Card>
    );
  }

  return (
    <>
      <Card style={styles.card}>
        {notice ? <Notice tone={notice.tone}>{notice.message}</Notice> : null}

        <View style={styles.identity}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: theme.brandSoft, borderColor: theme.border },
            ]}>
            <ThemedText type="subtitle" themeColor="brand">
              {displayName.charAt(0).toUpperCase()}
            </ThemedText>
          </View>

          <View style={styles.identityText}>
            <ThemedText type="subtitle">{displayName}</ThemedText>

            {user?.email ? (
              <ThemedText type="small" themeColor="textSecondary">
                {user.email}
              </ThemedText>
            ) : null}

            {profile ? (
              <Badge
                label={isAdmin ? 'Administrador' : 'Cliente'}
                tone={isAdmin ? 'brand' : 'neutral'}
                style={styles.roleBadge}
              />
            ) : profileLoading ? (
              <ThemedText type="caption" themeColor="textMuted">
                Cargando perfil…
              </ThemedText>
            ) : null}
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        {editing ? (
          <View style={styles.fields}>
            <TextField
              label="Nombre completo"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Tu nombre"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              editable={!savingProfile}
              error={nameError}
            />

            <TextField
              label="Teléfono"
              value={phone}
              onChangeText={setPhone}
              placeholder="Opcional"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              editable={!savingProfile}
              maxLength={30}
            />

            <View style={styles.buttonRow}>
              <Button
                label="Guardar"
                onPress={handleSaveProfile}
                loading={savingProfile}
                disabled={savingProfile}
                fullWidth
                style={styles.flex}
              />
              <Button
                label="Cancelar"
                variant="secondary"
                onPress={handleCancelEdit}
                disabled={savingProfile}
                fullWidth
                style={styles.flex}
              />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.infoList}>
              <View style={styles.infoRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  Teléfono
                </ThemedText>
                <ThemedText type="bodyStrong">{profile?.phone?.trim() || 'Sin teléfono'}</ThemedText>
              </View>

              {memberSince ? (
                <View style={styles.infoRow}>
                  <ThemedText type="small" themeColor="textSecondary">
                    Cliente desde
                  </ThemedText>
                  <ThemedText type="bodyStrong">{memberSince}</ThemedText>
                </View>
              ) : null}
            </View>

            <View style={styles.actions}>
              <Button
                label="Editar perfil"
                variant="secondary"
                onPress={() => {
                  setFullName(profile?.full_name ?? '');
                  setPhone(profile?.phone ?? '');
                  setEditing(true);
                  setNotice(null);
                }}
                fullWidth
              />
              {isAdmin ? (
                <Button
                  label="Panel de administración"
                  variant="secondary"
                  onPress={() => router.push('/admin')}
                  fullWidth
                />
              ) : null}
              {isAdmin ? (
                <Button
                  label="Panel de administración"
                  variant="secondary"
                  onPress={() => router.push('/admin')}
                  fullWidth
                />
              ) : null}
              <Button
                label={changingPassword ? 'Ocultar cambio de contraseña' : 'Cambiar contraseña'}
                variant="ghost"
                size="sm"
                onPress={() => setChangingPassword((value) => !value)}
              />
              <Button
                label="Cerrar sesión"
                variant="ghost"
                size="sm"
                onPress={handleSignOut}
                loading={signingOut}
                disabled={signingOut}
              />
            </View>
          </>
        )}
      </Card>

      {changingPassword && !editing ? (
        <Card variant="soft" style={styles.card}>
          <View style={styles.header}>
            <ThemedText type="subtitle">Cambiar contraseña</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Elige una contraseña nueva de al menos {MIN_PASSWORD_LENGTH} caracteres.
            </ThemedText>
          </View>

          <PasswordForm
            submitLabel="Actualizar contraseña"
            onCancel={() => setChangingPassword(false)}
            onSuccess={() => {
              setChangingPassword(false);
              setNotice({ tone: 'success', message: 'Tu contraseña se actualizó correctamente.' });
            }}
          />
        </Card>
      ) : null}
    </>
  );
}

type PasswordFormProps = {
  submitLabel: string;
  onSuccess: () => void;
  onCancel?: () => void;
};

/**
 * Campos para definir una contraseña nueva.
 *
 * Se usa tanto en la recuperación por correo como en el cambio desde el perfil.
 * Exige repetir la contraseña para evitar errores de tecleo.
 */
function PasswordForm({ submitLabel, onSuccess, onCancel }: PasswordFormProps) {
  const { updatePassword } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirmPassword?: string }>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit() {
    if (saving) return;

    const nextErrors: typeof errors = {};

    if (password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'Las contraseñas no coinciden.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setError(null);
    setSaving(true);

    const result = await updatePassword(password);

    setSaving(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setPassword('');
    setConfirmPassword('');
    onSuccess();
  }

  return (
    <View style={styles.fields}>
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <TextField
        label="Nueva contraseña"
        value={password}
        onChangeText={setPassword}
        placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        editable={!saving}
        error={errors.password}
      />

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
        editable={!saving}
        error={errors.confirmPassword}
        onSubmitEditing={handleSubmit}
      />

      <View style={styles.buttonRow}>
        <Button
          label={submitLabel}
          onPress={handleSubmit}
          loading={saving}
          disabled={saving}
          fullWidth
          style={styles.flex}
        />

        {onCancel ? (
          <Button
            label="Cancelar"
            variant="secondary"
            onPress={onCancel}
            disabled={saving}
            fullWidth
            style={styles.flex}
          />
        ) : null}
      </View>
    </View>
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
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 999,
    borderWidth: BorderWidth.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: Spacing.xs,
    alignItems: 'flex-start',
  },
  roleBadge: {
    marginTop: Spacing.xs,
  },
  divider: {
    height: BorderWidth.hairline,
  },
  infoList: {
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  fields: {
    gap: Spacing.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  flex: {
    flexGrow: 1,
    flexBasis: 160,
  },
  actions: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
});
