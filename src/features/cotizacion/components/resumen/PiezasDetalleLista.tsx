// src/features/cotizacion/components/resumen/PiezasDetalleLista.tsx
import type { ResultadoCotizacion } from "@/features/cotizacion/types";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { EstadisticasPiezaRow } from "./EstadisticasPiezaRow";

interface PiezasDetalleListaProps {
  piezas: ResultadoCotizacion["piezas"];
}

export function PiezasDetalleLista({ piezas }: PiezasDetalleListaProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.textSecondary }]}>
        DETALLE DE PIEZAS
      </Text>
      {piezas.map((p, idx) => (
        <View
          key={p.id}
          style={[
            styles.card,
            { backgroundColor: theme.bgPrimary, borderColor: theme.border },
          ]}
        >
          <View style={styles.headerRow}>
            <Text
              style={[styles.nombre, { color: theme.textPrimary }]}
              numberOfLines={1}
            >
              {idx + 1}. {p.nombre_pieza}
            </Text>

            {/* 🔩 Badge de accesorio (solo si la pieza tiene uno) + badge de cantidad, alineados a la derecha */}
            <View style={styles.badgesGroup}>
              {p.tiene_accesorio && (
                <View
                  style={[
                    styles.accesorioBadge,
                    {
                      backgroundColor: `${theme.primary}1A`,
                      borderColor: theme.primary,
                    },
                  ]}
                >
                  <Ionicons
                    name="construct-outline"
                    size={11}
                    color={theme.primary}
                  />
                  <Text
                    style={[
                      styles.accesorioBadgeText,
                      { color: theme.primary },
                    ]}
                    numberOfLines={1}
                  >
                    Con accesorio
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.cantidadBadge,
                  { backgroundColor: `${theme.border}55` },
                ]}
              >
                <Text
                  style={[
                    styles.cantidadBadgeText,
                    { color: theme.textSecondary },
                  ]}
                >
                  x{p.cantidad} {p.cantidad === 1 ? "unidad" : "unidades"}
                </Text>
              </View>
            </View>
          </View>

          <EstadisticasPiezaRow
            pesoGramos={p.peso_gramos}
            tiempoHoras={p.tiempo_impresion_horas}
            tiempoMinutos={p.tiempo_impresion_minutos}
            compact
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 10, gap: 8 },
  title: { fontSize: 10, fontWeight: "700", letterSpacing: 0.6 },
  card: { borderWidth: 1, borderRadius: 10, padding: 10, gap: 8 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  nombre: { fontSize: 13, fontWeight: "700", flexShrink: 1 },
  badgesGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexShrink: 0,
  },
  accesorioBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  accesorioBadgeText: { fontSize: 10, fontWeight: "700" },
  cantidadBadge: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  cantidadBadgeText: { fontSize: 11, fontWeight: "600" },
});
