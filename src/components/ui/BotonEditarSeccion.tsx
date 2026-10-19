import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

interface Props {
  isEditing: boolean;
  guardando: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}

export function BotonEditarSeccion({
  isEditing,
  guardando,
  onEdit,
  onSave,
  onCancel,
}: Props) {
  const { theme } = useTheme();

  if (isEditing) {
    return (
      <View style={styles.actionRow}>
        <TouchableOpacity
          onPress={onCancel}
          disabled={guardando}
          style={[styles.btnCancel, { borderColor: theme.border }]}
        >
          <Ionicons name="close-outline" size={16} color={theme.textMuted} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onSave}
          disabled={guardando}
          style={[styles.btnSave, { backgroundColor: theme.primary }]}
        >
          {guardando ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Ionicons name="checkmark" size={14} color="#FFF" />
              <Text style={styles.btnSaveText}>Guardar</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <TouchableOpacity
      onPress={onEdit}
      style={[
        styles.btnEditToggle,
        { backgroundColor: theme.bgSurface, borderColor: theme.border },
      ]}
    >
      <Ionicons name="pencil-outline" size={14} color={theme.primary} />
      <Text style={[styles.btnEditToggleText, { color: theme.primary }]}>
        Editar
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  actionRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  btnEditToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  btnEditToggleText: { fontSize: 12, fontWeight: "600" },
  btnSave: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  btnSaveText: { color: "#FFF", fontSize: 12, fontWeight: "600" },
  btnCancel: {
    borderWidth: 1,
    padding: 5,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
