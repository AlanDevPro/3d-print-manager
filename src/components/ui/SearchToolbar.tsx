import React from "react";
import { StyleSheet, View } from "react-native";
import { AddIconButton } from "./AddIconButton";
import { SearchBar } from "./SearchBar";
import { ToolbarIconButton } from "./ToolbarIconButton";
import type { AppTheme, IconName } from "./types";

export type ToolbarFiltro = {
  id: string;
  icono: IconName;
  activo?: boolean;
  onPress: () => void;
  accesibilidad?: string;
};

export type ToolbarAgregar = {
  icono: IconName;
  onPress: () => void;
  accesibilidad?: string;
};

type Props = {
  theme: AppTheme;
  busqueda: string;
  onCambiarBusqueda: (texto: string) => void;
  placeholder: string;
  filtros?: ToolbarFiltro[];
  agregar?: ToolbarAgregar;
};

/** [ buscador ][ filtro ][ filtro ][ + agregar ] */
export function SearchToolbar({
  theme,
  busqueda,
  onCambiarBusqueda,
  placeholder,
  filtros = [],
  agregar,
}: Props) {
  return (
    <View style={styles.fila}>
      <SearchBar
        theme={theme}
        value={busqueda}
        onChangeText={onCambiarBusqueda}
        placeholder={placeholder}
      />
      {filtros.map((f) => (
        <ToolbarIconButton
          key={f.id}
          theme={theme}
          icono={f.icono}
          activo={f.activo}
          onPress={f.onPress}
          accesibilidad={f.accesibilidad}
        />
      ))}
      {agregar && (
        <AddIconButton
          theme={theme}
          icono={agregar.icono}
          onPress={agregar.onPress}
          accesibilidad={agregar.accesibilidad}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", gap: 6 },
});
