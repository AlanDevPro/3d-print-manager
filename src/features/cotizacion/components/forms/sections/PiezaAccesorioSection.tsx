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

/**
 * Sección opcional debajo de "Foto de la pieza". Si el usuario no presiona
 * el botón, no se muestra ningún campo y el accesorio no participa en
 * ningún cálculo de la cotización.
 *
 * La cantidad del accesorio SIEMPRE es la misma que la de la pieza: se
 * muestra solo de lectura y se actualiza en tiempo real cuando cambia
 * `pieza.cantidad`, nunca se guarda por separado.
 */
export function PiezaAccesorioSection({
  pieza,
  onUpdateField,
}: PiezaAccesorioSectionProps) {
  const { theme } = useTheme();
  const tieneAccesorio = pieza.tiene_accesorio === "true";

  const alternarAccesorio = () => {
    if (tieneAccesorio) {
      // Al quitar el accesorio, limpiamos sus datos para que quede
      // exactamente igual que si el usuario nunca lo hubiera activado.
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
      <Pressable
        style={[
          styles.toggleButton,
          {
            backgroundColor: tieneAccesorio
              ? `${theme.primary}1A`
              : theme.bgSurface,
            borderColor: tieneAccesorio ? theme.primary : theme.border,
          },
        ]}
        onPress={alternarAccesorio}
      >
        <Ionicons
          name={tieneAccesorio ? "checkmark-circle" : "add-circle-outline"}
          size={18}
          color={theme.primary}
        />
        <Text style={[styles.toggleText, { color: theme.primary }]}>
          {tieneAccesorio
            ? "Quitar accesorio de esta pieza"
            : "¿Esta pieza lleva algún accesorio?"}
        </Text>
      </Pressable>

      {tieneAccesorio && (
        <View
          style={[
            styles.card,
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
                  {pieza.cantidad || "0"} uds
                </Text>
              </View>
              <Text style={[styles.hint, { color: theme.textSecondary }]}>
                Igual a la cantidad de la pieza
              </Text>
            </View>
          </View>

          <LabeledField
            icon="document-text-outline"
            label="Descripción (opcional)"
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
  wrapper: { marginTop: 14 },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 8,
    padding: 12,
    justifyContent: "center",
  },
  toggleText: { fontSize: 13, fontWeight: "600" },
  card: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    gap: 4,
  },
  row: { flexDirection: "row" },
  flex1: { flex: 1 },
  ml8: { marginLeft: 8 },
  labelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  label: { fontSize: 13, fontWeight: "600" },
  readOnlyBox: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  readOnlyText: { fontSize: 14, fontWeight: "600" },
  hint: { fontSize: 10.5, marginTop: 4 },
});
