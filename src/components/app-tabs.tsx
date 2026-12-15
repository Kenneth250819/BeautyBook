import { NativeTabs } from "expo-router/native-tabs";

import { useTheme } from "@/hooks/use-theme";

/**
 * Navegación inferior para Android e iOS.
 *
 * La pestaña Admin se declara siempre (debe existir como ruta del tab navigator),
 * pero se oculta a usuarios no admin. Además, las acciones administrativas
 * están protegidas por RLS en Supabase (no basta con ocultar).
 */
export default function AppTabs() {
  const theme = useTheme();

  return (
    <NativeTabs
      backgroundColor={theme.surface}
      tintColor={theme.brand}
      indicatorColor={theme.brandSoft}
      rippleColor={theme.brandSoft}
      iconColor={{ default: theme.textSecondary, selected: theme.brand }}
      labelStyle={{
        default: {
          color: theme.textSecondary,
          fontSize: 11,
          fontWeight: "600",
        },
        selected: { color: theme.brand, fontSize: 11, fontWeight: "700" },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
          md="home"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="servicios">
        <NativeTabs.Trigger.Label>Servicios</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "scissors", selected: "scissors" }}
          md="content_cut"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="galeria">
        <NativeTabs.Trigger.Label>Galería</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "photo.on.rectangle", selected: "photo.fill.on.rectangle.fill" }}
          md="photo_library"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="reservar">
        <NativeTabs.Trigger.Label>Reservar</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "calendar", selected: "calendar" }}
          md="calendar_month"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="mis-citas">
        <NativeTabs.Trigger.Label>Mis citas</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "clock", selected: "clock.fill" }}
          md="schedule"
        />
      </NativeTabs.Trigger>

      {/* Admin oculto en la barra nativa: Android BottomNavigationView soporta máx. 6 pestañas.
          El admin entra desde Cuenta > "Panel de administración" (la ruta sigue protegida por RLS). */}
      <NativeTabs.Trigger name="admin" hidden>
        <NativeTabs.Trigger.Label>Admin</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "shield", selected: "shield.fill" }}
          md="admin_panel_settings"
        />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="cuenta">
        <NativeTabs.Trigger.Label>Cuenta</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person", selected: "person.fill" }}
          md="person"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
