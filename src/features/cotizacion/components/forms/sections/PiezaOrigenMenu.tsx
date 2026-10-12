// src/features/cotizacion/components/forms/sections/PiezaOrigenMenu.tsx
//
// 🆕 Aparece al presionar "Otra pieza": dos opciones claras, "Nueva pieza"
// y "Pieza ya cotizada". Implementado como bottom sheet (Modal transparente)
// en vez de botones absolutos sueltos, para que se vea profesional y no se
// solape con el contenido del formulario.

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/hooks/useTheme";

interface PiezaOrigenMenuProps {
  visible: boolean;
  onCerrar: () => void;
  onNuevaPieza: () => void;
  onPiezaExistente: () => void;
}

export function PiezaOrigenMenu({
  visible,
  onCerrar,
  onNuevaPieza,
  onPiezaExistente,
}: PiezaOrigenMenuProps) {
  const { theme } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <Pressable style={styles.backdrop} onPress={onCerrar}>
        <View
          style={[
            styles.menu,
            { backgroundColor: theme.bgSurface, borderColor: theme.border },
          ]}
        >
          <View style={styles.handle} />

          <Pressable
            style={[styles.opcion, { borderBottomColor: theme.border }]}
            onPress={() => {
              onCerrar();
              onNuevaPieza();
            }}
          >
            <View
              style={[
                styles.iconoWrap,
                { backgroundColor: `${theme.primary}1F` },
              ]}
            >
              <Ionicons
                name="add-circle-outline"
                size={20}
                color={theme.primary}
              />
            </View>
            <View style={styles.opcionTextos}>
              <Text style={[styles.opcionTitulo, { color: theme.textPrimary }]}>
                Nueva pieza
              </Text>
              <Text
                style={[styles.opcionSubtitulo, { color: theme.textSecondary }]}
              >
                Llenar los datos desde cero
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={theme.textSecondary}
            />
          </Pressable>

          <Pressable
            style={styles.opcion}
            onPress={() => {
              onCerrar();
              onPiezaExistente();
            }}
          >
            <View
              style={[
                styles.iconoWrap,
                { backgroundColor: `${theme.primary}1F` },
              ]}
            >
              <Ionicons name="time-outline" size={20} color={theme.primary} />
            </View>
            <View style={styles.opcionTextos}>
              <Text style={[styles.opcionTitulo, { color: theme.textPrimary }]}>
                Pieza ya cotizada
              </Text>
              <Text
                style={[styles.opcionSubtitulo, { color: theme.textSecondary }]}
              >
                Reutilizar una pieza que ya cotizaste antes
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={theme.textSecondary}
            />
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "flex-end",
  },
  menu: {
    borderWidth: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 8,
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  handle: {
    alignSelf: "center",
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(150,150,150,0.4)",
    marginBottom: 10,
  },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconoWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  opcionTextos: { flex: 1 },
  opcionTitulo: { fontSize: 15, fontWeight: "700" },
  opcionSubtitulo: { fontSize: 12, marginTop: 2 },
});
