import { COLOR_DANGER, COLOR_OK } from "@/constants/colors";
import { ALPHA, UI, conAlpha } from "@/constants/uiTokens";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    DimensionValue,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import type { AppTheme, IconName } from "../types";
import { Sparkline } from "./Sparkline";
import type { KpiItem, KpiTendenciaTipo } from "./types";

type Props = {
  theme: AppTheme;
  item: KpiItem;
  ancho?: DimensionValue;
};

const ICONO_TENDENCIA: Record<KpiTendenciaTipo, IconName> = {
  positiva: "trending-up",
  negativa: "trending-down",
  neutra: "remove-outline",
};

/** Icono grande + valor + etiqueta + contexto/tendencia. Para Dashboard / Finanzas. */
export function KpiCardDetallada({ theme, item, ancho = 172 }: Props) {
  const tendencia = item.tendencia;
  const colorTendencia = !tendencia
    ? theme.textSecondary
    : tendencia.tipo === "positiva"
      ? COLOR_OK
      : tendencia.tipo === "negativa"
        ? COLOR_DANGER
        : theme.textSecondary;

  return (
    <Pressable
      disabled={!item.onPress}
      onPress={item.onPress}
      style={[
        styles.card,
        {
          width: ancho,
          backgroundColor: theme.bgSecondary,
          borderColor: conAlpha(theme.border, ALPHA.borde),
        },
      ]}
    >
      <View style={styles.filaSuperior}>
        <View
          style={[
            styles.iconoCaja,
            { backgroundColor: conAlpha(item.color, ALPHA.suave) },
          ]}
        >
          <Ionicons name={item.icono} size={22} color={item.color} />
        </View>
        {!!item.serie && <Sparkline data={item.serie} color={colorTendencia} />}
      </View>

      <View style={styles.textos}>
        <Text
          style={[styles.valor, { color: theme.textPrimary }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {item.valor}
        </Text>
        <Text
          style={[styles.label, { color: theme.textSecondary }]}
          numberOfLines={2}
        >
          {item.label}
        </Text>
      </View>

      {tendencia ? (
        <View style={styles.pie}>
          <Ionicons
            name={ICONO_TENDENCIA[tendencia.tipo]}
            size={14}
            color={colorTendencia}
          />
          <Text
            style={[styles.pieTexto, { color: colorTendencia }]}
            numberOfLines={1}
          >
            {tendencia.texto}
          </Text>
        </View>
      ) : !!item.detalle ? (
        <Text
          style={[styles.detalle, { color: theme.textSecondary }]}
          numberOfLines={1}
        >
          {item.detalle}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: UI.radio.tarjeta + 4,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  filaSuperior: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconoCaja: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { gap: 2 },
  valor: { fontSize: 22, fontWeight: "800" },
  label: { fontSize: 13 },
  pie: { flexDirection: "row", alignItems: "center", gap: 5 },
  pieTexto: { fontSize: 12, fontWeight: "700", flexShrink: 1 },
  detalle: { fontSize: 12 },
});
