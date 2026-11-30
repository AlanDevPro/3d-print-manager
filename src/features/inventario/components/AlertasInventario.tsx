import { AlertCard } from "@/components/ui/AlertCard";
import type { AppTheme } from "@/components/ui/types";
import { COLOR_ALERTA, COLOR_DANGER } from "@/constants/colors";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { Filamento, Impresora, SubPestanaInventario } from "../types";

type Props = {
  theme: AppTheme;
  tab: SubPestanaInventario;
  filamentosBajoStock: Filamento[];
  impresorasLista: Impresora[];
  onSelectFilamento?: (filamento: Filamento) => void;
  onSelectImpresora?: (impresora: Impresora) => void;
};

const HORAS_ALERTA_MANTENIMIENTO = 24;

const formatearHorasYMinutos = (horasTotales: number) => {
  const hrs = Math.floor(horasTotales);
  const min = Math.round((horasTotales - hrs) * 60);
  return `${hrs}h ${min}m`;
};

export function AlertasInventario({
  theme,
  tab,
  filamentosBajoStock,
  impresorasLista,
  onSelectFilamento,
  onSelectImpresora,
}: Props) {
  const impresorasConAlerta = impresorasLista.filter(
    (imp) =>
      imp.vidaUtilHoras - imp.horasUsoTotal <= HORAS_ALERTA_MANTENIMIENTO,
  );

  if (tab === "filamentos" && filamentosBajoStock.length > 0) {
    return (
      <View style={styles.seccion}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          {filamentosBajoStock.map((f) => (
            <AlertCard
              key={f.id}
              theme={theme}
              color={COLOR_DANGER}
              icono="alert-circle"
              titulo={f.tipo}
              subtitulo={f.color}
              medida={`${f.stockGramos}g`}
              total={`${f.umbralBajoStock}g`}
              onPress={() => onSelectFilamento?.(f)}
            />
          ))}
        </ScrollView>
      </View>
    );
  }

  if (tab === "impresoras" && impresorasConAlerta.length > 0) {
    return (
      <View style={styles.seccion}>
        <View style={styles.encabezado}>
          <Ionicons name="build-outline" size={16} color={COLOR_ALERTA} />
          <Text style={[styles.encabezadoTexto, { color: COLOR_ALERTA }]}>
            Impresoras próximas a mantenimiento (≤ 24h restantes)
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
        >
          {impresorasConAlerta.map((imp) => (
            <AlertCard
              key={imp.id}
              theme={theme}
              color={COLOR_ALERTA}
              icono="time-outline"
              titulo={imp.marca}
              subtitulo={imp.modelo}
              medida={formatearHorasYMinutos(imp.horasUsoTotal)}
              total={`${imp.vidaUtilHoras} hrs`}
              medidaResaltada={false}
              onPress={() => onSelectImpresora?.(imp)}
            />
          ))}
        </ScrollView>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  seccion: { marginBottom: 12 },
  scroll: { paddingHorizontal: 16, gap: 10 },
  encabezado: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  encabezadoTexto: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
});
