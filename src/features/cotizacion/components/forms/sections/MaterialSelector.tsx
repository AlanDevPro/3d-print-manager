// src/features/cotizacion/components/forms/sections/MaterialSelector.tsx
//
// 🆕 Vive DENTRO de PiezaCamposForm (uno por pieza), en vez de ser un
// paso global del formulario. Recibe el catálogo completo `materiales` y el
// peso de ESA pieza (`pesoPiezaGramos`); filtra el stock disponible con
// `obtenerMaterialesDisponiblesParaPeso`.

import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { EmptyStateCard } from "@/components/ui/EmptyStateCard";
import { SelectableChip } from "@/components/ui/SelectableChip";
import type { MaterialItem } from "@/features/cotizacion/types/formTypes";
import {
  MARGEN_STOCK_GRAMOS,
  obtenerMaterialesDisponiblesParaPeso,
  obtenerStockGramos,
} from "@/features/cotizacion/utils/validarSecuenciaCotizacion";
import { useTheme } from "@/hooks/useTheme";

interface MaterialSelectorProps {
  /** Catálogo completo de materiales de la empresa */
  materiales: MaterialItem[];
  filamentoId?: string;
  onSeleccionar: (id: string) => void;
  /** Peso en gramos de ESTA pieza (no el total de la cotización) */
  pesoPiezaGramos: number;
  disabled?: boolean;
}

