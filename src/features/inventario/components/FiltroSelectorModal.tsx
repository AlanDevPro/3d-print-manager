//src/features/inventario/components/FiltroSelectorModal.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { paleta, type AppTheme } from "../utils/paleta";
import type { OpcionFiltro } from "../utils/piezasFiltros";

type Props<T extends string> = {
  visible: boolean;
  theme: AppTheme;
  titulo: string;
  opciones: OpcionFiltro<T>[];
  valor: T;
  onSeleccionar: (valor: T) => void;
  onClose: () => void;
};

export function FiltroSelectorModal<T extends string>({
  visible,
  theme,
  titulo,
  opciones,
  valor,
  onSeleccionar,
  onClose,
}: Props<T>) {
  const c = paleta(theme);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: c.superficie, borderColor: c.borde },
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          <Text style={[styles.titulo, { color: c.texto }]}>{titulo}</Text>

          <ScrollView
            style={styles.scrollArea}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {opciones.map((op) => {
              const activo = op.valor === valor;
              return (
                <TouchableOpacity
                  key={String(op.valor)}
                  style={[
                    styles.opcion,
                    activo && { backgroundColor: c.primario + "12" },
                  ]}
                  activeOpacity={0.7}
                  onPress={() => {
                    onSeleccionar(op.valor);
                    onClose();
                  }}
                >
                  <Text
                    style={[
                      styles.opcionTexto,
                      {
                        color: activo ? c.primario : c.texto,
                        fontWeight: activo ? "700" : "500",
                      },
                    ]}
                  >
                    {op.etiqueta}
                  </Text>
                  {activo && (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={c.primario}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: 24,
  },
  sheet: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    gap: 4,
    maxHeight: "80%",
  },
  titulo: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 8,
  },
  scrollArea: {
    maxHeight: 300,
  },
  opcion: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  opcionTexto: {
    fontSize: 15,
  },
});