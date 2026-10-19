import { spacing } from "@/constants/theme";
import { ThemeContext } from "@/context/ThemeContext";
import type { CotizacionWebValores } from "@/features/parametros/types";
import React, { useContext } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
    ParametroCampoNumero,
    ParametroCampoTexto,
} from "../../../components/ui/ParametroCampo";
import { RedesSocialesManager } from "./RedesSocialesManager";

export type { RedSocialItem } from "@/features/parametros/types";
export type { CotizacionWebValores };

interface CotizacionWebSectionProps {
  config: CotizacionWebValores;
  onChange: (cambios: Partial<CotizacionWebValores>) => void;
}

export function CotizacionWebSection({
  config,
  onChange,
}: CotizacionWebSectionProps) {
  const { theme } = useContext(ThemeContext);

  return (
    <View style={styles.container}>
      {/* Encabezado y vigencia */}
      <View style={[styles.sectionBlock, { borderBottomColor: theme.border }]}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Encabezado de la Cotización Web
        </Text>
        <View style={styles.fieldsGroup}>
          <ParametroCampoTexto
            label="Subtítulo de Encabezado"
            value={config.subtituloHeader ?? ""}
            onChange={(subtituloHeader) => onChange({ subtituloHeader })}
            placeholder="Ej: IMPRESIÓN 3D / SERVICIOS PRO"
          />

          <ParametroCampoNumero
            label="Días de Validez"
            value={config.diasValidezCotizacion ?? 15}
            onChange={(diasValidezCotizacion) =>
              onChange({ diasValidezCotizacion })
            }
            sufijo="días"
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Pie de página */}
      <View style={[styles.sectionBlock, { borderBottomColor: theme.border }]}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          Pie de Página y Condiciones
        </Text>
        <View style={styles.fieldsGroup}>
          <ParametroCampoTexto
            label="Mensaje de Agradecimiento / Leyenda"
            value={config.leyendaPiePagina ?? ""}
            onChange={(leyendaPiePagina) => onChange({ leyendaPiePagina })}
            placeholder="Ej: Gracias por confiar en nuestros servicios. Calidad y precisión en cada proyecto."
            multiline
          />
        </View>
      </View>

      {/* Redes sociales */}
      <View style={styles.lastSectionBlock}>
        <RedesSocialesManager
          redes={config.redesSociales ?? []}
          onChange={(redesSociales) => onChange({ redesSociales })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  sectionBlock: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing.md,
    marginBottom: spacing.sm,
  },
  lastSectionBlock: {
    paddingBottom: spacing.sm,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    marginBottom: spacing.sm,
  },
  fieldsGroup: {
    gap: spacing.sm,
  },
});
