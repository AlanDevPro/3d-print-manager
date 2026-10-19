import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { paleta, type AppTheme } from "../../utils/paleta";

export type OpcionChip = { id: string; label: string; color?: string | null };

type Props = {
  theme: AppTheme;
  etiqueta: string;
  opciones: OpcionChip[];
  valor: string | null;
  onChange: (id: string | null) => void;
  vacio?: string;
  extra?: React.ReactNode;
};

export function ChipSelector({
  theme,
  etiqueta,
  opciones,
  valor,
  onChange,
  vacio = "No hay opciones disponibles",
  extra,
}: Props) {
  const c = paleta(theme);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: c.textoSecundario }]}>
        {etiqueta}
      </Text>

      {opciones.length === 0 ? (
        <Text style={[styles.vacio, { color: c.textoSecundario }]}>{vacio}</Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.fila}
        >
          {opciones.map((o) => {
            const activo = o.id === valor;
            return (
              <Pressable
                key={o.id}
                onPress={() => onChange(activo ? null : o.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: activo ? c.primario : c.superficie,
                    borderColor: activo ? c.primario : c.borde,
                  },
                ]}
              >
                {o.color ? (
                  <View style={[styles.punto, { backgroundColor: o.color }]} />
                ) : null}
                <Text
                  style={[
                    styles.chipTexto,
                    { color: activo ? c.textoSobrePrimario : c.texto },
                  ]}
                >
                  {o.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {extra}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6, marginTop: 6 },
  label: { fontSize: 12, fontWeight: "600" },
  vacio: { fontSize: 12 },
  fila: { gap: 8, paddingVertical: 2 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  punto: { width: 9, height: 9, borderRadius: 5 },
  chipTexto: { fontSize: 13, fontWeight: "600" },
});