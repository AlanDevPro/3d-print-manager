import { BotonEditarSeccion } from "@/components/ui/BotonEditarSeccion";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

interface Props {
  logoUrl: string | null;
  nombreComercial: string;
  isEditing: boolean;
  guardando: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  onPickLogo: () => void;
}

export function EmpresaHero({
  logoUrl,
  nombreComercial,
  isEditing,
  guardando,
  onEdit,
  onSave,
  onCancel,
  onPickLogo,
}: Props) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.bgSurface, borderColor: theme.border },
      ]}
    >
      <View style={styles.topActions}>
        <BotonEditarSeccion
          isEditing={isEditing}
          guardando={guardando}
          onEdit={onEdit}
          onSave={onSave}
          onCancel={onCancel}
        />
      </View>

      <Pressable
        style={styles.logoWrapper}
        onPress={onPickLogo}
        disabled={!isEditing}
      >
        {logoUrl ? (
          <Image source={{ uri: logoUrl }} style={styles.logoImg} />
        ) : (
          <View
            style={[
              styles.logoPlaceholder,
              { backgroundColor: theme.bgPrimary, borderColor: theme.border },
            ]}
          >
            <Ionicons name="business" size={36} color={theme.primary} />
          </View>
        )}
        {isEditing && (
          <View
            style={[
              styles.editBadge,
              { backgroundColor: theme.primary, borderColor: theme.bgSurface },
            ]}
          >
            <Ionicons name="camera" size={14} color="#FFF" />
          </View>
        )}
      </Pressable>

      <Text style={[styles.nombre, { color: theme.textPrimary }]}>
        {nombreComercial || "Nombre comercial no asignado"}
      </Text>
      <Text style={[styles.subtitulo, { color: theme.textSecondary }]}>
        Información de marca utilizada en cotizaciones y comprobantes
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderWidth: 1,
    position: "relative",
  },
  topActions: { position: "absolute", top: 12, right: 12 },
  logoWrapper: { marginTop: 8, marginBottom: 12 },
  logoImg: { width: 90, height: 90, borderRadius: 45 },
  logoPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  editBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  nombre: { fontSize: 18, fontWeight: "700", textAlign: "center" },
  subtitulo: { fontSize: 12, textAlign: "center", marginTop: 4 },
});
