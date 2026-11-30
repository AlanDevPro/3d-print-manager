import { ALPHA, UI, conAlpha } from "@/constants/uiTokens";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { AppTheme, IconName } from "./types";

type Props = {
  theme?: AppTheme;
  icono?: IconName;
  titulo: string;
  /** Descripción breve del panel (qué se gestiona aquí). */
  descripcion?: string;
  /** Alias compatible con pantallas que pasen `subtitulo`. */
  subtitulo?: string;
  /** Pill junto al título, ej. "12 pedidos". */
  etiqueta?: string;
  /** Botones a la derecha (HeaderIconButton, etc.). */
  acciones?: React.ReactNode;
  /** Color de acento del icono. Por defecto theme.primary. */
  color?: string;
  /** Muestra un botón de retroceso a la izquierda del header. */
  onBack?: () => void;
  /** Reservado por compatibilidad con llamadas previas. */
  safeArea?: boolean;
};

export function ScreenHeader({
  theme,
  icono = "apps-outline",
  titulo,
  descripcion,
  subtitulo,
  etiqueta,
  acciones,
  color,
  onBack,
}: Props) {
  const { theme: contextTheme } = useTheme();
  const activeTheme = theme ?? contextTheme;
  const acento = color ?? activeTheme?.primary ?? "#3B82F6";
  const textoPrimario = activeTheme?.textPrimary ?? "#FFFFFF";
  const textoSecundario = activeTheme?.textSecondary ?? "#94A3B8";
  const superficie = activeTheme?.bgSurface ?? "rgba(148, 163, 184, 0.12)";
  const borde = activeTheme?.border ?? "rgba(148, 163, 184, 0.25)";
  const textoDescripcion = descripcion ?? subtitulo;

  return (
    <View style={styles.fila}>
      {!!onBack && (
        <Pressable
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Volver al panel principal"
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: superficie,
              borderColor: borde,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={textoPrimario} />
        </Pressable>
      )}

      <View
        style={[
          styles.iconoCaja,
          { backgroundColor: conAlpha(acento, ALPHA.suave) },
        ]}
      >
        <Ionicons name={icono} size={22} color={acento} />
      </View>

      <View style={styles.textos}>
        <View style={styles.tituloFila}>
          <Text
            style={[styles.titulo, { color: textoPrimario }]}
            numberOfLines={1}
          >
            {titulo}
          </Text>
          {!!etiqueta && (
            <View
              style={[
                styles.pill,
                { backgroundColor: conAlpha(acento, ALPHA.suave) },
              ]}
            >
              <Text style={[styles.pillTexto, { color: acento }]}>
                {etiqueta}
              </Text>
            </View>
          )}
        </View>
        {!!textoDescripcion && (
          <Text
            style={[styles.descripcion, { color: textoSecundario }]}
            numberOfLines={2}
          >
            {textoDescripcion}
          </Text>
        )}
      </View>

      {!!acciones && <View style={styles.acciones}>{acciones}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  iconoCaja: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { flex: 1, gap: 2 },
  tituloFila: { flexDirection: "row", alignItems: "center", gap: 8 },
  titulo: {
    fontSize: UI.tipografia.titulo,
    fontWeight: "800",
    flexShrink: 1,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: UI.radio.pill,
  },
  pillTexto: { fontSize: 11, fontWeight: "700" },
  descripcion: { fontSize: UI.tipografia.descripcion, lineHeight: 16 },
  acciones: { flexDirection: "row", alignItems: "center", gap: 8 },
});
