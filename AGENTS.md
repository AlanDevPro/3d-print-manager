// src/components/ui/parametros/DrawerSection.tsx
import { radii, spacing } from "@/constants/theme";
import { ThemeContext } from "@/context/ThemeContext";
import { Ionicons } from "@expo/vector-icons";
import React, { useContext } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

interface DrawerSectionProps {
icon: keyof typeof Ionicons.glyphMap;
titulo: string;
abierto: boolean;
onToggle: () => void;
children: React.ReactNode;
}

export function DrawerSection({
icon,
titulo,
abierto,
onToggle,
children,
}: DrawerSectionProps) {
const { theme } = useContext(ThemeContext);

return (
<View
style={[
styles.sectionContainer,
{ backgroundColor: theme.bgSurface, borderColor: theme.border },
]} >
<Pressable style={styles.sectionHeader} onPress={onToggle}>
<View style={styles.sectionHeaderTitleRow}>
<Ionicons name={icon} size={18} color={theme.primary} />
<Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
{titulo}
</Text>
</View>
<Ionicons
name={abierto ? "chevron-up" : "chevron-down"}
size={18}
color={theme.textMuted}
/>
</Pressable>
{abierto && <View style={styles.sectionBody}>{children}</View>}
</View>
);
}

const styles = StyleSheet.create({
sectionContainer: {
marginHorizontal: spacing.md,
marginTop: spacing.sm,
borderRadius: radii.md,
borderWidth: StyleSheet.hairlineWidth,
overflow: "hidden",
},
sectionHeader: {
flexDirection: "row",
alignItems: "center",
justifyContent: "space-between",
padding: spacing.sm + 2,
},
sectionHeaderTitleRow: {
flexDirection: "row",
alignItems: "center",
gap: spacing.xs + 2,
},
sectionTitle: { fontSize: 13, fontWeight: "600" },
sectionBody: {
paddingHorizontal: spacing.sm + 2,
paddingBottom: spacing.sm + 2,
gap: spacing.xs,
},
});

import { drawerWidth, radii, spacing } from "@/constants/theme";
import { useConfiguracionTaller } from "@/context/ConfiguracionTallerContext";
import { ThemeContext } from "@/context/ThemeContext";
import { parametrosService } from "@/features/parametros/services/parametrosService";
import {
ConfigParametros,
EspecificacionMaquina,
ImpresoraDepreciacion,
PARAMETROS_VACIOS,
TarifasMoneda,
} from "@/features/parametros/types";
import React, { useContext, useEffect, useRef, useState } from "react";
import {
Alert,
Animated,
Dimensions,
Easing,
Modal,
Pressable,
ScrollView,
StyleSheet,
Text,
View,
} from "react-native";
import {
CotizacionWebSection,
CotizacionWebValores,
} from "./CotizacionWebSection";
import { DepreciacionSection } from "./DepreciacionSection";
import { DrawerSection } from "./DrawerSection";
import { EnvioSection } from "./EnvioSection";
import { ManoObraSection } from "./ManoObraSection";
import { RespaldoSection } from "./RespaldoSection";
import { TarifasSection } from "./TarifasSection";