export function MaterialSelector({
  materiales,
  filamentoId,
  onSeleccionar,
  pesoPiezaGramos,
  disabled = false,
}: MaterialSelectorProps) {
  const { theme } = useTheme();

  const materialesDisponibles = useMemo(
    () => obtenerMaterialesDisponiblesParaPeso(materiales, pesoPiezaGramos),
    [materiales, pesoPiezaGramos],
  );

  const materialesAgrupados = useMemo(() => {
    if (materialesDisponibles.length === 0) return {};
    return materialesDisponibles.reduce<Record<string, MaterialItem[]>>(
      (acc, mat: any) => {
        const tipo = (mat.tipo_material || mat.material || "Otros")
          .trim()
          .toUpperCase();
        if (!acc[tipo]) acc[tipo] = [];
        acc[tipo].push(mat);
        return acc;
      },
      {},
    );
  }, [materialesDisponibles]);

  const categorias = useMemo(
    () => Object.keys(materialesAgrupados),
    [materialesAgrupados],
  );
  const [categoriaActiva, setCategoriaActiva] = useState<string | null>(null);

  useEffect(() => {
    if (
      categorias.length > 0 &&
      (!categoriaActiva || !materialesAgrupados[categoriaActiva])
    ) {
      setCategoriaActiva(categorias[0]);
    } else if (categorias.length === 0 && categoriaActiva !== null) {
      setCategoriaActiva(null);
    }
  }, [categorias, categoriaActiva, materialesAgrupados]);

  useEffect(() => {
    if (!filamentoId) return;
    const sel: any = materialesDisponibles.find((m) => m.id === filamentoId);
    if (!sel) return;
    const tipo = (sel.tipo_material || sel.material || "Otros")
      .trim()
      .toUpperCase();
    setCategoriaActiva(tipo);
  }, [filamentoId, materialesDisponibles]);

  if (disabled) {
    return (
      <View style={styles.container}>
        <View style={styles.labelGroup}>
          <Ionicons name="cube-outline" size={16} color={theme.textSecondary} />
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Material / Filamento
          </Text>
        </View>
        <Text style={[styles.hintDisabled, { color: theme.textSecondary }]}>
          Ingresa el peso de la pieza para ver los materiales con stock
          disponible.
        </Text>
      </View>
    );
  }

  const pesoMinimoConMargen =
    pesoPiezaGramos > 0 ? pesoPiezaGramos + MARGEN_STOCK_GRAMOS : 0;

  if (materiales.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.labelGroup}>
          <Ionicons name="cube-outline" size={16} color={theme.danger} />
          <Text style={[styles.label, { color: theme.danger }]}>
            Material / Filamento
          </Text>
        </View>
        <EmptyStateCard
          icon="cube-outline"
          title="Sin filamentos activos en la empresa"
          description="No se encontraron filamentos activos para la empresa actual. Verifica la empresa seleccionada o el inventario."
          actionIcon="warning-outline"
          actionText="Revisa el inventario de materiales"
        />
      </View>
    );
  }

  if (materialesDisponibles.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.labelGroup}>
          <Ionicons name="cube-outline" size={16} color={theme.danger} />
          <Text style={[styles.label, { color: theme.danger }]}>
            Material / Filamento
          </Text>
        </View>
        <EmptyStateCard
          icon="alert-circle-outline"
          title="Sin filamentos con stock suficiente"
          description={`Esta pieza requiere ${pesoPiezaGramos}g (+${MARGEN_STOCK_GRAMOS}g de margen = ${pesoMinimoConMargen}g). No hay bobinas con esa cantidad disponible.`}
          actionIcon="warning-outline"
          actionText="Revisa el inventario de materiales"
        />
      </View>
    );
  }

  const coloresDisponibles = categoriaActiva
    ? materialesAgrupados[categoriaActiva] || []
    : [];

  return (
    <View style={styles.container}>
      <View style={styles.labelGroup}>
        <Ionicons name="cube-outline" size={16} color={theme.primary} />
        <Text style={[styles.label, { color: theme.textPrimary }]}>
          Material / Filamento
        </Text>
      </View>

      <View style={styles.hintRow}>
        <Ionicons name="scale-outline" size={13} color={theme.textSecondary} />
        <Text style={[styles.hintText, { color: theme.textSecondary }]}>
          Requerido: {pesoPiezaGramos}g + {MARGEN_STOCK_GRAMOS}g de margen ={" "}
          {pesoMinimoConMargen}g
        </Text>
      </View>

      <View style={styles.categoriesRow}>
        {categorias.map((cat) => {
          const isSelected = categoriaActiva === cat;
          const cantidad = materialesAgrupados[cat].length;
          return (
            <Pressable
              key={cat}
              style={[
                styles.categoryTab,
                {
                  backgroundColor: isSelected ? theme.primary : theme.bgSurface,
                  borderColor: isSelected ? theme.primary : theme.border,
                },
              ]}
              onPress={() => setCategoriaActiva(cat)}
            >
              <Ionicons
                name="layers-outline"
                size={14}
                color={isSelected ? "#FFFFFF" : theme.textSecondary}
              />
              <Text
                style={[
                  styles.categoryTabText,
                  { color: isSelected ? "#FFFFFF" : theme.textPrimary },
                ]}
              >
                {cat}
              </Text>
              <View
                style={[
                  styles.badgeCount,
                  {
                    backgroundColor: isSelected
                      ? "rgba(255,255,255,0.25)"
                      : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.badgeCountText,
                    { color: isSelected ? "#FFFFFF" : theme.textSecondary },
                  ]}
                >
                  {cantidad}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {categoriaActiva && (
        <View
          style={[
            styles.colorsCard,
            { backgroundColor: theme.bgPrimary, borderColor: theme.border },
          ]}
        >
          <View style={styles.chipsRow}>
            {coloresDisponibles.map((mat: any) => {
              const nombreMaterial =
                mat.nombre ?? mat.material ?? mat.tipo_material ?? "Material";
              const displayLabel = mat.color ? mat.color : nombreMaterial;
              const stock = obtenerStockGramos(mat);
              return (
                <SelectableChip
                  key={mat.id}
                  label={`${displayLabel}${stock ? ` · ${stock}g` : ""}`}
                  selected={filamentoId === mat.id}
                  onPress={() => onSeleccionar(mat.id)}
                  showIcon
                />
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 12 },
  labelGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 6,
  },
  label: { fontSize: 13, fontWeight: "700" },
  hintRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 10,
  },
  hintText: { fontSize: 11.5, fontWeight: "500" },
  hintDisabled: { fontSize: 12, fontStyle: "italic" },
  categoriesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  categoryTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  categoryTabText: { fontSize: 13, fontWeight: "700" },
  badgeCount: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 10 },
  badgeCountText: { fontSize: 10, fontWeight: "700" },
  colorsCard: { borderWidth: 1, borderRadius: 10, padding: 12 },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
