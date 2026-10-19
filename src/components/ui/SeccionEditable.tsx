import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { BotonEditarSeccion } from "./BotonEditarSeccion";

interface Props {
  titulo: string;
  icono: keyof typeof Ionicons.glyphMap;
  isEditing: boolean;
  guardando: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
  children: React.ReactNode;
}

export function SeccionEditable({
  titulo,
  icono,
  isEditing,
  guardando,
  onEdit,
  onSave,
  onCancel,
  children,
}: Props) {
  const { theme } = useTheme();

  return (
    <View style={styles.seccion}>
      <View style={styles.headerRow}>
        <View style={styles.titleContainer}>
          <Ionicons name={icono} size={18} color={theme.primary} />
          <Text style={[styles.titulo, { color: theme.textPrimary }]}>
            {titulo}
          </Text>
        </View>
        <BotonEditarSeccion
          isEditing={isEditing}
          guardando={guardando}
          onEdit={onEdit}
          onSave={onSave}
          onCancel={onCancel}
        />
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.bgSurface, borderColor: theme.border },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { gap: 8 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  titulo: { fontSize: 15, fontWeight: "700" },
  card: { borderRadius: 14, padding: 16, gap: 16, borderWidth: 1 },
});