export interface ParametrosDrawerProps {
visible: boolean;
onClose: () => void;
empresaId?: string | null;
initialParametros?: ConfigParametros;
impresoras?: EspecificacionMaquina[];
onSave?: (parametrosGuardados: ConfigParametros) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const ANCHO_DRAWER = Math.min(drawerWidth, SCREEN_WIDTH \* 0.86);

export function ParametrosDrawer({
visible,
onClose,
empresaId,
impresoras: propsImpresoras,
onSave,
}: ParametrosDrawerProps) {
const { theme } = useContext(ThemeContext);

const {
parametros: contextParametros,
impresorasRaw,
recargar,
} = useConfiguracionTaller();

const [guardando, setGuardando] = useState(false);
const [parametros, setParametros] = useState<
ConfigParametros & { cotizacionWeb?: CotizacionWebValores }

> (contextParametros ?? PARAMETROS_VACIOS);
> const [seccionAbierta, setSeccionAbierta] = useState<number | null>(1);

// Sincroniza y normaliza campos devueltos en snake_case o camelCase
useEffect(() => {
if (!visible) return;
if (contextParametros) {
setParametros({
...contextParametros,
tarifas: {
...contextParametros.tarifas,
monedaPrincipal:
contextParametros.tarifas?.monedaPrincipal ??
(contextParametros as any)?.moneda ??
"BOB",
tarifaElectricaKwh:
contextParametros.tarifas?.tarifaElectricaKwh ??
(contextParametros as any)?.costo_kwh ??
0,
reglasMargen:
contextParametros.tarifas?.reglasMargen ??
(contextParametros as any)?.reglas_margen ??
[],
},
});
} else {
setParametros(PARAMETROS_VACIOS);
}
}, [visible, contextParametros]);

const coleccionOrigen =
(propsImpresoras && propsImpresoras.length > 0 ? propsImpresoras : null) ??
(impresorasRaw && impresorasRaw.length > 0 ? impresorasRaw : null) ??
parametros.impresoras ??
[];

const listaImpresorasEfectiva: EspecificacionMaquina[] = coleccionOrigen.map(
(item: any) => ({
...item,
id: item.id || String(Math.random()),
nombre: item.modelo || item.nombre || "Impresora 3D",
potenciaWatts: Number(item.potenciaWatts ?? item.potencia_watts ?? 150),
}),
);

const impresorasParaDepreciacion: ImpresoraDepreciacion[] =
coleccionOrigen.map((item: any) => ({
id: item.id || String(Math.random()),
nombre: item.modelo || item.nombre || "Impresora 3D",
costo: Number(item.costo ?? item.costo_compra ?? 0),
horasImpresas: Number(item.horasImpresas ?? item.horas_uso_total ?? 0),
vidaUtilHoras: Number(item.vidaUtilHoras ?? item.vida_util_horas ?? 3000),
potenciaWatts: Number(item.potenciaWatts ?? item.potencia_watts ?? 150),
costoMantenimientoHora: Number(
item.costoMantenimientoHora ?? item.costo_mantenimiento_hora ?? 0.5,
),
}));

const translateX = useRef(new Animated.Value(ANCHO_DRAWER)).current;

useEffect(() => {
Animated.timing(translateX, {
toValue: visible ? 0 : ANCHO_DRAWER,
duration: 260,
easing: Easing.out(Easing.cubic),
useNativeDriver: true,
}).start();
}, [visible, translateX]);

const actualizarSeccion = <
K extends keyof (ConfigParametros & {
cotizacionWeb?: CotizacionWebValores;
}),

> (

    seccion: K,
    cambios: Partial<
      NonNullable<
        (ConfigParametros & { cotizacionWeb?: CotizacionWebValores })[K]
      >
    >,

) => {
setParametros((prev) => {
const valorPrevio = (prev[seccion] ?? {}) as object;
return {
...prev,
[seccion]: { ...valorPrevio, ...cambios },
};
});
};

const costoHoraBD = Number(
parametros?.manoObra?.costoHora ??
(parametros as any)?.costo_mano_obra_hora ??
0,
);

const sueldoMensualActual = Number(
parametros?.manoObra?.sueldoMensual ??
(parametros as any)?.sueldo_mensual ??
0,
);

const tiempoInvertidoActual = Number(
parametros?.manoObra?.tiempoInvertidoMinutos ??
(parametros as any)?.tiempo_dedicacion_minutos ??
0,
);

const avanzadosActuales = {
costoOperativoFijoMensual:
parametros?.avanzados?.costoOperativoFijoMensual ?? 0,
tasaFalloDefectoPct: parametros?.avanzados?.tasaFalloDefectoPct ?? 10,
impuestoPct: parametros?.avanzados?.impuestoPct ?? 0,
margenGananciaDefectoPct:
parametros?.avanzados?.margenGananciaDefectoPct ?? 30,
};

const tarifasActuales: TarifasMoneda = {
monedaPrincipal:
parametros?.tarifas?.monedaPrincipal ??
(parametros as any)?.moneda ??
("BOB" as const),
tarifaElectricaKwh:
parametros?.tarifas?.tarifaElectricaKwh ??
(parametros as any)?.costo_kwh ??
0,
reglasMargen:
parametros?.tarifas?.reglasMargen ??
(parametros as any)?.reglas_margen ??
[],
};

const handleGuardar = async () => {
if (!empresaId) {
Alert.alert(
"No se pudo guardar",
"No se identificó una empresa activa vinculada.",
);
return;
}

    const costoHoraCalculadoFinal =
      sueldoMensualActual > 0 ? sueldoMensualActual / 160 : costoHoraBD;

    const manoObraPrevia = (parametros.manoObra ?? {}) as object;
    const avanzadosPrevios = (parametros.avanzados ?? {}) as object;

    const parametrosActualizados: ConfigParametros & Record<string, any> = {
      ...parametros,
      costo_mano_obra_hora: costoHoraCalculadoFinal,
      sueldo_mensual: sueldoMensualActual,
      tiempo_dedicacion_minutos: tiempoInvertidoActual,
      tarifas: {
        ...parametros.tarifas,
        ...tarifasActuales,
      },
      manoObra: {
        ...manoObraPrevia,
        sueldoMensual: sueldoMensualActual,
        tiempoInvertidoMinutos: tiempoInvertidoActual,
        costoHora: costoHoraCalculadoFinal,
      },
      avanzados: {
        ...avanzadosPrevios,
        ...avanzadosActuales,
      },
    };

    setGuardando(true);
    try {
      await parametrosService.saveConfiguracion(
        empresaId,
        parametrosActualizados,
      );

      const impresorasEditadas = parametrosActualizados.impresoras ?? [];
      await Promise.all(
        impresorasEditadas
          .filter((imp) => imp.id && !imp.id.startsWith("0."))
          .map((imp) => parametrosService.saveImpresora(empresaId, imp)),
      );

      await recargar();

      if (onSave) onSave(parametrosActualizados);
      onClose();
    } catch (err: any) {
      Alert.alert(
        "Error al guardar",
        err?.message ?? "No se pudieron guardar los parámetros.",
      );
    } finally {
      setGuardando(false);
    }

};

const toggleSeccion = (id: number) => {
setSeccionAbierta((prev) => (prev === id ? null : id));
};

return (
<Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
<View style={styles.overlayContainer}>
<Pressable
style={[
styles.overlay,
{ backgroundColor: theme.modalOverlay ?? "rgba(0,0,0,0.5)" },
]}
onPress={guardando ? undefined : onClose}
/>

        <Animated.View
          style={[
            styles.drawer,
            {
              width: ANCHO_DRAWER,
              backgroundColor: theme.bgPrimary,
              transform: [{ translateX }],
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              ⚙️ Configuración de Cotización y Taller
            </Text>
            <Pressable onPress={onClose} hitSlop={12} disabled={guardando}>
              <Text style={{ color: theme.textPrimary }}>✕</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <DrawerSection
              icon="cash-outline"
              titulo="1. Tarifas y Moneda"
              abierto={seccionAbierta === 1}
              onToggle={() => toggleSeccion(1)}
            >
              <TarifasSection
                tarifas={tarifasActuales}
                empresaId={empresaId}
                impresoras={listaImpresorasEfectiva}
                onChange={(cambios) => actualizarSeccion("tarifas", cambios)}
              />
            </DrawerSection>

            <DrawerSection
              icon="hammer-outline"
              titulo="2. Costos de Mano de Obra"
              abierto={seccionAbierta === 2}
              onToggle={() => toggleSeccion(2)}
            >
              <ManoObraSection
                tiempoInvertidoMinutos={tiempoInvertidoActual}
                sueldoMensual={sueldoMensualActual}
                costoHoraBaseDatos={costoHoraBD}
                monedaPrincipal={tarifasActuales.monedaPrincipal}
                onChangeTiempo={(tiempoInvertidoMinutos) =>
                  actualizarSeccion("manoObra", { tiempoInvertidoMinutos })
                }
                onChangeSueldo={(sueldoMensual) =>
                  actualizarSeccion("manoObra", { sueldoMensual })
                }
              />
            </DrawerSection>

            <DrawerSection
              icon="print-outline"
              titulo="3. Depreciación y Mantenimiento"
              abierto={seccionAbierta === 3}
              onToggle={() => toggleSeccion(3)}
            >
              <DepreciacionSection
                impresoras={impresorasParaDepreciacion}
                monedaPrincipal={tarifasActuales.monedaPrincipal}
                tarifaElectricaKwh={tarifasActuales.tarifaElectricaKwh}
              />
            </DrawerSection>

            <DrawerSection
              icon="cube-outline"
              titulo="4. Costos y Métodos de Envío"
              abierto={seccionAbierta === 4}
              onToggle={() => toggleSeccion(4)}
            >
              <EnvioSection
                envio={parametros?.envio ?? {}}
                empresaId={empresaId}
                onChange={(cambios) => actualizarSeccion("envio", cambios)}
              />
            </DrawerSection>

            <DrawerSection
              icon="document-text-outline"
              titulo="5. Personalización de Cotización Web"
              abierto={seccionAbierta === 5}
              onToggle={() => toggleSeccion(5)}
            >
              <CotizacionWebSection
                config={parametros?.cotizacionWeb ?? parametros?.pdf ?? {}}
                onChange={(cambios) =>
                  actualizarSeccion("cotizacionWeb", cambios)
                }
              />
            </DrawerSection>

            <DrawerSection
              icon="cloud-upload-outline"
              titulo="6. Respaldo y Exportación"
              abierto={seccionAbierta === 6}
              onToggle={() => toggleSeccion(6)}
            >
              <RespaldoSection
                respaldo={parametros?.respaldo ?? {}}
                onChange={(cambios) => actualizarSeccion("respaldo", cambios)}
              />
            </DrawerSection>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <Pressable
              style={[
                styles.boton,
                { backgroundColor: theme.bgSecondary },
                guardando && styles.botonDeshabilitado,
              ]}
              onPress={onClose}
              disabled={guardando}
            >
              <Text
                style={[
                  styles.botonSecundarioTexto,
                  { color: theme.textMuted },
                ]}
              >
                Cancelar
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.boton,
                { backgroundColor: theme.primary },
                guardando && styles.botonDeshabilitado,
              ]}
              onPress={handleGuardar}
              disabled={guardando}
            >
              <Text
                style={[
                  styles.botonPrimarioTexto,
                  { color: theme.textPrimary },
                ]}
              >
                {guardando ? "Guardando..." : "Guardar cambios"}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>

);
}

const styles = StyleSheet.create({
overlayContainer: {
flex: 1,
flexDirection: "row",
justifyContent: "flex-end",
},
overlay: { ...StyleSheet.absoluteFill },
drawer: {
height: "100%",
borderTopLeftRadius: radii.lg,
borderBottomLeftRadius: radii.lg,
overflow: "hidden",
},
header: {
flexDirection: "row",
alignItems: "center",
justifyContent: "space-between",
paddingHorizontal: spacing.md,
paddingVertical: spacing.md,
borderBottomWidth: StyleSheet.hairlineWidth,
},
headerTitle: {
fontSize: 15,
fontWeight: "700",
flex: 1,
marginRight: spacing.sm,
},
scroll: { flex: 1 },
scrollContent: { paddingBottom: spacing.lg },
footer: {
flexDirection: "row",
gap: spacing.sm,
padding: spacing.md,
borderTopWidth: StyleSheet.hairlineWidth,
},
boton: {
flex: 1,
borderRadius: radii.md,
paddingVertical: spacing.sm + 2,
alignItems: "center",
justifyContent: "center",
},
botonDeshabilitado: {
opacity: 0.6,
},
botonSecundarioTexto: { fontWeight: "600" },
botonPrimarioTexto: { fontWeight: "700" },
});

// src/features/parametros/components/CotizacionWebSection.tsx
import { spacing } from "@/constants/theme";
import { ThemeContext } from "@/context/ThemeContext";
import React, { useContext } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
ParametroCampoNumero,
ParametroCampoTexto,
} from "../../../components/ui/ParametroCampo";
import { RedesSocialesManager, RedSocialItem } from "./RedesSocialesManager";

export interface CotizacionWebValores {
nombreComercial?: string;
subtituloHeader?: string; // Ej: "IMPRESIÓN 3D"
diasValidezCotizacion?: number;
moneda?: string; // Ej: "Bs" o "USD"

leyendaPiePagina?: string; // Ej: "Gracias por confiar en nuestros servicios..."

// Redes Sociales Dinámicas (Array de objetos)
redesSociales?: RedSocialItem[];
}

interface CotizacionWebSectionProps {
config: CotizacionWebValores;
onChange: (cambios: Partial<CotizacionWebValores>) => void;
}

export function CotizacionWebSection({
config,
onChange,
}: CotizacionWebSectionProps) {
const { theme } = useContext(ThemeContext);

// Redes por defecto si está vacío al inicializar
const redesActuales = config.redesSociales ?? [
{ id: "1", nombre: "whatsapp", url: "" },
{ id: "2", nombre: "instagram", url: "" },
{ id: "3", nombre: "facebook", url: "" },
{ id: "4", nombre: "tiktok", url: "" },
];

return (
<View style={styles.container}>
{/_ SECCIÓN 1: Encabezado y Vigencia _/}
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

      {/* SECCIÓN 2: Pie de Página y Leyenda */}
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

      {/* SECCIÓN 3: Canales de Redes Sociales Interactivos */}
      <View style={styles.lastSectionBlock}>
        <RedesSocialesManager
          redes={redesActuales}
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

// src/features/parametros/components/RedesSocialesManager.tsx
import { spacing } from "@/constants/theme";
import { ThemeContext } from "@/context/ThemeContext";
import React, { useContext } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

export interface RedSocialItem {
id: string;
nombre: string; // "whatsapp", "instagram", "facebook", "tiktok", etc.
url: string;
}

interface RedesSocialesManagerProps {
redes: RedSocialItem[];
onChange: (nuevasRedes: RedSocialItem[]) => void;
}

const REDES_DISPONIBLES_DEFAULT = [
{ id: "whatsapp", nombre: "WhatsApp", icono: "💬" },
{ id: "instagram", nombre: "Instagram", icono: "📸" },
{ id: "facebook", nombre: "Facebook", icono: "📘" },
{ id: "tiktok", nombre: "TikTok", icono: "🎵" },
];

export function RedesSocialesManager({
redes,
onChange,
}: RedesSocialesManagerProps) {
const { theme } = useContext(ThemeContext);

// Filtra las redes disponibles que aún no han sido agregadas
const redesDisponiblesParaAgregar = REDES_DISPONIBLES_DEFAULT.filter(
(def) => !redes.some((r) => r.nombre.toLowerCase() === def.id),
);

const handleAgregarRed = (idDef: string) => {
const nuevaRed: RedSocialItem = {
id: String(Date.now()),
nombre: idDef,
url: "", // Toma la URL precargada de tu base de datos o estado global
};
onChange([...redes, nuevaRed]);
};

const handleEliminarRed = (idRed: string) => {
const filtradas = redes.filter((r) => r.id !== idRed);
onChange(filtradas);
};

const handleAbrirEnlace = async (url: string) => {
if (!url) return;
try {
const supported = await Linking.canOpenURL(url);
if (supported) {
await Linking.openURL(url);
}
} catch (error) {
console.error("No se pudo abrir el enlace", error);
}
};

const obtenerIcono = (nombre: string) => {
switch (nombre.toLowerCase()) {
case "whatsapp":
return "💬";
case "instagram":
return "📸";
case "facebook":
return "📘";
case "tiktok":
return "🎵";
default:
return "🌐";
}
};

return (
<View style={styles.container}>
<Text style={[styles.labelSection, { color: theme.textPrimary }]}>
Redes Sociales Visibles en la Cotización
</Text>

      {/* FILA PRINCIPAL: ÍCONOS DE REDES ACTIVAS */}
      <View style={styles.filaIconsContainer}>
        {redes.map((red) => (
          <View key={red.id} style={styles.iconWrapper}>
            {/* Ícono interactivo principal */}
            <Pressable
              style={[
                styles.iconCircle,
                {
                  backgroundColor: theme.bgSecondary,
                  borderColor: theme.border,
                },
              ]}
              onPress={() => handleAbrirEnlace(red.url)}
              hitSlop={4}
            >
              <Text style={styles.emojiIcon}>{obtenerIcono(red.nombre)}</Text>
            </Pressable>

            {/* Insignia superior para quitar (✕) */}
            <Pressable
              style={[
                styles.badgeButton,
                styles.deleteBadge,
                { backgroundColor: theme.error ?? "#ef4444" },
              ]}
              onPress={() => handleEliminarRed(red.id)}
              hitSlop={8}
            >
              <Text style={styles.badgeText}>✕</Text>
            </Pressable>
          </View>
        ))}

        {/* Indicador visual cuando no hay ninguna red seleccionada */}
        {redes.length === 0 && (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            No hay redes seleccionadas.
          </Text>
        )}
      </View>

      {/* FILA INFERIOR: SELECCIONAR / AGREGAR NUEVAS REDES (+)} */}
      {redesDisponiblesParaAgregar.length > 0 && (
        <View style={styles.sectionAgregar}>
          <Text style={[styles.subLabel, { color: theme.textMuted }]}>
            Toca una red para agregarla:
          </Text>
          <View style={styles.filaIconsContainer}>
            {redesDisponiblesParaAgregar.map((disp) => (
              <View key={disp.id} style={styles.iconWrapper}>
                <Pressable
                  style={[
                    styles.iconCircle,
                    styles.addIconCircle,
                    {
                      backgroundColor: theme.bgSecondary,
                      borderColor: theme.border,
                    },
                  ]}
                  onPress={() => handleAgregarRed(disp.id)}
                  hitSlop={4}
                >
                  <Text style={styles.emojiIcon}>{disp.icono}</Text>

                  {/* Insignia superior para agregar (+) */}
                  <View
                    style={[
                      styles.badgeButton,
                      styles.addBadge,
                      { backgroundColor: theme.primary },
                    ]}
                  >
                    <Text style={styles.badgeText}>+</Text>
                  </View>
                </Pressable>
              </View>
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
filaIconsContainer: {
flexDirection: "row",
flexWrap: "wrap",
alignItems: "center",
gap: spacing.md,
},
iconWrapper: {
position: "relative",
width: 48,
height: 48,
justifyContent: "center",
alignItems: "center",
},
iconCircle: {
width: 44,
height: 44,
borderRadius: 22,
borderWidth: 1,
alignItems: "center",
justifyContent: "center",
elevation: 2,
shadowColor: "#000",
shadowOffset: { width: 0, height: 1 },
shadowOpacity: 0.15,
shadowRadius: 2,
},
addIconCircle: {
borderStyle: "dashed",
},
emojiIcon: {
fontSize: 20,
},
badgeButton: {
position: "absolute",
top: 0,
right: 0,
width: 18,
height: 18,
borderRadius: 9,
alignItems: "center",
justifyContent: "center",
elevation: 3,
shadowColor: "#000",
shadowOffset: { width: 0, height: 1 },
shadowOpacity: 0.2,
shadowRadius: 1,
},
deleteBadge: {},
addBadge: {},
badgeText: {
color: "#FFFFFF",
fontSize: 10,
fontWeight: "800",
lineHeight: 12,
},
subLabel: {
fontSize: 12,
fontWeight: "500",
marginBottom: spacing.xs,
},
sectionAgregar: {
marginTop: spacing.xs,
},
emptyText: {
fontSize: 12,
fontStyle: "italic",
},
});

// src/features/parametros/hooks/useParametros.ts
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../../supabase/client";
import { parametrosService } from "../services/parametrosService";
import {
PARAMETROS_VACIOS,
ParametrosOperativos,
ReglaMargenGanancia,
} from "../types";

interface UseParametrosResult {
parametros: ParametrosOperativos | null;
cargando: boolean;
guardando: boolean;
error: string | null;
actualizarSeccion: <K extends keyof ParametrosOperativos>(
seccion: K,
valores: Partial<ParametrosOperativos[K]>,
) => void;
guardarCambios: () => Promise<void>;
recargar: () => Promise<void>;
// Métodos reactivos expuestos para mutaciones optimistas
agregarRegla: (regla: Omit<ReglaMargenGanancia, "id">) => Promise<void>;
eliminarRegla: (reglaId: string) => Promise<void>;
}

export function useParametros(empresaId: string | null): UseParametrosResult {
const [parametros, setParametros] = useState<ParametrosOperativos | null>(
null,
);
const [cargando, setCargando] = useState(true);
const [guardando, setGuardando] = useState(false);
const [error, setError] = useState<string | null>(null);

// 1. Carga inicial remota/local
const cargar = useCallback(async () => {
if (!empresaId) {
setCargando(false);
return;
}

    setCargando(true);
    setError(null);

    try {
      const data = await parametrosService.getParametros(empresaId);
      setParametros(data);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error al cargar parámetros";
      setError(msg);
      setParametros({ ...PARAMETROS_VACIOS, empresaId });
    } finally {
      setCargando(false);
    }

}, [empresaId]);

// 2. Suscripción en Tiempo Real con Supabase Realtime
useEffect(() => {
cargar();

    if (!empresaId) return;

    const channel = supabase
      .channel(`parametros-empresa-${empresaId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "configuracion_empresa",
          filter: `empresa_id=eq.${empresaId}`,
        },
        () => cargar(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "impresoras",
          filter: `empresa_id=eq.${empresaId}`,
        },
        () => cargar(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "reglas_margen_ganancia",
          filter: `empresa_id=eq.${empresaId}`,
        },
        () => cargar(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };

}, [empresaId, cargar]);

// 3. Mutación Local para Formulario Temporal
const actualizarSeccion = useCallback<
UseParametrosResult["actualizarSeccion"]

> ((seccion, valores) => {

    setParametros((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [seccion]: { ...(prev[seccion] as object), ...valores },
      };
    });

}, []);

// 4. Guardado Principal
const guardarCambios = useCallback(async () => {
if (!parametros || !empresaId) return;

    setGuardando(true);
    setError(null);
    try {
      await parametrosService.saveConfiguracion(empresaId, parametros);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Error al guardar parámetros";
      setError(msg);
      throw e;
    } finally {
      setGuardando(false);
    }

}, [parametros, empresaId]);

// 5. Mutaciones Reactivas Optimistas para Reglas
const agregarRegla = useCallback(
async (regla: Omit<ReglaMargenGanancia, "id">) => {
if (!empresaId) return;
try {
const nuevaRegla = await parametrosService.addReglaMargen(
empresaId,
regla,
);
setParametros((prev) => {
if (!prev) return prev;
const reglasActuales = prev.tarifas?.reglasMargen ?? [];
return {
...prev,
tarifas: {
...prev.tarifas,
monedaPrincipal: prev.tarifas?.monedaPrincipal ?? "BOB",
tarifaElectricaKwh: prev.tarifas?.tarifaElectricaKwh ?? 0.8,
reglasMargen: [...reglasActuales, nuevaRegla],
},
};
});
} catch (e) {
await cargar();
throw e;
}
},
[empresaId, cargar],
);

const eliminarRegla = useCallback(
async (reglaId: string) => {
try {
setParametros((prev) => {
if (!prev) return prev;
const reglasActuales = prev.tarifas?.reglasMargen ?? [];
return {
...prev,
tarifas: {
...prev.tarifas,
monedaPrincipal: prev.tarifas?.monedaPrincipal ?? "BOB",
tarifaElectricaKwh: prev.tarifas?.tarifaElectricaKwh ?? 0.8,
reglasMargen: reglasActuales.filter((r) => r.id !== reglaId),
},
};
});
await parametrosService.deleteReglaMargen(reglaId);
} catch (e) {
await cargar();
throw e;
}
},
[cargar],
);

return {
parametros,
cargando,
guardando,
error,
actualizarSeccion,
guardarCambios,
recargar: cargar,
agregarRegla,
eliminarRegla,
};
}

import {
ImpresoraDepreciacion,
PARAMETROS_VACIOS,
ParametrosOperativos,
ReglaMargenGanancia,
esMonedaValida,
} from "../types";

export function mapDbToParametros(
config: any,
impresorasDb: any[],
reglasDb: any[],
): ParametrosOperativos {
// 🟢 Mapeo simplificado sin rangos
const reglasMargen: ReglaMargenGanancia[] = (reglasDb || []).map((r) => ({
id: String(r.id ?? ""),
nombre: String(r.nombre ?? "Sin nombre"),
porcentaje: Number(r.margen_ganancia_pct ?? 0),
}));

const impresoras: ImpresoraDepreciacion[] = (impresorasDb || []).map((i) => ({
id: String(i.id ?? ""),
nombre: [i.marca, i.modelo].filter(Boolean).join(" ") || "Impresora 3D",
costo: Number(i.costo_compra ?? 0),
horasImpresas: Number(i.horas_uso_total ?? 0),
vidaUtilHoras: Number(i.vida_util_horas ?? 3000),
potenciaWatts: Number(i.potencia_watts ?? 150),
costoMantenimientoHora: Number(i.costo_mantenimiento_hora ?? 0.5),
}));

const monedaDb = config?.moneda ?? "BOB";
const monedaPrincipal = esMonedaValida(monedaDb) ? monedaDb : "BOB";

const resultado: ParametrosOperativos = {
id: config?.empresa_id ? String(config.empresa_id) : undefined,
empresaId: config?.empresa_id ? String(config.empresa_id) : null,
tarifas: {
monedaPrincipal,
tarifaElectricaKwh: Number(config?.costo_kwh ?? 0.8),
reglasMargen,
},
// 💡 Lectura correcta directa de la base de datos hacia el estado de la app
manoObra: {
sueldoMensual: Number(config?.sueldo_mensual ?? 0),
tiempoInvertidoMinutos: Number(config?.tiempo_dedicacion_minutos ?? 0),
costoHora: Number(config?.costo_mano_obra_hora ?? 0),
},
impresoras,
envio: { ...PARAMETROS_VACIOS.envio },
pdf: {
...PARAMETROS_VACIOS.pdf,
diasValidezCotizacion: Number(config?.dias_validez_cotizacion ?? 15),
},
respaldo: { ...PARAMETROS_VACIOS.respaldo },
avanzados: {
costoOperativoFijoMensual: Number(
config?.costo_operativo_fijo_mensual ?? 0,
),
tasaFalloDefectoPct: Number(config?.tasa_fallo_defecto_pct ?? 10),
impuestoPct: Number(config?.impuesto_pct ?? 0),
margenGananciaDefectoPct: Number(
config?.margen_ganancia_defecto_pct ?? 30,
),
},
};

return resultado;
}

export function mapParametrosToDbConfig(
empresaId: string,
parametros: ParametrosOperativos,
) {
const sueldo = parametros.manoObra?.sueldoMensual ?? 0;
const horasMes = 160;
const costoHoraManoObra =
sueldo > 0 ? sueldo / horasMes : (parametros.manoObra?.costoHora ?? 0);

return {
empresa_id: empresaId,
costo_kwh: parametros.tarifas?.tarifaElectricaKwh ?? 0.8,
costo_mano_obra_hora: Number(costoHoraManoObra.toFixed(2)),
horas_laborables_mes: horasMes,
moneda: parametros.tarifas?.monedaPrincipal ?? "BOB",
// 💡 Inclusión obligatoria de los nuevos campos para que viajen a Supabase
sueldo_mensual: sueldo,
tiempo_dedicacion_minutos: parametros.manoObra?.tiempoInvertidoMinutos ?? 0,
costo_operativo_fijo_mensual:
parametros.avanzados?.costoOperativoFijoMensual ?? 0,
tasa_fallo_defecto_pct: parametros.avanzados?.tasaFalloDefectoPct ?? 10,
impuesto_pct: parametros.avanzados?.impuestoPct ?? 0,
margen_ganancia_defecto_pct:
parametros.avanzados?.margenGananciaDefectoPct ?? 30,
updated_at: new Date().toISOString(),
};
}

export function mapImpresoraToDb(
empresaId: string,
impresora: ImpresoraDepreciacion,
) {
return {
empresa_id: empresaId,
costo_compra: impresora.costo,
vida_util_horas: impresora.vidaUtilHoras,
potencia_watts: impresora.potenciaWatts,
costo_mantenimiento_hora: impresora.costoMantenimientoHora,
};
}

//src/features/parametros/services/parametrosService.ts
import { supabase } from "../../../../supabase/client";
import {
mapDbToParametros,
mapImpresoraToDb,
} from "../mappers/parametrosMapper";
import {
ImpresoraDepreciacion,
PARAMETROS_VACIOS,
ParametrosOperativos,
ReglaMargenGanancia,
} from "../types";

export const parametrosService = {
async getParametros(empresaId: string): Promise<ParametrosOperativos> {
if (!empresaId) {
console.error("❌ parametrosService.getParametros: empresaId vacío.");
}

    const [configRes, impresorasRes, reglasRes] = await Promise.all([
      supabase
        .from("configuracion_empresa")
        .select("*")
        .eq("empresa_id", empresaId)
        .maybeSingle(),
      supabase
        .from("impresoras")
        .select("*")
        .eq("empresa_id", empresaId)
        .eq("activa", true),
      supabase
        .from("reglas_margen_ganancia")
        .select("*")
        .eq("empresa_id", empresaId)
        .order("nombre", { ascending: true }),
    ]);

    if (configRes.error)
      console.error("❌ configuracion_empresa:", configRes.error);
    if (impresorasRes.error)
      console.error("❌ impresoras:", impresorasRes.error);
    if (reglasRes.error)
      console.error("❌ reglas_margen_ganancia:", reglasRes.error);

    const impresorasData = impresorasRes.data || [];
    const reglasData = reglasRes.data || [];

    if (
      !configRes.data &&
      impresorasData.length === 0 &&
      reglasData.length === 0
    ) {
      return { ...PARAMETROS_VACIOS, empresaId };
    }

    return mapDbToParametros(configRes.data, impresorasData, reglasData);

},

async saveConfiguracion(empresaId: string, parametros: ParametrosOperativos) {
// 💡 Mapeo limpio asegurando únicamente las columnas existentes en la tabla 'configuracion_empresa'
const dbPayload = {
empresa_id: empresaId,
moneda: parametros.tarifas?.monedaPrincipal ?? "BOB",
costo_kwh: parametros.tarifas?.tarifaElectricaKwh,
costo_mano_obra_hora:
parametros.costo_mano_obra_hora ?? parametros.manoObra?.costoHora,
sueldo_mensual: parametros.manoObra?.sueldoMensual ?? 0,
tiempo_dedicacion_minutos:
parametros.manoObra?.tiempoInvertidoMinutos ?? 0,
updated_at: new Date().toISOString(),
};

    const { error } = await supabase
      .from("configuracion_empresa")
      .upsert(dbPayload, { onConflict: "empresa_id" });

    if (error) throw error;

},

async saveImpresora(empresaId: string, impresora: ImpresoraDepreciacion) {
const payload = mapImpresoraToDb(empresaId, impresora);
const { data, error } = await supabase
.from("impresoras")
.update(payload)
.eq("id", impresora.id)
.eq("empresa_id", empresaId)
.select()
.single();

    if (error) throw error;
    return data;

},

async addReglaMargen(
empresaId: string,
regla: Omit<ReglaMargenGanancia, "id">,
): Promise<ReglaMargenGanancia> {
const { data, error } = await supabase
.from("reglas_margen_ganancia")
.insert({
empresa_id: empresaId,
nombre: regla.nombre,
margen_ganancia_pct: regla.porcentaje,
})
.select()
.single();

    if (error) throw error;

    return {
      id: String(data.id),
      nombre: String(data.nombre),
      porcentaje: Number(data.margen_ganancia_pct),
    };

},

async updateReglaMargen(
reglaId: string,
regla: Partial<Omit<ReglaMargenGanancia, "id">>,
): Promise<ReglaMargenGanancia> {
const updatePayload: Record<string, any> = {};
if (regla.nombre !== undefined) updatePayload.nombre = regla.nombre;
if (regla.porcentaje !== undefined)
updatePayload.margen_ganancia_pct = regla.porcentaje;

    const { data, error } = await supabase
      .from("reglas_margen_ganancia")
      .update(updatePayload)
      .eq("id", reglaId)
      .select()
      .single();

    if (error) throw error;

    return {
      id: String(data.id),
      nombre: String(data.nombre),
      porcentaje: Number(data.margen_ganancia_pct),
    };

},

async deleteReglaMargen(reglaId: string): Promise<void> {
const { error } = await supabase
.from("reglas_margen_ganancia")
.delete()
.eq("id", reglaId);

    if (error) throw error;

},
};

export const MONEDAS_DISPONIBLES = ["BOB", "USD", "EUR"] as const;

export type MonedaCodigo = (typeof MONEDAS_DISPONIBLES)[number];

export interface DetalleMoneda {
codigo: MonedaCodigo;
simbolo: string;
nombre: string;
}

export const METADATA_MONEDAS: Record<MonedaCodigo, DetalleMoneda> = {
BOB: { codigo: "BOB", simbolo: "Bs.", nombre: "Boliviano" },
USD: { codigo: "USD", simbolo: "$", nombre: "Dólar Estadounidense" },
EUR: { codigo: "EUR", simbolo: "€", nombre: "Euro" },
};

// 🟢 Nuevo modelo adaptado a la tabla sin rangos
export interface ReglaMargenGanancia {
id: string;
nombre: string;
porcentaje: number;
}

export interface TarifasMoneda {
monedaPrincipal?: MonedaCodigo;
tarifaElectricaKwh?: number;
reglasMargen?: ReglaMargenGanancia[];
}

export interface CostosManoObra {
tiempoInvertidoMinutos?: number;
sueldoMensual?: number;
costoHora?: number;
}

export interface ImpresoraDepreciacion {
id: string;
nombre: string;
costo: number;
horasImpresas: number;
vidaUtilHoras: number;
potenciaWatts: number;
costoMantenimientoHora: number;
}

export interface TarifasEnvio {
recogidaLocal?: number;
envioLocalDelivery?: number;
envioNacionalCourier?: number;
}

export interface PersonalizacionPdf {
encabezadoPdf?: string;
piePaginaPdf?: string;
mostrarDesgloseTecnicoCliente?: boolean;
diasValidezCotizacion?: number;
}

export interface RespaldoExportacion {
backupNubeActivo?: boolean;
}

export interface ParametrosAvanzados {
costoOperativoFijoMensual?: number;
tasaFalloDefectoPct?: number;
impuestoPct?: number;
margenGananciaDefectoPct?: number;
}

export interface EspecificacionMaquina {
id: string;
nombre: string;
potenciaWatts?: number;
[key: string]: unknown;
}

export interface ConfigParametros {
tarifas?: TarifasMoneda;
manoObra?: CostosManoObra;
impresoras?: ImpresoraDepreciacion[];
envio?: TarifasEnvio;
pdf?: PersonalizacionPdf;
respaldo?: RespaldoExportacion;
avanzados?: ParametrosAvanzados;
costo_mano_obra_hora?: number;
}

export type ParametrosOperativos = ConfigParametros & {
id?: string;
empresaId?: string | null;
updatedAt?: string;
};

export const PARAMETROS_VACIOS: ConfigParametros = {
tarifas: {
monedaPrincipal: "BOB",
tarifaElectricaKwh: 0.8,
reglasMargen: [],
},
manoObra: {
tiempoInvertidoMinutos: 0,
sueldoMensual: 0,
costoHora: 0,
},
impresoras: [],
envio: {
recogidaLocal: 0,
envioLocalDelivery: 0,
envioNacionalCourier: 0,
},
pdf: {
encabezadoPdf: "",
piePaginaPdf: "",
mostrarDesgloseTecnicoCliente: false,
diasValidezCotizacion: 15,
},
respaldo: {
backupNubeActivo: true,
},
avanzados: {
costoOperativoFijoMensual: 0,
tasaFalloDefectoPct: 10,
impuestoPct: 0,
margenGananciaDefectoPct: 30,
},
};

export function esMonedaValida(codigo: string): codigo is MonedaCodigo {
return MONEDAS_DISPONIBLES.includes(codigo as MonedaCodigo);
}

// src/features/cotizacion/hooks/useCotizacion.ts
//
// 🆕 Cambios de fondo:
// 1) `form.filamento_id` (global) desapareció: ahora cada pieza tiene su
// propio `filamento_id` (types/index.ts debe tenerlo en PiezaFormState).
// 2) Nuevo flujo "pieza ya cotizada": `agregarPiezaDesdeHistorial`,
// `aplicarPiezaDeHistorial`, `cancelarBusquedaHistorial` y el set
// `piezasPendientesHistorial` (qué piezas están mostrando el buscador
// en vez del formulario normal).
// 3) `agregarPieza` se dividió en `agregarPiezaNueva` (antes "Otra pieza")
// y `agregarPiezaDesdeHistorial`.

import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClientes } from "@/features/clientes/hooks/useClientes";
import { useMaterialesTaller } from "@/features/materiales/hooks/useMaterialesTaller";
import { useCallback, useEffect, useRef, useState } from "react";
import { guardarCotizacion } from "../services/cotizacionService";
import type {
CotizacionItemHistorial,
CotizarFormState,
PiezaFormState,
ResultadoCotizacion,
} from "../types";
import { calcularCotizacion } from "../utils/calcularCotizacion";

const initialForm: CotizarFormState = {
cliente_id: "",
nombre_cliente: "",
telefono_cliente: "",
impresora_id: "",
regla_margen_id: "",
margen_ganancia_pct: "",
porcentaje_riesgo: "0",
precio_personalizacion: "0",
precio_mayorista: "",
precio_minorista: "",
tiempo_preparacion_minutos: "0",
tiempo_postprocesado_minutos: "0",
imagen_referencia: "",
notas: "",
};

// Campos del form que invalidan el resultado (ya NO incluye filamento_id:
// ahora vive en cada pieza y se controla en updatePiezaField).
const CAMPOS_QUE_AFECTAN_CALCULO: ReadonlySet<keyof CotizarFormState> = new Set(
[
"impresora_id",
"regla_margen_id",
"margen_ganancia_pct",
"porcentaje_riesgo",
"precio_personalizacion",
"tiempo_preparacion_minutos",
"tiempo_postprocesado_minutos",
],
);

const crearPiezaVacia = (numero: number): PiezaFormState => ({
id: `pieza_${Date.now()}_${numero}`,
nombre_pieza: "",
peso_gramos: "",
cantidad: "1",
tiempo_impresion_horas: "",
tiempo_impresion_minutos: "0",
foto_pieza: "",
filamento_id: "",
tiene_accesorio: "false",
accesorio_nombre: "",
accesorio_costo_unitario: "",
accesorio_descripcion: "",
});

export function useCotizacion() {
const { user } = useAuth();

const {
empresaId,
materiales: filamentos,
impresoras,
configuracion: config,
reglasMargen,
cargando: cargandoTaller,
error: errorTaller,
recargar: recargarTaller,
} = useMaterialesTaller();

const {
clientes,
cargando: cargandoClientes,
crearCliente,
buscarPorTelefono,
recargar: recargarClientes,
} = useClientes();

const [form, setForm] = useState<CotizarFormState>(initialForm);
const [piezas, setPiezas] = useState<PiezaFormState[]>([crearPiezaVacia(1)]);
const [piezaActivaId, setPiezaActivaId] = useState<string>(piezas[0].id);
const [resultado, setResultado] = useState<ResultadoCotizacion | null>(null);

// 🆕 Piezas que están en modo "buscar en el historial" (aún sin llenar).
const [piezasPendientesHistorial, setPiezasPendientesHistorial] = useState<
Set<string>

> (new Set());

const [calculando, setCalculando] = useState<boolean>(false);
const [guardando, setGuardando] = useState<boolean>(false);
const [error, setError] = useState<string | null>(null);

useEffect(() => {
if (errorTaller) setError(errorTaller);
}, [errorTaller]);

const tiempoPreparacionTocadoManual = useRef(false);

const updateField = useCallback(
(field: keyof CotizarFormState, value: string) => {
if (field === "tiempo_preparacion_minutos") {
tiempoPreparacionTocadoManual.current = true;
}

      setForm((prev) => {
        if (
          (field === "nombre_cliente" || field === "telefono_cliente") &&
          prev.cliente_id
        ) {
          return { ...prev, [field]: value, cliente_id: "" };
        }
        return { ...prev, [field]: value };
      });

      if (CAMPOS_QUE_AFECTAN_CALCULO.has(field)) {
        setResultado(null);
      }
    },
    [],

);

useEffect(() => {
if (!config) return;
if (tiempoPreparacionTocadoManual.current) return;

    const minutosDedicacionReal = Number(config.tiempo_dedicacion_minutos) || 0;
    const valorComoTexto = String(minutosDedicacionReal);

    setForm((prev) => {
      if (prev.tiempo_preparacion_minutos === valorComoTexto) return prev;
      return { ...prev, tiempo_preparacion_minutos: valorComoTexto };
    });

    setResultado(null);

}, [config?.tiempo_dedicacion_minutos]);

/\*_ Si la impresora seleccionada desaparece del catálogo, se limpia la selección. _/
useEffect(() => {
setForm((prev) => {
const impresoraSigueExistiendo =
!prev.impresora_id ||
impresoras.some((i) => i.id === prev.impresora_id);
if (impresoraSigueExistiendo) return prev;
return { ...prev, impresora_id: "" };
});
}, [impresoras]);

/\*\*

- 🆕 Igual, pero por pieza: si el filamento elegido en una pieza deja de
- existir en el catálogo, se limpia SOLO el filamento de esa pieza.
  \*/
  useEffect(() => {
  setPiezas((prev) => {
  let cambio = false;
  const next = prev.map((p) => {
  if (
  p.filamento_id &&
  !filamentos.some((f) => f.id === p.filamento_id)
  ) {
  cambio = true;
  return { ...p, filamento_id: "" };
  }
  return p;
  });
  return cambio ? next : prev;
  });
  }, [filamentos]);

const limpiarResultado = useCallback(() => setResultado(null), []);

const updatePiezaField = useCallback(
(id: string, field: keyof Omit<PiezaFormState, "id">, value: string) => {
setPiezas((prev) =>
prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
);
setResultado(null);
},
[],
);

/\*_ "Nueva pieza": formulario en blanco para llenar a mano. _/
const agregarPiezaNueva = useCallback(() => {
setPiezas((prev) => {
const nueva = crearPiezaVacia(prev.length + 1);
setPiezaActivaId(nueva.id);
return [...prev, nueva];
});
setResultado(null);
}, []);

/\*_ "Pieza ya cotizada": crea la pieza y la marca para mostrar el buscador de historial. _/
const agregarPiezaDesdeHistorial = useCallback(() => {
setPiezas((prev) => {
const nueva = crearPiezaVacia(prev.length + 1);
setPiezaActivaId(nueva.id);
setPiezasPendientesHistorial((set) => new Set(set).add(nueva.id));
return [...prev, nueva];
});
setResultado(null);
}, []);

/\*_ El usuario eligió una pieza del historial: se llenan sus campos. _/
const aplicarPiezaDeHistorial = useCallback(
(id: string, item: CotizacionItemHistorial) => {
setPiezas((prev) =>
prev.map((p) =>
p.id === id
? {
...p,
nombre_pieza: item.nombre_pieza,
peso_gramos: String(item.peso_gramos),
tiempo_impresion_horas: String(item.tiempo_impresion_horas),
tiempo_impresion_minutos: String(item.tiempo_impresion_minutos),
foto_pieza: item.imagen_url || "",
filamento_id: item.filamento_id || "",
tiene_accesorio: item.tiene_accesorio ? "true" : "false",
accesorio_nombre: item.accesorio_nombre || "",
accesorio_costo_unitario: item.accesorio_costo_unitario
? String(item.accesorio_costo_unitario)
: "",
accesorio_descripcion: item.accesorio_descripcion || "",
}
: p,
),
);
setPiezasPendientesHistorial((set) => {
const next = new Set(set);
next.delete(id);
return next;
});
setResultado(null);
},
[],
);

/\*_ El usuario canceló la búsqueda en el historial: pasa a llenar la pieza a mano. _/
const cancelarBusquedaHistorial = useCallback((id: string) => {
setPiezasPendientesHistorial((set) => {
const next = new Set(set);
next.delete(id);
return next;
});
}, []);

const eliminarPieza = useCallback(
(id: string) => {
setPiezas((prev) => {
if (prev.length <= 1) return prev;
const idx = prev.findIndex((p) => p.id === id);
const nuevas = prev.filter((p) => p.id !== id);
if (piezaActivaId === id) {
const nuevoIdx = Math.max(0, idx - 1);
setPiezaActivaId(nuevas[nuevoIdx].id);
}
return nuevas;
});
setPiezasPendientesHistorial((set) => {
if (!set.has(id)) return set;
const next = new Set(set);
next.delete(id);
return next;
});
setResultado(null);
},
[piezaActivaId],
);

const seleccionarPieza = useCallback((id: string) => {
setPiezaActivaId(id);
}, []);

const validar = useCallback((): string | null => {
if (!form.impresora_id) return "Selecciona una impresora";
if (piezas.length === 0) return "Agrega al menos una pieza";

    for (let i = 0; i < piezas.length; i++) {
      const p = piezas[i];
      const etiqueta = p.nombre_pieza?.trim() || `Pieza ${i + 1}`;
      if (!Number(p.peso_gramos) || Number(p.peso_gramos) <= 0) {
        return `${etiqueta}: ingresa un peso válido (g)`;
      }
      if (!Number(p.cantidad) || Number(p.cantidad) <= 0) {
        return `${etiqueta}: ingresa una cantidad válida`;
      }
      const horas = Number(p.tiempo_impresion_horas) || 0;
      const minutos = Number(p.tiempo_impresion_minutos) || 0;
      if (horas <= 0 && minutos <= 0) {
        return `${etiqueta}: ingresa un tiempo de impresión válido`;
      }
      if (!p.foto_pieza) {
        return `${etiqueta}: toma una foto de la pieza antes de calcular`;
      }
      if (!p.filamento_id) {
        return `${etiqueta}: selecciona el material/filamento de esta pieza`;
      }
      if (p.tiene_accesorio === "true") {
        if (!p.accesorio_nombre?.trim()) {
          return `${etiqueta}: escribe el nombre del accesorio o quítalo`;
        }
        if (
          !Number(p.accesorio_costo_unitario) ||
          Number(p.accesorio_costo_unitario) <= 0
        ) {
          return `${etiqueta}: ingresa un costo unitario válido para el accesorio`;
        }
      }
    }
    return null;

}, [form.impresora_id, piezas]);

const calcular = useCallback(() => {
if (!config) {
setError(
"No se cargó la configuración de la empresa. Revisa Parámetros del Taller.",
);
return;
}

    const errorValidacion = validar();
    if (errorValidacion) {
      setError(errorValidacion);
      setResultado(null);
      return;
    }

    setError(null);
    setCalculando(true);

    try {
      const impresora = impresoras.find((i) => i.id === form.impresora_id);
      if (!impresora) {
        throw new Error("No se encontró la impresora seleccionada.");
      }

      const esMargenManualValido =
        form.margen_ganancia_pct !== "" &&
        form.margen_ganancia_pct !== null &&
        form.margen_ganancia_pct !== undefined &&
        !isNaN(Number(form.margen_ganancia_pct)) &&
        Number(form.margen_ganancia_pct) > 0;

      const margenOverride = esMargenManualValido
        ? Number(form.margen_ganancia_pct)
        : undefined;

      const res = calcularCotizacion(
        {
          piezas: piezas.map((p) => ({
            id: p.id,
            nombre_pieza: p.nombre_pieza || "Pieza 3D",
            cantidad: Number(p.cantidad),
            peso_gramos: Number(p.peso_gramos),
            tiempo_impresion_horas: Number(p.tiempo_impresion_horas) || 0,
            tiempo_impresion_minutos: Number(p.tiempo_impresion_minutos) || 0,
            filamento_id: p.filamento_id,
            tiene_accesorio: p.tiene_accesorio === "true",
            accesorio_nombre: p.accesorio_nombre || undefined,
            accesorio_costo_unitario: Number(p.accesorio_costo_unitario) || 0,
            accesorio_descripcion: p.accesorio_descripcion || undefined,
          })),
          tiempo_preparacion_minutos: Number(
            form.tiempo_preparacion_minutos || 0,
          ),
          tiempo_postprocesado_minutos: Number(
            form.tiempo_postprocesado_minutos || 0,
          ),
          impresora,
          filamentos, // 🆕 catálogo completo — cada pieza resuelve su propio material adentro
          porcentaje_riesgo: Number(form.porcentaje_riesgo || 0),
          precio_personalizacion: Number(form.precio_personalizacion || 0),
          regla_margen_id: form.regla_margen_id,
          precio_mayorista: form.precio_mayorista
            ? Number(form.precio_mayorista)
            : undefined,
          precio_minorista: form.precio_minorista
            ? Number(form.precio_minorista)
            : undefined,
        },
        config,
        reglasMargen,
        margenOverride,
      );

      setResultado(res);
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : "Error al calcular la cotización";
      setError(msg);
      setResultado(null);
    } finally {
      setCalculando(false);
    }

}, [config, form, piezas, impresoras, filamentos, reglasMargen, validar]);

const resolverClienteId = useCallback(async (): Promise<string | null> => {
if (form.cliente_id) return form.cliente_id;

    const nombre = form.nombre_cliente.trim();
    if (!nombre) return null;

    if (form.telefono_cliente.trim()) {
      const existente = buscarPorTelefono(form.telefono_cliente.trim());
      if (existente) return existente.id;
    }

    const nuevo = await crearCliente({
      nombre,
      telefono: form.telefono_cliente.trim() || null,
      empresa_id: empresaId,
    } as Parameters<typeof crearCliente>[0]);

    return nuevo?.id ?? null;

}, [
form.cliente_id,
form.nombre_cliente,
form.telefono_cliente,
empresaId,
buscarPorTelefono,
crearCliente,
]);

const guardar = useCallback(
async (extraData?: { cliente_id?: string }): Promise<any> => {
if (!user || !resultado) return null;

      setGuardando(true);
      setError(null);

      try {
        const clienteId = extraData?.cliente_id || (await resolverClienteId());

        const respuestaBD = await guardarCotizacion({
          userId: user.id,
          empresaId: empresaId ?? undefined,
          clienteId,
          clienteNombre: form.nombre_cliente || "Cliente General",
          clienteContacto: form.telefono_cliente || null,
          notas: form.notas || null,
          impresoraId: form.impresora_id,
          tiempoPreparacionMinutos: Number(
            form.tiempo_preparacion_minutos || 0,
          ),
          tiempoPostprocesadoMinutos: Number(
            form.tiempo_postprocesado_minutos || 0,
          ),
          costoDisenoTotal: resultado.precio_personalizacion ?? 0,
          resultado,
          piezasFotos: piezas.map((p) => ({
            id: p.id,
            fotoUri: p.foto_pieza || null,
          })),
        });

        tiempoPreparacionTocadoManual.current = false;

        const nuevaPiezaInicial = crearPiezaVacia(1);
        setForm({
          ...initialForm,
          tiempo_preparacion_minutos: config
            ? String(Number(config.tiempo_dedicacion_minutos) || 0)
            : initialForm.tiempo_preparacion_minutos,
        });
        setPiezas([nuevaPiezaInicial]);
        setPiezaActivaId(nuevaPiezaInicial.id);
        setPiezasPendientesHistorial(new Set());
        setResultado(null);
        await Promise.all([recargarTaller(), recargarClientes()]);
        return respuestaBD;
      } catch (e: unknown) {
        const msg =
          e instanceof Error ? e.message : "Error al guardar la cotización";
        console.error("❌ guardarCotizacion falló:", e);
        setError(msg);
        return null;
      } finally {
        setGuardando(false);
      }
    },
    [
      user,
      empresaId,
      resultado,
      form,
      piezas,
      config,
      resolverClienteId,
      recargarTaller,
      recargarClientes,
    ],

);

return {
form,
updateField,
piezas,
piezaActivaId,
updatePiezaField,
eliminarPieza,
seleccionarPieza,
agregarPiezaNueva,
agregarPiezaDesdeHistorial,
aplicarPiezaDeHistorial,
cancelarBusquedaHistorial,
piezasPendientesHistorial,
impresoras,
filamentos,
clientes,
config,
reglasMargen,
resultado,
empresaId,
cargandoDatos: cargandoTaller || cargandoClientes,
calculando,
guardando,
error,
calcular,
limpiarResultado,
guardar,
recargarTaller,
recargarClientes,
};
}

export type UseCotizacionReturn = ReturnType<typeof useCotizacion>;

//src/features/cotizacion/hooks/useEnviarVoucherCliente.ts
import { useState } from "react";
import { Alert } from "react-native";
import { useEmpresaActual } from "@/context/EmpresaContext";
import {
buildVoucherPublicUrl,
guardarVoucherPublico,
} from "@/features/cotizacion/services/voucherPublicoService";
import type { ResultadoCotizacion } from "@/features/cotizacion/types";
import { mapResultadoToVoucher } from "@/features/cotizacion/utils/mapResultadoToVoucher";
import { uriToBase64DataUri } from "@/utils/imageToBase64";
import { abrirWhatsappConEnlace } from "@/utils/whatsapp";
import { esErrorTelefonoDuplicado, extraerId } from "@/features/cotizacion/utils/resumenHelpers";

interface UseEnviarVoucherClienteParams {
resultado: ResultadoCotizacion | null;
cantidad: number;
especificaciones?: any;
clienteId?: string;
nombreCliente?: string;
telefonoCliente?: string;
onGuardarCliente?: (cliente: {
id?: string;
nombre_razon_social: string;
telefono: string;
}) => Promise<string | { id?: string } | void>;
onGuardarCotizacion?: (options?: { cliente_id?: string; imagenUri?: string | null }) => Promise<any>;
}

export function useEnviarVoucherCliente({
resultado,
cantidad,
especificaciones,
clienteId,
nombreCliente = "",
telefonoCliente = "",
onGuardarCliente,
onGuardarCotizacion,
}: UseEnviarVoucherClienteParams) {
const { empresa } = useEmpresaActual();
const [generando, setGenerando] = useState(false);
const [error, setError] = useState<string | null>(null);

const puedeEnviar = Boolean(resultado && telefonoCliente.trim());

const enviar = async () => {
if (generando || !resultado) return;

    if (!telefonoCliente.trim()) {
      setError("Ingresa el teléfono del cliente para poder enviar la cotización.");
      return;
    }

    try {
      setError(null);
      setGenerando(true);

      let clienteIdResuelto: string | undefined = clienteId;
      let cotizacionIdResuelta: string | undefined;

      // 1. Guardar/Vincular Cliente
      if (onGuardarCliente) {
        try {
          const resGuardar = await onGuardarCliente({
            id: clienteId,
            nombre_razon_social: nombreCliente,
            telefono: telefonoCliente,
          });
          clienteIdResuelto = extraerId(resGuardar) ?? clienteIdResuelto;
        } catch (errCliente: any) {
          const mensaje =
            errCliente?.message ||
            "El teléfono ya pertenece a otro cliente o hubo un error al registrarlo.";

          if (esErrorTelefonoDuplicado(errCliente)) {
            Alert.alert("Teléfono registrado a otro cliente", mensaje, [{ text: "Corregir datos" }]);
          } else {
            Alert.alert("No se pudo guardar el cliente", mensaje, [{ text: "Entendido" }]);
          }
          setError(mensaje);
          return;
        }
      }

      if (!clienteIdResuelto) {
        const mensaje = "No se pudo vincular un cliente válido. Corrija la información e intente nuevamente.";
        Alert.alert("Cliente no identificado", mensaje);
        setError(mensaje);
        return;
      }

      // 2. Guardar Cotización
      if (onGuardarCotizacion) {
        const resCotizacion = await onGuardarCotizacion({
          cliente_id: clienteIdResuelto,
          imagenUri: especificaciones?.imagenUri ?? null,
        });
        cotizacionIdResuelta = extraerId(resCotizacion);
      }

      if (!cotizacionIdResuelta) {
        Alert.alert("Cotización no guardada", "No se pudo vincular la cotización para publicar el voucher.");
        setError("Falta el ID de la cotización para publicar el voucher.");
        return;
      }

      // 3. Preparar imágenes y datos del Voucher
      const logoBase64 = await uriToBase64DataUri(empresa?.logoUrl);
      const empresaConLogo = empresa ? { ...empresa, logoUrl: logoBase64 ?? empresa.logoUrl } : empresa;

      const productImageBase64 = especificaciones?.imagenUri
        ? await uriToBase64DataUri(especificaciones.imagenUri)
        : undefined;

      const especificacionesConImagen = especificaciones
        ? { ...especificaciones, imagenUri: productImageBase64 ?? especificaciones.imagenUri }
        : especificaciones;

      const voucherData = mapResultadoToVoucher(resultado, {
        cantidad,
        especificaciones: especificacionesConImagen,
        empresa: empresaConLogo,
      });

      // 4. Guardar Voucher Público y Enviar WhatsApp
      const token = await guardarVoucherPublico(cotizacionIdResuelta, voucherData);
      const urlPublica = buildVoucherPublicUrl(token);
      const nombrePiezasResumen =
        resultado.piezas.length === 1
          ? resultado.piezas[0].nombre_pieza
          : `${resultado.piezas.length} piezas`;
      const mensaje = `Hola ${nombreCliente || ""}, aquí tienes tu cotización de "${
        nombrePiezasResumen || "tu pedido"
      }": ${urlPublica}`.trim();

      await abrirWhatsappConEnlace(telefonoCliente, mensaje);
    } catch (e: any) {
      const errorMessage =
        e?.message || e?.error_description || (typeof e === "string" ? e : JSON.stringify(e, null, 2));
      Alert.alert("Error General", `Ocurrió un inconveniente: ${errorMessage}`);
      setError(`Error al procesar: ${errorMessage}`);
    } finally {
      setGenerando(false);
    }

};

return { enviar, generando, error, puedeEnviar };
}

// src/features/cotizacion/services/cotizacionService.ts
//
// 🆕 Manejo robusto y profesional: Soporte para imágenes locales (file://, content://)
// y URLs públicas remotas (https://) al reutilizar piezas del historial.

import { decode } from "base64-arraybuffer";
import \* as Crypto from "expo-crypto";
import { File } from "expo-file-system";
import { supabase } from "../../../../supabase/client";
import type { ResultadoCotizacion } from "../types";

interface PiezaFotoInput {
id: string;
fotoUri: string | null;
}

interface GuardarCotizacionParams {
userId: string;
empresaId?: string;
clienteId: string | null;
clienteNombre: string;
clienteContacto: string | null;
notas: string | null;
impresoraId: string;
tiempoPreparacionMinutos: number;
tiempoPostprocesadoMinutos: number;
costoDisenoTotal?: number;
resultado: ResultadoCotizacion;
piezasFotos: PiezaFotoInput[];
}

/\*\*

- Sube la foto de UNA pieza al bucket "empresa-assets", bajo
- cotizacion-items/{userId}/{timestamp}\_{uuid}.{ext}
-
- 🛡️ Validación profesional: Si la URI ya es una URL pública remota de Supabase
- (porque la pieza fue reutilizada del historial), omite la subida y devuelve la misma URL.
  \*/
  async function subirFotoPieza(
  userId: string,
  imagenUri: string,
  ): Promise<string | null> {
  try {
  // Si ya es una URL de internet, no se vuelve a subir
  if (imagenUri.startsWith("http://") || imagenUri.startsWith("https://")) {
  return imagenUri;
  }

      const cleanUri = imagenUri.split("?")[0];
      const fileExtension = cleanUri.split(".").pop()?.toLowerCase() || "jpg";
      const mimeType = fileExtension === "png" ? "image/png" : "image/jpeg";

      const fileName = `${userId}/${Date.now()}_${Crypto.randomUUID()}.${fileExtension}`;
      const filePath = `cotizacion-items/${fileName}`;

      const file = new File(imagenUri);
      const base64Data = await file.base64();
      const arrayBuffer = decode(base64Data);

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("empresa-assets")
        .upload(filePath, arrayBuffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (uploadError) {
        console.error("❌ Error subiendo foto de pieza a Storage:", uploadError);
        throw new Error(`Error en Storage: ${uploadError.message}`);
      }

      const { data: publicUrlData } = supabase.storage
        .from("empresa-assets")
        .getPublicUrl(uploadData.path);

      return publicUrlData.publicUrl;

  } catch (error) {
  console.error("❌ Error detallado en subirFotoPieza:", error);
  return null;
  }
  }

/\*\*

- 🔩 Busca en el catálogo de accesorios de la empresa uno con el mismo
- nombre; si no existe, lo crea con el costo unitario indicado.
  \*/
  async function obtenerOCrearAccesorio(
  empresaId: string,
  nombre: string,
  descripcion: string | null,
  costoUnitario: number,
  ): Promise<string> {
  const nombreLimpio = nombre.trim();

const { data: existente, error: errorBusqueda } = await supabase
.from("accesorios")
.select("id")
.eq("empresa_id", empresaId)
.ilike("nombre", nombreLimpio)
.maybeSingle();

if (errorBusqueda) throw errorBusqueda;
if (existente) return existente.id;

const { data: nuevoAccesorio, error: errorInsert } = await supabase
.from("accesorios")
.insert({
empresa_id: empresaId,
nombre: nombreLimpio,
descripcion: descripcion || null,
costo_unitario: costoUnitario,
})
.select("id")
.single();

if (errorInsert) throw errorInsert;
return nuevoAccesorio.id;
}

export async function guardarCotizacion({
userId,
empresaId,
clienteId,
clienteNombre,
clienteContacto,
notas,
impresoraId,
tiempoPreparacionMinutos,
tiempoPostprocesadoMinutos,
costoDisenoTotal = 0,
resultado,
piezasFotos,
}: GuardarCotizacionParams) {
const tokenPublico = Crypto.randomUUID();

// 1. Cabecera de la cotización
const { data: cotizacion, error: errorCotizacion } = await supabase
.from("cotizaciones")
.insert({
creado_por: userId,
empresa_id: empresaId ?? null,
cliente_id: clienteId,
cliente_nombre: clienteNombre,
cliente_contacto: clienteContacto,
costo_directo_total: resultado.costo_directo_total,
costo_indirecto_total: resultado.costo_indirecto_total,
costo_fallos_total: resultado.costo_fallos_total,
costo_diseno_total: costoDisenoTotal,
subtotal_costo_base: resultado.subtotal_costo_base,
monto_ganancia: resultado.monto_ganancia,
monto_impuesto: resultado.monto_impuesto,
precio_final: resultado.precio_final,
margen_ganancia_aplicado_pct: resultado.margen_ganancia_aplicado_pct,
estado: "pendiente",
notas,
token_publico: tokenPublico,
})
.select()
.single();

if (errorCotizacion) throw errorCotizacion;

// 2. Procesar la foto de CADA pieza (validando si es local o remota en paralelo)
const fotoPorPieza = new Map<string, string | null>();
await Promise.all(
piezasFotos.map(async ({ id, fotoUri }) => {
if (!fotoUri) {
fotoPorPieza.set(id, null);
return;
}
const url = await subirFotoPieza(userId, fotoUri);
fotoPorPieza.set(id, url);
}),
);

// 3. Insertar renglones — cada uno con SU PROPIO filamento_id y su respectiva foto
const itemsAInsertar = resultado.piezas.map((pieza: any) => {
const horasDecimales =
(Number(pieza.tiempo_impresion_horas) || 0) +
(Number(pieza.tiempo_impresion_minutos) || 0) / 60;

    return {
      cotizacion_id: cotizacion.id,
      impresora_id: impresoraId,
      filamento_id: pieza.filamento_id,
      nombre_pieza: pieza.nombre_pieza,
      cantidad: pieza.cantidad,
      peso_gramos: pieza.peso_gramos,
      tiempo_impresion_horas: horasDecimales,
      tiempo_preparacion_minutos: tiempoPreparacionMinutos,
      tiempo_postprocesado_minutos: tiempoPostprocesadoMinutos,
      costo_material: pieza.costo_material_unit,
      costo_energia: pieza.costo_energia_unit,
      costo_amortizacion: pieza.costo_amortizacion_unit,
      costo_mantenimiento: 0,
      costo_mano_obra: pieza.costo_mano_obra_unit,
      costo_subtotal_item: pieza.subtotal_directo_pieza,
      imagen_url: fotoPorPieza.get(pieza.id) ?? null,
    };

});

const { data: itemsInsertados, error: errorItems } = await supabase
.from("cotizacion_items")
.insert(itemsAInsertar)
.select("id");

if (errorItems) throw errorItems;

// 4. 🔩 Accesorios por pieza
if (empresaId) {
const accesoriosAInsertar: Array<{
cotizacion_item_id: string;
accesorio_id: string;
cantidad: number;
costo_unitario_aplicado: number;
}> = [];

    for (let i = 0; i < resultado.piezas.length; i++) {
      const piezaResultado = resultado.piezas[i];
      const itemInsertado = itemsInsertados?.[i];

      if (
        !itemInsertado ||
        !piezaResultado.tiene_accesorio ||
        !piezaResultado.accesorio_nombre ||
        piezaResultado.costo_accesorio_total <= 0
      ) {
        continue;
      }

      const accesorioId = await obtenerOCrearAccesorio(
        empresaId,
        piezaResultado.accesorio_nombre,
        piezaResultado.accesorio_descripcion ?? null,
        piezaResultado.costo_accesorio_unit,
      );

      accesoriosAInsertar.push({
        cotizacion_item_id: itemInsertado.id,
        accesorio_id: accesorioId,
        cantidad: piezaResultado.cantidad,
        costo_unitario_aplicado: piezaResultado.costo_accesorio_unit,
      });
    }

    if (accesoriosAInsertar.length > 0) {
      const { error: errorAccesorios } = await supabase
        .from("cotizacion_item_accesorios")
        .insert(accesoriosAInsertar);

      if (errorAccesorios) throw errorAccesorios;
    }

} else if (resultado.piezas.some((p: any) => p.tiene_accesorio)) {
console.warn(
"⚠️ No se guardaron los accesorios de las piezas: falta empresaId en guardarCotizacion.",
);
}

return cotizacion;
}

//src/features/cotizacion/services/voucherPublicoService.ts
import { supabase } from "@/config/supabase";
import \* as Crypto from "expo-crypto";
import type { VoucherData } from "../types";

export async function guardarVoucherPublico(
cotizacionId: string,
voucherData: VoucherData,
): Promise<string> {
const token = Crypto.randomUUID();

const { error } = await supabase
.from("cotizaciones")
.update({
voucher_data: voucherData,
token_publico: token
})
.eq("id", cotizacionId);

if (error) {
throw new Error(`No se pudo publicar el voucher: ${error.message}`);
}

return token;
}

export function buildVoucherPublicUrl(token: string): string {
const baseUrl = "https://cotizador-3d-web.vercel.app";

return `${baseUrl}/v/${token}`;
}

si tengo todos estos codigos dame mis codigos completos y adaptados de forma profesional para que segun esas modificaiones de modique mi cotizacion web considerando que tengo estas tabals y esta informacion:
[
{
"tabla": "clientes",
"columna": "id",
"tipo_dato": "uuid",
"es_pk": "SI",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "clientes",
"columna": "telefono",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "clientes",
"columna": "direccion",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "clientes",
"columna": "notas",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "clientes",
"columna": "created_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "clientes",
"columna": "updated_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "clientes",
"columna": "nombre",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "clientes",
"columna": "empresa_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "empresas",
"referencia_columna_fk": "id"
},
{
"tabla": "clientes",
"columna": "user_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "profiles",
"referencia_columna_fk": "id"
},
{
"tabla": "configuracion_empresa",
"columna": "empresa_id",
"tipo_dato": "uuid",
"es_pk": "SI",
"referencia_tabla_fk": "empresas",
"referencia_columna_fk": "id"
},
{
"tabla": "configuracion_empresa",
"columna": "costo_kwh",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "costo_mano_obra_hora",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "sueldo_mensual",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "horas_laborables_mes",
"tipo_dato": "integer",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "tasa_fallo_defecto_pct",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "impuesto_pct",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "margen_ganancia_defecto_pct",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "moneda",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "qr_pago_url",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "qr_pago_titular",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "updated_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "configuracion_empresa",
"columna": "tiempo_dedicacion_minutos",
"tipo_dato": "integer",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "id",
"tipo_dato": "uuid",
"es_pk": "SI",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "cotizacion_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "cotizaciones",
"referencia_columna_fk": "id"
},
{
"tabla": "cotizacion_items",
"columna": "impresora_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "impresoras",
"referencia_columna_fk": "id"
},
{
"tabla": "cotizacion_items",
"columna": "filamento_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "filamentos",
"referencia_columna_fk": "id"
},
{
"tabla": "cotizacion_items",
"columna": "nombre_pieza",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "cantidad",
"tipo_dato": "integer",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "peso_gramos",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "tiempo_impresion_horas",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "tiempo_preparacion_minutos",
"tipo_dato": "integer",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "tiempo_postprocesado_minutos",
"tipo_dato": "integer",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "costo_material",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "costo_energia",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "costo_amortizacion",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "costo_mantenimiento",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "costo_mano_obra",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "costo_subtotal_item",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "created_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizacion_items",
"columna": "imagen_url",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "id",
"tipo_dato": "uuid",
"es_pk": "SI",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "creado_por",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "profiles",
"referencia_columna_fk": "id"
},
{
"tabla": "cotizaciones",
"columna": "creado_por",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "profiles",
"referencia_columna_fk": "id"
},
{
"tabla": "cotizaciones",
"columna": "codigo_cotizacion",
"tipo_dato": "integer",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "cliente_nombre",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "cliente_contacto",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "costo_directo_total",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "costo_indirecto_total",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "costo_fallos_total",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "subtotal_costo_base",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "monto_ganancia",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "monto_impuesto",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "precio_final",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "margen_ganancia_aplicado_pct",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "estado",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "notas",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "created_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "cliente_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "clientes",
"referencia_columna_fk": "id"
},
{
"tabla": "cotizaciones",
"columna": "empresa_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "empresas",
"referencia_columna_fk": "id"
},
{
"tabla": "cotizaciones",
"columna": "token_publico",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "voucher_data",
"tipo_dato": "jsonb",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "imagen_referencia_url",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "cotizaciones",
"columna": "costo_diseno_total",
"tipo_dato": "numeric",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresa_miembros",
"columna": "id",
"tipo_dato": "uuid",
"es_pk": "SI",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresa_miembros",
"columna": "empresa_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "empresas",
"referencia_columna_fk": "id"
},
{
"tabla": "empresa_miembros",
"columna": "user_id",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "profiles",
"referencia_columna_fk": "id"
},
{
"tabla": "empresa_miembros",
"columna": "rol",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresa_miembros",
"columna": "estado",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresa_miembros",
"columna": "created_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "id",
"tipo_dato": "uuid",
"es_pk": "SI",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "creado_por",
"tipo_dato": "uuid",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "logo_url",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "nombre_comercial",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "nit",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "razon_social",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "direccion_fiscal",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "ciudad",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "whatsapp",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "instagram",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "facebook",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "sitio_web",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "garantia",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "created_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "updated_at",
"tipo_dato": "timestamp with time zone",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "es_singleton",
"tipo_dato": "boolean",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
},
{
"tabla": "empresas",
"columna": "ubicacion_url",
"tipo_dato": "text",
"es_pk": "NO",
"referencia_tabla_fk": "-",
"referencia_columna_fk": "-"
}
]

ademas quiero que me mejores mi RedesSocialesManager.tsx quiero que mi iconos de mi redes sociales sean los mismos de las redes sociales quieor que mi icono de whatsapp sea el mismo que whatasaap asi con todos los demas iconos dame iconos profesionales de mis redes sociales dame mis codigos completos con esas mejoras profesionales para que esos datos de mi section: CotizacionWebSection.tsx modfiquen de forma profesional en mi cotizacion web
