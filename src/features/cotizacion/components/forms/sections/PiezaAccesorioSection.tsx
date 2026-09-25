// src/features/cotizacion/components/forms/sections/PiezaAccesorioSection.tsx
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { LabeledField } from "@/components/ui/LabeledField";
import type { PiezaFormState } from "@/features/cotizacion/types";
import { useTheme } from "@/hooks/useTheme";
import { sanitizeDecimal } from "@/utils/formSanitizers";

interface PiezaAccesorioSectionProps {
  pieza: PiezaFormState;
  onUpdateField: (
    id: string,
    field: keyof Omit<PiezaFormState, "id">,
    value: string,
  ) => void;
}

export function PiezaAccesorioSection({
  pieza,
  onUpdateField,
}: PiezaAccesorioSectionProps) {
  const { theme } = useTheme();
  const tieneAccesorio = pieza.tiene_accesorio === "true";

  const alternarAccesorio = () => {
    if (tieneAccesorio) {
      onUpdateField(pieza.id, "tiene_accesorio", "false");
      onUpdateField(pieza.id, "accesorio_nombre", "");
      onUpdateField(pieza.id, "accesorio_costo_unitario", "");
      onUpdateField(pieza.id, "accesorio_descripcion", "");
    } else {
      onUpdateField(pieza.id, "tiene_accesorio", "true");
    }
  };

  return (
    <View style={styles.wrapper}>
      {/* Botón de activación principal estilo tarjeta moderna */}
      <Pressable
        style={[
          styles.toggleCard,
          {
            backgroundColor: tieneAccesorio
              ? `${theme.primary}12`
              : theme.bgSurface,
            borderColor: tieneAccesorio ? theme.primary : theme.border,
          },
        ]}
        onPress={alternarAccesorio}
      >
        <View
          style={[
            styles.iconContainer,
            {
              backgroundColor: tieneAccesorio
                ? theme.primary
                : theme.border + "40",
            },
          ]}
        >
          <Ionicons
            name={tieneAccesorio ? "hardware-chip" : "hardware-chip-outline"}
            size={20}
            color={tieneAccesorio ? "#FFFFFF" : theme.textSecondary}
          />
        </View>
        <View style={styles.toggleTextContainer}>
          <Text style={[styles.toggleTitle, { color: theme.textPrimary }]}>
            Accesorio o herraje adicional
          </Text>
          <Text style={[styles.toggleSubtitle, { color: theme.textSecondary }]}>
            {tieneAccesorio
              ? "Activado para esta pieza"
              : "Ej. Insertos de bronce, tornillos, imanes"}
          </Text>
        </View>
        <View
          style={[
            styles.checkbox,
            {
              backgroundColor: tieneAccesorio ? theme.primary : "transparent",
              borderColor: tieneAccesorio ? theme.primary : theme.border,
            },
          ]}
        >
          {tieneAccesorio && (
            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
          )}
        </View>
      </Pressable>

      {/* Contenido desplegable cuando el accesorio está activo */}
      {tieneAccesorio && (
        <View
          style={[
            styles.cardContent,
            { backgroundColor: theme.bgSurface, borderColor: theme.border },
          ]}
        >
          <LabeledField
            icon="pricetag-outline"
            label="Nombre del accesorio"
            placeholder="Ej. Inserto de bronce M3"
            value={pieza.accesorio_nombre}
            onChangeText={(v) => onUpdateField(pieza.id, "accesorio_nombre", v)}
            surface="primary"
          />

          <View style={styles.row}>
            <LabeledField
              icon="cash-outline"
              label="Costo unitario"
              placeholder="Ej. 1.50"
              value={pieza.accesorio_costo_unitario}
              onChangeText={(v) =>
                onUpdateField(
                  pieza.id,
                  "accesorio_costo_unitario",
                  sanitizeDecimal(v),
                )
              }
              keyboardType="decimal-pad"
              unit="Bs"
              surface="primary"
              containerStyle={styles.flex1}
            />

            <View style={[styles.flex1, styles.ml8]}>
              <View style={styles.labelGroup}>
                <Ionicons
                  name="layers-outline"
                  size={16}
                  color={theme.textSecondary}
                />
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  Cantidad
                </Text>
              </View>

              <View
                style={[
                  styles.readOnlyBox,
                  {
                    backgroundColor: theme.bgPrimary,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.readOnlyText, { color: theme.textPrimary }]}
                >
                  {pieza.cantidad || "0"}
                </Text>
                <Text style={[styles.unitText, { color: theme.textSecondary }]}>
                  uds
                </Text>
              </View>
            </View>
          </View>

          <LabeledField
            icon="document-text-outline"
            label="Descripción o instrucción (opcional)"
            placeholder="Ej. Se inserta con calor, 1 por pieza"
            value={pieza.accesorio_descripcion}
            onChangeText={(v) =>
              onUpdateField(pieza.id, "accesorio_descripcion", v)
            }
            surface="primary"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginTop: 16 },
  toggleCard: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    gap: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  toggleTextContainer: {
    flex: 1,
    gap: 2,
  },
  toggleTitle: {
    fontSize: 13.5,
    fontWeight: "700",
  },
  toggleSubtitle: {
    fontSize: 11.5,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
  cardContent: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginTop: 10,
    gap: 10,
  },
  row: { flexDirection: "row", alignItems: "flex-end" },
  flex1: { flex: 1 },
  ml8: { marginLeft: 8 },
  labelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    marginBottom: 6,
  },
  label: { fontSize: 13, fontWeight: "600" },
  readOnlyBox: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10, // Idéntico al paddingVertical del TextInput de LabeledField
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  readOnlyText: { fontSize: 14, fontWeight: "400" },
  unitText: { fontSize: 13, fontWeight: "700", marginLeft: 6, opacity: 0.8 },
});
