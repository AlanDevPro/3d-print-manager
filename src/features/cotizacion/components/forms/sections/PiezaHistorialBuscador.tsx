// src/features/cotizacion/components/forms/sections/PiezaHistorialBuscador.tsx
//
// 🆕 Reemplaza el formulario de campos de una pieza mientras está en modo
// "pieza ya cotizada": muestra por defecto las 5 cotizacion_items más
// recientes, con buscador por nombre. Al tocar una, se llena la pieza activa.

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    ActivityIndicator,
    Image,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { useCotizacionItemsHistorial } from "@/features/cotizacion/hooks/useCotizacionItemsHistorial";
import type { CotizacionItemHistorial } from "@/features/cotizacion/types";
import { useTheme } from "@/hooks/useTheme";

interface PiezaHistorialBuscadorProps {
  empresaId?: string | null;
  onSeleccionar: (item: CotizacionItemHistorial) => void;
  onCancelar: () => void;
}

export function PiezaHistorialBuscador({
  empresaId,
  onSeleccionar,
  onCancelar,
}: PiezaHistorialBuscadorProps) {
  const { theme } = useTheme();
  const {
    recientes,
    cargandoRecientes,
    query,
    resultadosBusqueda,
    buscando,
    buscar,
    error,
  } = useCotizacionItemsHistorial(empresaId);

  const hayBusqueda = query.trim().length > 0;
  const lista = hayBusqueda ? resultadosBusqueda : recientes;
  const cargando = hayBusqueda ? buscando : cargandoRecientes;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.bgSurface, borderColor: theme.border },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <Ionicons name="time-outline" size={18} color={theme.primary} />
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            Elegir pieza ya cotizada
          </Text>
        </View>
        <Pressable onPress={onCancelar} hitSlop={8}>
          <Text style={[styles.cancelar, { color: theme.primary }]}>
            Llenar manual
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.buscadorRow,
          { backgroundColor: theme.bgPrimary, borderColor: theme.border },
        ]}
      >
        <Ionicons name="search-outline" size={16} color={theme.textSecondary} />
        <TextInput
          style={[styles.buscadorInput, { color: theme.textPrimary }]}
          placeholder="Buscar por nombre de pieza..."
          placeholderTextColor={theme.textSecondary}
          value={query}
          onChangeText={buscar}
        />
      </View>

      {!hayBusqueda && (
        <Text style={[styles.subtitulo, { color: theme.textSecondary }]}>
          Últimas piezas cotizadas
        </Text>
      )}

      {cargando && (
        <View style={styles.centrado}>
          <ActivityIndicator size="small" color={theme.primary} />
        </View>
      )}

      {!cargando && error && (
        <Text style={[styles.mensajeVacio, { color: theme.danger }]}>
          {error}
        </Text>
      )}

      {!cargando && !error && lista.length === 0 && (
        <Text style={[styles.mensajeVacio, { color: theme.textSecondary }]}>
          {hayBusqueda
            ? "No se encontraron piezas con ese nombre."
            : "Todavía no tienes cotizaciones anteriores guardadas."}
        </Text>
      )}

      {!cargando &&
        lista.map((item) => (
          <Pressable
            key={item.id}
            style={[styles.itemRow, { borderColor: theme.border }]}
            onPress={() => onSeleccionar(item)}
          >
            {item.imagen_url ? (
              <Image
                source={{ uri: item.imagen_url }}
                style={styles.itemImagen}
              />
            ) : (
              <View
                style={[
                  styles.itemImagenPlaceholder,
                  { backgroundColor: theme.bgPrimary },
                ]}
              >
                <Ionicons
                  name="cube-outline"
                  size={18}
                  color={theme.textSecondary}
                />
              </View>
            )}

            <View style={styles.itemInfo}>
              <Text
                style={[styles.itemNombre, { color: theme.textPrimary }]}
                numberOfLines={1}
              >
                {item.nombre_pieza}
              </Text>
              <Text
                style={[styles.itemDetalle, { color: theme.textSecondary }]}
              >
                {item.peso_gramos}g · {item.tiempo_impresion_horas}h{" "}
                {item.tiempo_impresion_minutos}min
                {item.filamento_nombre ? ` · ${item.filamento_nombre}` : ""}
              </Text>
              {(item.tiene_accesorio || item.fecha) && (
                <Text
                  style={[styles.itemExtra, { color: theme.textSecondary }]}
                >
                  {item.tiene_accesorio
                    ? `Con accesorio: ${item.accesorio_nombre} · `
                    : ""}
                  {item.fecha ? new Date(item.fecha).toLocaleDateString() : ""}
                </Text>
              )}
            </View>

            <Ionicons
              name="chevron-forward"
              size={16}
              color={theme.textSecondary}
            />
          </Pressable>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 12, marginTop: 6 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  headerTitleGroup: { flexDirection: "row", alignItems: "center", gap: 7 },
  title: { fontSize: 14, fontWeight: "700" },
  cancelar: { fontSize: 12, fontWeight: "700" },
  buscadorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  buscadorInput: { flex: 1, fontSize: 13, padding: 0 },
  subtitulo: { fontSize: 12, fontWeight: "600", marginBottom: 8 },
  centrado: { paddingVertical: 16, alignItems: "center" },
  mensajeVacio: { fontSize: 12.5, textAlign: "center", paddingVertical: 14 },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  itemImagen: { width: 42, height: 42, borderRadius: 8 },
  itemImagenPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  itemInfo: { flex: 1 },
  itemNombre: { fontSize: 13.5, fontWeight: "700" },
  itemDetalle: { fontSize: 11.5, marginTop: 2 },
  itemExtra: { fontSize: 11, marginTop: 2 },
});
