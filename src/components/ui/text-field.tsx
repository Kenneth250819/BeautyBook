import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import {
  BorderWidth,
  Radius,
  Spacing,
  Typography,
  type ThemeColor,
} from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  /** Etiqueta visible encima del campo. */
  label: string;
  /** Mensaje de error debajo del campo. */
  error?: string | null;
  /** Estilos extra para el cuadro de texto (por ejemplo, altura de un párrafo). */
  inputStyle?: StyleProp<TextStyle>;
};

/**
 * Campo de texto con etiqueta, borde de foco y mensaje de error.
 *
 * Si recibe `secureTextEntry` (contraseñas), añade un botón para mostrar
 * u ocultar el contenido.
 */
export function TextField({
  label,
  error,
  inputStyle,
  secureTextEntry = false,
  ...props
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const borderColor = error ? theme.danger : focused ? theme.brand : theme.border;
  const labelColor: ThemeColor = error ? 'danger' : 'text';

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold" themeColor={labelColor}>
        {label}
      </ThemedText>

      <View
        style={[
          styles.inputRow,
          { backgroundColor: theme.surface, borderColor },
          focused && styles.inputRowFocused,
        ]}>
        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          placeholderTextColor={theme.textMuted}
          secureTextEntry={secureTextEntry && !revealed}
          onFocus={(event) => {
            setFocused(true);
            props.onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            props.onBlur?.(event);
          }}
          style={[Typography.body, styles.input, { color: theme.text }, inputStyle]}
        />

        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setRevealed((value) => !value)}
            hitSlop={8}>
            <ThemedText type="smallBold" themeColor="brand">
              {revealed ? 'Ocultar' : 'Mostrar'}
            </ThemedText>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <ThemedText type="caption" themeColor="danger">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  inputRow: {
    minHeight: 50,
    borderRadius: Radius.md,
    borderWidth: BorderWidth.hairline,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  inputRowFocused: {
    borderWidth: 2,
  },
  input: {
    flex: 1,
    paddingVertical: Spacing.sm,
    // Quita el subrayado y el fondo por defecto de Android.
    textAlignVertical: 'center',
  },
});
