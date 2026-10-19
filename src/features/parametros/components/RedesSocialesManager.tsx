import { radii, spacing } from "@/constants/theme";
import { ThemeContext } from "@/context/ThemeContext";
import type { RedSocialItem } from "@/features/parametros/types";
import {
    REDES_SOCIALES,
    normalizarUrlRed,
    obtenerMetaRed,
} from "@/features/parametros/utils/redesSocialesUtils";
import { Ionicons } from "@expo/vector-icons";
import React, { useContext } from "react";
import {
    Linking,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

export type { RedSocialItem };

type IoniconName = keyof typeof Ionicons.glyphMap;

interface RedesSocialesManagerProps {
  redes: RedSocialItem[];
  onChange: (nuevasRedes: RedSocialItem[]) => void;
}

export function RedesSocialesManager({
  redes,
  onChange,
}: RedesSocialesManagerProps) {
  const { theme } = useContext(ThemeContext);

  const disponiblesParaAgregar = REDES_SOCIALES.filter(
    (def) => !redes.some((r) => r.nombre.toLowerCase() === def.id),
  );

  const handleAgregarRed = (idDef: string) => {
    onChange([
      ...redes,
      { id: `${idDef}_${Date.now()}`, nombre: idDef, url: "" },
    ]);
  };

  const handleEliminarRed = (idRed: string) => {
    onChange(redes.filter((r) => r.id !== idRed));
  };

  const handleCambiarUrl = (idRed: string, url: string) => {
    onChange(redes.map((r) => (r.id === idRed ? { ...r, url } : r)));
  };

  const handleAbrirEnlace = async (nombre: string, valor: string) => {
    const url = normalizarUrlRed(nombre, valor);
    if (!url) return;
    try {
      if (await Linking.canOpenURL(url)) {
        await Linking.openURL(url);
      }
    } catch (error) {
      console.error("No se pudo abrir el enlace", error);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.labelSection, { color: theme.textPrimary }]}>
        Redes Sociales Visibles en la Cotización
      </Text>

      {redes.length === 0 && (
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>
          No hay redes seleccionadas.
        </Text>
      )}

      {redes.map((red) => {
        const meta = obtenerMetaRed(red.nombre);
        const urlFinal = normalizarUrlRed(red.nombre, red.url);

        return (
          <View
            key={red.id}
            style={[
              styles.fila,
              { backgroundColor: theme.bgSecondary, borderColor: theme.border },
            ]}
          >
            <View style={[styles.iconCircle, { backgroundColor: meta.color }]}>
              <Ionicons
                name={meta.icono as IoniconName}
                size={22}
                color="#FFFFFF"
              />
            </View>

            <View style={styles.filaCuerpo}>
              <Text style={[styles.nombreRed, { color: theme.textPrimary }]}>
                {meta.nombre}
              </Text>
              <TextInput
                value={red.url}
                onChangeText={(texto) => handleCambiarUrl(red.id, texto)}
                placeholder={meta.placeholder}
                placeholderTextColor={theme.textMuted}
                keyboardType={meta.teclado}
                autoCapitalize="none"
                autoCorrect={false}
                style={[
                  styles.input,
                  {
                    color: theme.textPrimary,
                    borderColor: theme.border,
                    backgroundColor: theme.bgSurface,
                  },
                ]}
              />
            </View>

            {urlFinal ? (
              <Pressable
                onPress={() => handleAbrirEnlace(red.nombre, red.url)}
                hitSlop={8}
                style={styles.accion}
              >
                <Ionicons
                  name="open-outline"
                  size={18}
                  color={theme.textMuted}
                />
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => handleEliminarRed(red.id)}
              hitSlop={8}
              style={styles.accion}
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={theme.error ?? "#ef4444"}
              />
            </Pressable>
          </View>
        );
      })}

      {disponiblesParaAgregar.length > 0 && (
        <View style={styles.sectionAgregar}>
          <Text style={[styles.subLabel, { color: theme.textMuted }]}>
            Toca una red para agregarla:
          </Text>
          <View style={styles.chipsContainer}>
            {disponiblesParaAgregar.map((disp) => (
              <Pressable
                key={disp.id}
                onPress={() => handleAgregarRed(disp.id)}
                style={[
                  styles.chip,
                  {
                    borderColor: disp.color,
                    backgroundColor: theme.bgSecondary,
                  },
                ]}
              >
                <Ionicons
                  name={disp.icono as IoniconName}
                  size={16}
                  color={
                    disp.id === "tiktok" || disp.id === "x"
                      ? theme.textPrimary
                      : disp.color
                  }
                />
                <Text style={[styles.chipText, { color: theme.textPrimary }]}>
                  {disp.nombre}
                </Text>
                <Ionicons name="add" size={16} color={theme.primary} />
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  labelSection: {
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 4,
  },
  fila: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  filaCuerpo: {
    flex: 1,
    gap: 4,
  },
  nombreRed: {
    fontSize: 12,
    fontWeight: "700",
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.sm ?? 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    fontSize: 13,
  },
  accion: {
    padding: 2,
  },
  sectionAgregar: {
    marginTop: spacing.xs,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: spacing.xs,
  },
  chipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: "dashed",
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
  },
  emptyText: {
    fontSize: 12,
    fontStyle: "italic",
  },
});
