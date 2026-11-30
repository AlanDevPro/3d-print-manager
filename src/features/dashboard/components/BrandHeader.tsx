import { HeaderIconButton } from "@/components/ui/HeaderIconButton";
import type { AppTheme } from "@/components/ui/types";
import { ALPHA, conAlpha } from "@/constants/uiTokens";
import { useAuth } from "@/context/AuthContext";
import { useConfiguracionTaller } from "@/context/ConfiguracionTallerContext";
import { useEmpresaActual } from "@/context/EmpresaContext";
import { useNotificaciones } from "@/features/notificaciones/hooks/useNotificaciones";
import { ParametrosDrawer } from "@/features/parametros/components/ParametrosDrawer";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  theme: AppTheme;
  nombre: string;
  onPressNotificaciones?: () => void;
};

export function BrandHeader({ theme, nombre, onPressNotificaciones }: Props) {
  const router = useRouter();
  const { profile } = useAuth();
  const { empresa } = useEmpresaActual();
  const { cargando: cargandoTaller, actualizarParametrosLocal } =
    useConfiguracionTaller();
  const { noLeidas } = useNotificaciones();
  const [drawerVisible, setDrawerVisible] = useState(false);

  const logoUri = empresa?.logoUrl || undefined;
  const nombreTaller = empresa?.nombreComercial || "Mi Taller 3D";
  const direccionTaller = empresa?.direccionFiscal;
  const avatarUri = profile?.avatar_url || undefined;

  const abrirNotificaciones = () =>
    onPressNotificaciones
      ? onPressNotificaciones()
      : router.push("/notificaciones" as any);

  return (
    <View style={styles.container}>
      <View style={styles.fila}>
        <Pressable
          style={styles.marca}
          onPress={() => router.push("/empresa")}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Ir al perfil de la empresa"
        >
          {logoUri ? (
            <Image source={{ uri: logoUri }} style={styles.logo} />
          ) : (
            <View
              style={[
                styles.logo,
                styles.logoFallback,
                { backgroundColor: conAlpha(theme.primary, ALPHA.suave) },
              ]}
            >
              <Ionicons name="business" size={24} color={theme.primary} />
            </View>
          )}
          <View style={styles.marcaTextos}>
            <Text
              style={[styles.nombreTaller, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {nombreTaller}
            </Text>
            {!!direccionTaller && (
              <Text
                style={[styles.direccion, { color: theme.textSecondary }]}
                numberOfLines={1}
              >
                {direccionTaller}
              </Text>
            )}
          </View>
        </Pressable>

        <View style={styles.acciones}>
          <HeaderIconButton
            theme={theme}
            icono="notifications-outline"
            badge={noLeidas}
            onPress={abrirNotificaciones}
            accesibilidad="Ver notificaciones"
          />
          <HeaderIconButton
            theme={theme}
            icono="settings-outline"
            deshabilitado={cargandoTaller}
            onPress={() => setDrawerVisible(true)}
            accesibilidad="Abrir parámetros de cotización"
          />
          <HeaderIconButton
            theme={theme}
            onPress={() => router.push("/cuenta")}
            accesibilidad="Ir a mi cuenta"
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, { backgroundColor: theme.border }]}>
                <Ionicons name="person" size={14} color={theme.textSecondary} />
              </View>
            )}
          </HeaderIconButton>
        </View>
      </View>

      <View>
        <Text style={[styles.saludo, { color: theme.textSecondary }]}>
          ¡Bienvenido de nuevo!
        </Text>
        <Text style={[styles.titulo, { color: theme.textPrimary }]}>
          {nombre} 👋
        </Text>
        <Text style={[styles.descripcion, { color: theme.textSecondary }]}>
          Resumen de tu taller: cotizaciones, ingresos y estado de producción.
        </Text>
      </View>

      <ParametrosDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        empresaId={empresa?.id ?? null}
        onSave={(nuevos) => actualizarParametrosLocal(nuevos)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16 },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  marca: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
    marginRight: 12,
  },
  logo: { width: 44, height: 44, borderRadius: 10 },
  logoFallback: { alignItems: "center", justifyContent: "center" },
  marcaTextos: { flex: 1, gap: 2 },
  nombreTaller: { fontSize: 16, fontWeight: "800" },
  direccion: { fontSize: 12, fontWeight: "500" },
  acciones: { flexDirection: "row", alignItems: "center", gap: 8 },
  avatar: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  saludo: { fontSize: 13, fontWeight: "500" },
  titulo: { fontSize: 24, fontWeight: "800", marginTop: 2 },
  descripcion: { fontSize: 12, marginTop: 4, lineHeight: 16 },
});
