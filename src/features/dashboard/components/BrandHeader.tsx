import { useAuth } from "@/context/AuthContext";
import { useConfiguracionTaller } from "@/context/ConfiguracionTallerContext";
import { useEmpresaActual } from "@/context/EmpresaContext";
import { useNotificaciones } from "@/features/notificaciones/hooks/useNotificaciones"; // 👈 Importamos tu hook modularizado
import { ParametrosDrawer } from "@/features/parametros/components/ParametrosDrawer";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  theme: any;
  nombre: string;
  onPressNotificaciones?: () => void;
};

export function BrandHeader({ theme, nombre, onPressNotificaciones }: Props) {
  const router = useRouter();

  // 1. Datos de sesión y usuario activo
  const { profile } = useAuth();

  // 2. Datos de la empresa activa
  const { empresa } = useEmpresaActual();
  const empresaId = empresa?.id ?? null;

  // 3. Estado y contexto para el Drawer de Parámetros
  const { cargando: cargandoTaller, actualizarParametrosLocal } =
    useConfiguracionTaller();
  const [drawerVisible, setDrawerVisible] = useState(false);

  // 🔔 4. Obtenemos las notificaciones no leídas de forma reactiva con tu hook
  const { noLeidas } = useNotificaciones();

  // Mapeos de imágenes e identidades
  const logoUri = empresa?.logoUrl || undefined;
  const nombreTaller = empresa?.nombreComercial || "Mi Taller 3D";
  const direccionTaller = empresa?.direccionFiscal;
  const avatarUri = profile?.avatar_url || undefined;

  const handlePressNotificaciones = () => {
    if (onPressNotificaciones) {
      onPressNotificaciones();
    } else {
      router.push("/notificaciones" as any); // Ajusta la ruta según la ubicación de tu pantalla de notificaciones
    }
  };

  return (
    <View style={styles.container}>
      {/* ── Fila 1 y 2 combinadas: Logo grande + Nombre/Dirección | Iconos centrados a la derecha ── */}
      <View style={styles.mainHeaderRow}>
        {/* [ 🏢 Logo Grande + (Nombre en 1ra fila y Dirección en 2da fila) ] */}
        <Pressable
          style={styles.brandZone}
          onPress={() => router.push("/empresa")}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Ir al perfil de la empresa"
        >
          {logoUri ? (
            <Image source={{ uri: logoUri }} style={styles.logoImgGrande} />
          ) : (
            <View
              style={[
                styles.logoFallbackGrande,
                { backgroundColor: theme.primary + "1A" },
              ]}
            >
              <Ionicons name="business" size={24} color={theme.primary} />
            </View>
          )}

          <View style={styles.brandTextContainer}>
            <Text
              style={[styles.nombreTaller, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {nombreTaller}
            </Text>
            <Text
              style={[styles.direccionTaller, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {direccionTaller}
            </Text>
          </View>
        </Pressable>

        {/* [ 🔘 Acciones Derecha: Notificaciones | Parámetros | Perfil (Cuadrados y centrados) ] */}
        <View style={styles.rightZone}>
          {/* 🔔 Notificaciones */}
          <Pressable
            style={[
              styles.iconButtonSquare,
              {
                backgroundColor: theme.bgSecondary || theme.bgPrimary,
                borderColor: theme.border,
              },
            ]}
            onPress={handlePressNotificaciones}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Ver notificaciones"
          >
            <Ionicons
              name="notifications-outline"
              size={17}
              color={theme.textPrimary}
            />
            {noLeidas > 0 && (
              <View style={styles.badgeContainer}>
                <Text style={styles.badgeText}>
                  {noLeidas > 9 ? "9+" : noLeidas}
                </Text>
              </View>
            )}
          </Pressable>

          {/* ⚙️ Parámetros */}
          <Pressable
            style={[
              styles.iconButtonSquare,
              {
                backgroundColor: theme.bgSecondary || theme.bgPrimary,
                borderColor: theme.border,
              },
              cargandoTaller && styles.iconButtonDeshabilitado,
            ]}
            onPress={() => setDrawerVisible(true)}
            disabled={cargandoTaller}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Abrir parámetros de cotización"
          >
            <Ionicons
              name="settings-outline"
              size={17}
              color={theme.textPrimary}
            />
          </Pressable>

          {/* 👤 Foto de Perfil */}
          <Pressable
            style={[
              styles.iconButtonSquare,
              {
                backgroundColor: theme.bgSecondary || theme.bgPrimary,
                borderColor: theme.border,
              },
            ]}
            onPress={() => router.push("/cuenta")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Ir a mi cuenta"
          >
            {avatarUri ? (
              <Image
                source={{ uri: avatarUri }}
                style={styles.avatarImgSquare}
              />
            ) : (
              <View
                style={[
                  styles.avatarFallbackSquare,
                  { backgroundColor: theme.border },
                ]}
              >
                <Ionicons
                  name="person"
                  size={14}
                  color={theme.textSecondary || theme.textPrimary}
                />
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* ── Fila 3: Mensaje de Bienvenida ── */}
      <View style={styles.welcomeSection}>
        <Text style={[styles.saludo, { color: theme.textSecondary }]}>
          ¡Bienvenido de nuevo!
        </Text>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {nombre} 👋
        </Text>
      </View>

      {/* Drawer de Configuración de Parámetros */}
      <ParametrosDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        empresaId={empresaId}
        onSave={(nuevos) => {
          actualizarParametrosLocal(nuevos);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  mainHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brandZone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flexShrink: 1,
    flex: 1,
    marginRight: 12,
  },
  logoImgGrande: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  logoFallbackGrande: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  brandTextContainer: {
    flex: 1,
    justifyContent: "center",
    gap: 2,
  },
  nombreTaller: {
    fontSize: 16,
    fontWeight: "800",
  },
  direccionTaller: {
    fontSize: 12,
    fontWeight: "500",
  },
  rightZone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconButtonSquare: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    position: "relative", // Necesario para que el badge absoluto se ancle correctamente al botón
  },
  badgeContainer: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#EF4444", // Rojo alerta claro
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "bold",
  },
  iconButtonDeshabilitado: {
    opacity: 0.4,
  },
  avatarImgSquare: {
    width: 22,
    height: 22,
    borderRadius: 6,
  },
  avatarFallbackSquare: {
    width: 22,
    height: 22,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeSection: {
    marginTop: 2,
  },
  saludo: {
    fontSize: 13,
    fontWeight: "500",
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    marginTop: 2,
  },
});
