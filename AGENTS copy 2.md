// src/features/cotizacion/hooks/useCotizacion.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClientes } from "@/features/clientes/hooks/useClientes";
import { useMaterialesTaller } from "@/features/materiales/hooks/useMaterialesTaller";
import { useCallback, useEffect, useState } from "react";
import { guardarCotizacion } from "../services/cotizacionService";
import type {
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
filamento_id: "",
regla_margen_id: "",
margen_ganancia_pct: "",
porcentaje_riesgo: "0",
precio_personalizacion: "0",
precio_mayorista: "",
precio_minorista: "",
tiempo_preparacion_minutos: "15",
tiempo_postprocesado_minutos: "0",
imagen_referencia: "",
notas: "",
};

// Campos que SÍ influyen en el cálculo técnico de la cotización.
// Solo estos deben invalidar el `resultado` actual al cambiar.
const CAMPOS_QUE_AFECTAN_CALCULO: ReadonlySet<keyof CotizarFormState> = new Set(
[
"filamento_id",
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
// 🔩 Sin accesorio por defecto: si el usuario no presiona el botón,
// estos campos quedan vacíos y no participan en ningún cálculo.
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

const [calculando, setCalculando] = useState<boolean>(false);
const [guardando, setGuardando] = useState<boolean>(false);
const [error, setError] = useState<string | null>(null);

useEffect(() => {
if (errorTaller) setError(errorTaller);
}, [errorTaller]);

/\*\*

- ⚠️ ELIMINADO A PROPÓSITO:
- El efecto que auto-asignaba impresoras[0] y filamentos[0] al form.
- Provocaba que la cotización se calculara con un filamento que el usuario
- nunca eligió (y sin verificar stock), rompiendo la validación secuencial.
- La selección ahora es 100% explícita del usuario.
  \*/

/\*\*

- Si el filamento o la impresora seleccionados desaparecen del catálogo
- (se borraron, se quedaron sin stock, cambió la empresa), limpiamos la
- selección para que la validación secuencial vuelva a bloquear el paso.
  \*/
  useEffect(() => {
  setForm((prev) => {
  const filamentoSigueExistiendo =
  !prev.filamento_id ||
  filamentos.some((f) => f.id === prev.filamento_id);
  const impresoraSigueExistiendo =
  !prev.impresora_id ||
  impresoras.some((i) => i.id === prev.impresora_id);

      if (filamentoSigueExistiendo && impresoraSigueExistiendo) return prev;

      return {
        ...prev,
        filamento_id: filamentoSigueExistiendo ? prev.filamento_id : "",
        impresora_id: impresoraSigueExistiendo ? prev.impresora_id : "",
      };

  });
  }, [impresoras, filamentos]);

const limpiarResultado = useCallback(() => {
setResultado(null);
}, []);

const updateField = useCallback(
(field: keyof CotizarFormState, value: string) => {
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

const updatePiezaField = useCallback(
(id: string, field: keyof Omit<PiezaFormState, "id">, value: string) => {
setPiezas((prev) =>
prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
);
setResultado(null);
},
[],
);

const agregarPieza = useCallback(() => {
setPiezas((prev) => {
const nueva = crearPiezaVacia(prev.length + 1);
setPiezaActivaId(nueva.id);
return [...prev, nueva];
});
setResultado(null);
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
setResultado(null);
},
[piezaActivaId],
);

const seleccionarPieza = useCallback((id: string) => {
setPiezaActivaId(id);
}, []);

const validar = useCallback((): string | null => {
if (!form.filamento_id) return "Selecciona un filamento";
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
      // 🔩 Si el usuario activó el accesorio, exigimos nombre y costo válidos.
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

}, [form.filamento_id, form.impresora_id, piezas]);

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
      const filamento = filamentos.find((f) => f.id === form.filamento_id);

      if (!impresora || !filamento) {
        throw new Error(
          "No se encontró la impresora o el filamento seleccionado.",
        );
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
            // 🔩 Accesorio de la pieza: solo se envía si el switch está activo
            // y tiene nombre; de lo contrario no afecta ningún cálculo.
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
          filamento,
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
          filamentoId: form.filamento_id,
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

        const nuevaPiezaInicial = crearPiezaVacia(1);
        setForm(initialForm);
        setPiezas([nuevaPiezaInicial]);
        setPiezaActivaId(nuevaPiezaInicial.id);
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
agregarPieza,
eliminarPieza,
seleccionarPieza,
impresoras,
filamentos,
clientes,
config,
reglasMargen,
resultado,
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
filamentoId: string;
tiempoPreparacionMinutos: number;
tiempoPostprocesadoMinutos: number;
costoDisenoTotal?: number;
resultado: ResultadoCotizacion;
piezasFotos: PiezaFotoInput[];
}

/\*\*

- Sube la foto de UNA pieza al bucket "empresa-assets", bajo
- cotizacion-items/{userId}/{timestamp}\_{uuid}.{ext}
  \*/
  async function subirFotoPieza(
  userId: string,
  imagenUri: string,
  ): Promise<string | null> {
  try {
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
- nombre (sin importar mayúsculas/espacios); si no existe, lo crea con el
- costo unitario indicado. Devuelve el id del accesorio a usar en
- `cotizacion_item_accesorios`.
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
filamentoId,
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

// 2. Subir la foto de CADA pieza en paralelo, mapeada por id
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

// 3. Insertar renglones — convirtiendo correctamente horas y minutos a formato decimal
const itemsAInsertar = resultado.piezas.map((pieza) => {
// 💡 Conversión profesional: Sumamos horas enteras + minutos convertidos a fracción de hora
const horasDecimales =
(Number(pieza.tiempo_impresion_horas) || 0) +
(Number(pieza.tiempo_impresion_minutos) || 0) / 60;

    return {
      cotizacion_id: cotizacion.id,
      impresora_id: impresoraId,
      filamento_id: filamentoId,
      nombre_pieza: pieza.nombre_pieza,
      cantidad: pieza.cantidad,
      peso_gramos: pieza.peso_gramos,

      // ✅ Enviamos el total combinado en formato decimal (ej: 0.25 para 15 min)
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

// .select("id") es necesario para poder vincular después cada renglón
// insertado con su(s) accesorio(s) en cotizacion_item_accesorios.
const { data: itemsInsertados, error: errorItems } = await supabase
.from("cotizacion_items")
.insert(itemsAInsertar)
.select("id");

if (errorItems) throw errorItems;

// 4. 🔩 Accesorios: por cada pieza que tenga uno, se busca/crea en el
// catálogo `accesorios` de la empresa y se vincula al item recién creado
// en `cotizacion_item_accesorios`, guardando el costo aplicado en ese
// momento (por si el precio del catálogo cambia después).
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

} else if (resultado.piezas.some((p) => p.tiene_accesorio)) {
console.warn(
"⚠️ No se guardaron los accesorios de las piezas: falta empresaId en guardarCotizacion.",
);
}

return cotizacion;
}

import {
ConfiguracionEmpresa,
CotizacionMultiItemInput,
DesglosePiezaResultado,
ReglaMargenGanancia,
ResultadoCotizacion,
} from "../types";

function obtenerMargenAplicable(
reglaMargenId?: string,
config?: ConfiguracionEmpresa,
reglasMargen?: ReglaMargenGanancia[],
margenOverridePct?: number,
): number {
if (
margenOverridePct !== undefined &&
margenOverridePct !== null &&
!isNaN(Number(margenOverridePct))
) {
return Number(margenOverridePct);
}

if (reglaMargenId && reglasMargen && reglasMargen.length > 0) {
const reglaSeleccionada = reglasMargen.find(
(regla) => regla.id === reglaMargenId,
);
if (
reglaSeleccionada &&
reglaSeleccionada.margen_ganancia_pct !== undefined
) {
return Number(reglaSeleccionada.margen_ganancia_pct);
}
}

return Number(config?.margen_ganancia_defecto_pct ?? 30);
}

export function calcularCotizacion(
item: CotizacionMultiItemInput,
config: ConfiguracionEmpresa,
reglasMargen?: ReglaMargenGanancia[],
margenGananciaOverridePct?: number,
): ResultadoCotizacion {
const {
piezas,
tiempo_preparacion_minutos = 0,
tiempo_postprocesado_minutos = 0,
impresora,
filamento,
porcentaje_riesgo = 0,
precio_personalizacion = 0,
regla_margen_id,
} = item;

if (!piezas || piezas.length === 0) {
throw new Error("Debes agregar al menos una pieza para cotizar.");
}

// --------------------------------------------------------------------
// Tarifas base (compartidas por todas las piezas)
// --------------------------------------------------------------------
const capacidadRollo = Number(filamento?.capacidad_rollo_gramos || 0);
const costoCompraFilamento = Number(filamento?.costo_compra || 0);
const tasaHoraHombre = Number(config?.costo_mano_obra_hora || 0);
const vidaUtilHoras = Number(impresora?.vida_util_horas || 0);
const costoCompraImpresora = Number(impresora?.costo_compra || 0);
const potenciaKw = Number(impresora?.potencia_watts || 0) / 1000;
const costoKwh = Number(config?.costo_kwh || 0);

const horasTrabajoManual =
((Number(tiempo_preparacion_minutos) || 0) +
(Number(tiempo_postprocesado_minutos) || 0)) /
60;

// --------------------------------------------------------------------
// 1. COSTOS DIRECTOS POR PIEZA (Material, Depreciación y Energía - SIN mano de obra)
// + costo de accesorio propio de la pieza (si tiene), calculado APARTE.
// --------------------------------------------------------------------
const piezasCalculadas = piezas.map((p, idx) => {
const id = p.id || `pieza-${idx + 1}`;
const cantidadNum = Math.max(1, Number(p.cantidad) || 1);
const pesoGramosNum = Number(p.peso_gramos) || 0;
const horasImpresionTotal =
(Number(p.tiempo_impresion_horas) || 0) +
(Number(p.tiempo_impresion_minutos) || 0) / 60;

    const costo_material_a =
      capacidadRollo > 0
        ? pesoGramosNum * (costoCompraFilamento / capacidadRollo)
        : 0;

    const depreciacion_c =
      vidaUtilHoras > 0
        ? horasImpresionTotal * (costoCompraImpresora / vidaUtilHoras)
        : 0;

    const costo_energia_d = potenciaKw * horasImpresionTotal * costoKwh;

    const costo_subtotal_unit =
      costo_material_a + depreciacion_c + costo_energia_d;

    // 🔩 Accesorio de la pieza (opcional): costo_unitario_accesorio * cantidad
    // de ESTA pieza únicamente. No entra al costo directo ni recibe riesgo/
    // utilidad, igual que el precio de personalización.
    const tieneAccesorio = Boolean(
      p.tiene_accesorio && p.accesorio_nombre?.trim(),
    );
    const costoUnitarioAccesorio = tieneAccesorio
      ? Number(p.accesorio_costo_unitario) || 0
      : 0;
    const costoAccesorioTotalPieza = costoUnitarioAccesorio * cantidadNum;

    return {
      id,
      nombre_pieza: p.nombre_pieza || `Pieza ${idx + 1}`,
      cantidad: cantidadNum,
      peso_gramos: pesoGramosNum,
      tiempo_impresion_horas: Number(p.tiempo_impresion_horas) || 0,
      tiempo_impresion_minutos: Number(p.tiempo_impresion_minutos) || 0,
      costo_material_unit: costo_material_a,
      costo_amortizacion_unit: depreciacion_c,
      costo_energia_unit: costo_energia_d,
      costo_subtotal_unit,
      costo_material: costo_material_a * cantidadNum,
      costo_depreciacion: depreciacion_c * cantidadNum,
      costo_energia: costo_energia_d * cantidadNum,
      subtotal_directo_pieza: costo_subtotal_unit * cantidadNum,
      tiene_accesorio: tieneAccesorio,
      accesorio_nombre: tieneAccesorio ? p.accesorio_nombre!.trim() : undefined,
      accesorio_descripcion: tieneAccesorio
        ? p.accesorio_descripcion?.trim() || undefined
        : undefined,
      costo_accesorio_unit: costoUnitarioAccesorio,
      costo_accesorio_total: costoAccesorioTotalPieza,
    };

});

// --------------------------------------------------------------------
// 2. MANO DE OBRA: Costo FIJO del proyecto (calculado una sola vez)
// --------------------------------------------------------------------
const costo_mano_obra_total = horasTrabajoManual \* tasaHoraHombre;

const sumaSubtotalesPiezas = piezasCalculadas.reduce(
(acc, p) => acc + p.subtotal_directo_pieza,
0,
);

const subtotal_costo_directo_total =
sumaSubtotalesPiezas + costo_mano_obra_total;

const cantidadTotalUnidades = piezasCalculadas.reduce(
(acc, p) => acc + p.cantidad,
0,
);
const pesoTotalGramos = piezasCalculadas.reduce(
(acc, p) => acc + p.peso_gramos \* p.cantidad,
0,
);

// Suma de accesorios de TODAS las piezas que los tengan. Es un costo
// aparte: no forma parte del costo directo ni de la base de riesgo/utilidad.
const costoAccesoriosTotalProyecto = piezasCalculadas.reduce(
(acc, p) => acc + p.costo_accesorio_total,
0,
);

// --------------------------------------------------------------------
// 3. RIESGO (una sola vez, sobre el costo directo total)
// --------------------------------------------------------------------
const porcentajeRiesgoAplicado =
porcentaje_riesgo > 0
? porcentaje_riesgo
: Number(config?.tasa_fallo_defecto_pct || 0);
const fondo_riesgo_total =
subtotal_costo_directo_total \* (porcentajeRiesgoAplicado / 100);

const costo_base_total = subtotal_costo_directo_total + fondo_riesgo_total;

// --------------------------------------------------------------------
// 4. UTILIDAD, PERSONALIZACIÓN y ACCESORIOS (una sola vez, sobre el total)
// --------------------------------------------------------------------
const porcentajeUtilidad = obtenerMargenAplicable(
regla_margen_id,
config,
reglasMargen,
margenGananciaOverridePct,
);

const utilidad_h = porcentajeUtilidad / 100;
if (utilidad_h >= 1) {
throw new Error(
"El porcentaje de utilidad no puede ser igual o mayor al 100%.",
);
}

const precio_venta_base_total =
utilidad_h > 0 ? costo_base_total / (1 - utilidad_h) : costo_base_total;

const personalizacionNum = Number(precio_personalizacion) || 0;

// El costo de accesorios se suma directo al precio final, igual que la
// personalización: no recibe riesgo ni utilidad, es un costo aparte.
const precio_final_total =
precio_venta_base_total + personalizacionNum + costoAccesoriosTotalProyecto;

const monto_ganancia_total = precio_venta_base_total - costo_base_total;

// --------------------------------------------------------------------
// 5. Prorrateo informativo por pieza (Mano de obra, riesgo, utilidad, etc.)
// El costo de accesorio NO se prorratea: pertenece 100% a su propia pieza.
// --------------------------------------------------------------------
const piezasResultado: DesglosePiezaResultado[] = piezasCalculadas.map(
(p) => {
const proporcion =
sumaSubtotalesPiezas > 0
? p.subtotal_directo_pieza / sumaSubtotalesPiezas
: 0;

      const costo_mano_obra_pieza = costo_mano_obra_total * proporcion;
      const costo_fallos_pieza = fondo_riesgo_total * proporcion;
      const costo_base_pieza =
        p.subtotal_directo_pieza + costo_mano_obra_pieza + costo_fallos_pieza;
      const monto_ganancia_pieza = monto_ganancia_total * proporcion;
      const precio_personalizacion_pieza = personalizacionNum * proporcion;

      // El accesorio de esta pieza (si lo tiene) se suma directo, sin prorratear.
      const precio_total_pieza =
        costo_base_pieza +
        monto_ganancia_pieza +
        precio_personalizacion_pieza +
        p.costo_accesorio_total;

      return {
        ...p,
        costo_mano_obra: costo_mano_obra_pieza,
        costo_mano_obra_unit:
          p.cantidad > 0 ? costo_mano_obra_pieza / p.cantidad : 0,
        proporcion_pct: proporcion * 100,
        costo_fallos_pieza,
        costo_base_pieza,
        monto_ganancia_pieza,
        precio_personalizacion_pieza,
        precio_total_pieza,
        precio_unitario_pieza:
          p.cantidad > 0 ? precio_total_pieza / p.cantidad : 0,
      };
    },

);

// --------------------------------------------------------------------
// 6. RETORNO DE TOTALES Y DESGLOSE GLOBAL
// --------------------------------------------------------------------
const costoMaterialTotal = piezasCalculadas.reduce(
(a, p) => a + p.costo_material,
0,
);
const costoDepreciacionTotal = piezasCalculadas.reduce(
(a, p) => a + p.costo_depreciacion,
0,
);
const costoEnergiaTotal = piezasCalculadas.reduce(
(a, p) => a + p.costo_energia,
0,
);

return {
nombre_pieza: piezasCalculadas[0]?.nombre_pieza,
cantidad: cantidadTotalUnidades,
peso_gramos: pesoTotalGramos,
precio_por_pieza:
cantidadTotalUnidades > 0
? precio_final_total / cantidadTotalUnidades
: 0,
costo_total_proyecto: precio_final_total,
costo_directo_total: subtotal_costo_directo_total,
costo_indirecto_total: 0,
costo_fallos_total: fondo_riesgo_total,
subtotal_costo_base: costo_base_total,
monto_ganancia: monto_ganancia_total,
monto_impuesto: 0,
precio_final: precio_final_total,
margen_ganancia_aplicado_pct: porcentajeUtilidad,
precio_personalizacion: personalizacionNum,
costo_adicional_accesorios: costoAccesoriosTotalProyecto,
piezas: piezasResultado,
desglose: {
costo_material_unit:
cantidadTotalUnidades > 0
? costoMaterialTotal / cantidadTotalUnidades
: 0,
costo_filamento_unit:
cantidadTotalUnidades > 0
? costoMaterialTotal / cantidadTotalUnidades
: 0,
costo_energia_unit:
cantidadTotalUnidades > 0
? costoEnergiaTotal / cantidadTotalUnidades
: 0,
costo_amortizacion_unit:
cantidadTotalUnidades > 0
? costoDepreciacionTotal / cantidadTotalUnidades
: 0,
costo_mantenimiento_unit: 0,
costo_mano_obra_unit:
cantidadTotalUnidades > 0
? costo_mano_obra_total / cantidadTotalUnidades
: 0,
costo_subtotal_unit:
cantidadTotalUnidades > 0
? subtotal_costo_directo_total / cantidadTotalUnidades
: 0,
costo_subtotal_item: subtotal_costo_directo_total,
costo_material: costoMaterialTotal,
costo_energia: costoEnergiaTotal,
costo_depreciacion: costoDepreciacionTotal,
costo_mano_obra: costo_mano_obra_total,
costo_fallos: fondo_riesgo_total,
costo_accesorios: costoAccesoriosTotalProyecto,
subtotal_costo_base: costo_base_total,
subtotal_costo_directo: subtotal_costo_directo_total,
costo_total_unidad:
cantidadTotalUnidades > 0
? costo_base_total / cantidadTotalUnidades
: 0,
precio_unidad_sugerido:
cantidadTotalUnidades > 0
? precio_final_total / cantidadTotalUnidades
: 0,
precio_total_sugerido: precio_final_total,
margen_aplicado_pct: porcentajeUtilidad,
},
};
}

si tengo todos estos codigos en mi app explicame de detalladamente que datos de precios se estan guarndano en mi base de datos de mi cotizacion para que luego con esos datos pueda ver en mi cotizacion web por qeu quieoro entender por que si con mi calcular?cotizacion calculo correctamente la cotizacion general y contizacion por piezas y todo esta bien pero en mi web me muestra datos ireales o que no tienen sentido por ejemplo:
en mi precio total: 206,42
en mi precio sugerido de mi pieza(A): 116.77
en mi precio sugerido de mi pieza(B): 89.65

esos datos me salen en mi app

y tengo estos codigos en mi web:
// src/app/v/[token]/page.tsx
import { notFound } from "next/navigation";
import type { Viewport } from "next";
import { getCotizacionPorToken } from "@/features/voucher/services/getCotizacionPorToken";
import { VoucherPublico } from "@/features/voucher/components/VoucherPublico";

// Desactiva el almacenamiento en caché estático para forzar la carga dinámica
export const revalidate = 0;

// 🔑 FORZAR VISTA DE ESCRITORIO
// Invalida la escala responsiva móvil e indica al navegador un ancho de escritorio fijo de 1280px.
export const viewport: Viewport = {
width: 1280,
initialScale: 0.35, // Escala inicial ajustada para que encaje toda la pantalla en el celular
};

interface PageProps {
params: Promise<{ token: string }>;
}

export default async function VoucherPage({ params }: PageProps) {
const { token } = await params;

if (!token) {
notFound();
}

// Carga la cotización pública desde la base de datos
const cotizacion = await getCotizacionPorToken(token);

if (!cotizacion) {
notFound();
}

return (
<VoucherPublico
cotizacion={cotizacion}
clienteNombre={cotizacion.cliente_nombre ?? undefined}
clienteTelefono={cotizacion.cliente_contacto ?? undefined}
whatsappUrl={cotizacion.empresa?.whatsapp_url ?? undefined}
tiktokUrl={cotizacion.empresa?.tiktok_url ?? undefined}
instagramUrl={cotizacion.empresa?.instagram_url ?? undefined}
facebookUrl={cotizacion.empresa?.facebook_url ?? undefined}
/>
);
}

// src/components/voucher/VoucherClient.tsx
"use client";

import { useState, useEffect } from "react";
import { VoucherData, VoucherState } from "@/types/voucher";
import { buildVoucherHtml } from "@/lib/templates/voucherTemplate";

interface VoucherClientProps {
initialData: VoucherData;
}

export default function VoucherClient({ initialData }: VoucherClientProps) {
const [viewState, setViewState] = useState<VoucherState>("cotizacion");

useEffect(() => {
const handleMessage = (event: MessageEvent) => {
if (!event.data || typeof event.data !== "object") return;

      switch (event.data.type) {
        case "CONFIRM_QUOTE":
          setViewState("pago");
          break;
        case "CANCEL_QUOTE":
          setViewState("cancelado");
          break;
        case "BACK_TO_QUOTE":
        case "RESET_QUOTE":
          setViewState("cotizacion");
          break;
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);

}, []);

const htmlContent = buildVoucherHtml(initialData, viewState);

return (
<div className="w-full min-h-screen bg-slate-100 flex flex-col items-center justify-center p-2 sm:p-6">
<div className="w-full max-w-4xl bg-white rounded-xl shadow-lg overflow-hidden border border-slate-200">
<iframe
          title="Voucher interactivo de Cotización"
          srcDoc={htmlContent}
          className="w-full h-[85vh] border-0"
        />
</div>
</div>
);
}

// src/features/voucher/hooks/useVoucherCotizacion.ts
"use client";

import { useMemo } from "react";
import type {
CotizacionPublica,
FilaVoucher,
PiezaDetalle,
TabId,
TipoEntrega,
} from "../types/voucher.types";
import {
DEFAULT_GARANTIA_DIAS,
DEFAULT_UBICACION,
} from "../constants/voucherConstants";
import { detalleTecnicoPieza } from "../utils/voucherFormatters";
import { calcularTotalesPedido } from "../utils/calcularTotalesPedido";

interface UseVoucherCotizacionParams {
cotizacion: CotizacionPublica;
tabActivo: TabId;
tipoEntrega: TipoEntrega | null;
numeroPedido?: string;
clienteNombre?: string;
ubicacionLocal?: string;
ubicacionMapsUrl?: string;
qrPagoUri?: string;
fechaEmision: Date;
}

function construirFila(
p: PiezaDetalle,
voucherData?: CotizacionPublica["voucher_data"]
): FilaVoucher {
const material = p.filamento?.material ?? voucherData?.documentTitle ?? "PLA";
const color = p.filamento?.color ?? "A definir";
const colorHex = p.filamento?.color_hex ?? null;
const materialColor = [material, color].filter(Boolean).join(" ");

return {
pieza: p,
descripcion: p.nombre_pieza,
cantidad: p.cantidad,
precioUnitario: p.cantidad > 0 ? p.precio_total_pieza / p.cantidad : p.precio_total_pieza,
total: p.precio_total_pieza,
material,
color,
colorHex,
materialColor,
detalleTecnico: detalleTecnicoPieza(p),
// 🔩 Desglose de accesorios — ya incluido dentro de `total`
accesorios: p.accesorios ?? [],
costoAccesorios: p.costo_accesorios_total ?? 0,
};
}

export function useVoucherCotizacion({
cotizacion,
tabActivo,
tipoEntrega,
numeroPedido,
clienteNombre,
ubicacionLocal,
ubicacionMapsUrl,
qrPagoUri,
fechaEmision,
}: UseVoucherCotizacionParams) {
const empresa = cotizacion.empresa;
const empresaNombre = empresa?.nombre ?? "Taller de Impresión 3D";
const voucherData = cotizacion.voucher_data;

const tabs = useMemo(
() => [
{
id: "general" as TabId,
label: `General (${cotizacion.piezas.length} ${
cotizacion.piezas.length === 1 ? "pieza" : "piezas"
})`,
},
...cotizacion.piezas.map((p) => ({ id: p.id, label: p.nombre_pieza })),
],
[cotizacion.piezas]
);

const pieza = cotizacion.piezas.find((p) => p.id === tabActivo);
const esGeneral = tabActivo === "general" || !pieza;

const piezasVista = useMemo(
() => (esGeneral ? cotizacion.piezas : [pieza!]),
[esGeneral, cotizacion.piezas, pieza]
);

const filasVista = useMemo(
() => piezasVista.map((p) => construirFila(p, voucherData)),
[piezasVista, voucherData]
);

const filasComprobante = useMemo(
() => cotizacion.piezas.map((p) => construirFila(p, voucherData)),
[cotizacion.piezas, voucherData]
);

const subtotalOrden = useMemo(
() => filasComprobante.reduce((acc, f) => acc + f.total, 0),
[filasComprobante]
);

// 🔩 Total de accesorios en toda la orden — solo informativo,
// ya está contenido dentro de subtotalOrden (no se suma aparte).
const costoAccesoriosOrden = useMemo(
() => filasComprobante.reduce((acc, f) => acc + (f.costoAccesorios || 0), 0),
[filasComprobante]
);

const montoImpuestoOrden = cotizacion.monto_impuesto || 0;
const totalOrden = subtotalOrden + montoImpuestoOrden;

const { costoEnvio, totalConEnvio, montoAnticipo, montoSaldo } = useMemo(
() => calcularTotalesPedido(totalOrden, tipoEntrega),
[totalOrden, tipoEntrega]
);

const subtotalVista = useMemo(
() => filasVista.reduce((acc, f) => acc + f.total, 0),
[filasVista]
);

const costoAccesoriosVista = useMemo(
() => filasVista.reduce((acc, f) => acc + (f.costoAccesorios || 0), 0),
[filasVista]
);

const montoImpuestoVista = esGeneral ? montoImpuestoOrden : 0;
const totalVista = esGeneral ? totalConEnvio : subtotalVista;
const precioMostrado = esGeneral ? totalConEnvio : pieza!.precio_total_pieza;

const politicas = voucherData?.policies?.length
? voucherData.policies
: empresa?.garantia
? [{ label: "Garantía", text: empresa.garantia }]
: [];

const garantiaDias = voucherData?.garantiaDias ?? DEFAULT_GARANTIA_DIAS;

const materialNombre = cotizacion.piezas[0]?.filamento?.material || "PLA - Genérico";
const colorNombre = cotizacion.piezas[0]?.filamento?.color || "A definir / Según catálogo";
const imagenProducto = voucherData?.productImageUri;

const codigoPedido =
numeroPedido ||
`ORD-${fechaEmision.getFullYear()}-${cotizacion.id?.slice(0, 4)?.toUpperCase() ?? "0000"}`;
const nombreClienteMostrado = clienteNombre?.trim() || "Cliente";
const direccionLocal = ubicacionLocal?.trim() || empresa?.direccion || DEFAULT_UBICACION;
const direccionMapsUrl = ubicacionMapsUrl || empresa?.ubicacion_url || null;

const notasLegales = voucherData?.notasLegales?.length
? voucherData.notasLegales
: [
"Este documento es un comprobante de pedido y no reemplaza a la factura fiscal.",
`Garantía válida por ${garantiaDias} días tras la recepción del trabajo.`,
];

const qrImagenSrc = useMemo(
() =>
qrPagoUri ||
empresa?.qr_pago_url ||
`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
        `Anticipo pedido ${codigoPedido} - ${empresaNombre} - Monto: ${montoAnticipo.toFixed(2)} Bs`
      )}`,
[qrPagoUri, empresa?.qr_pago_url, codigoPedido, empresaNombre, montoAnticipo]
);

const qrPagoTitular = empresa?.qr_pago_titular ?? null;

return {
empresa,
empresaNombre,
voucherData,
tabs,
pieza,
esGeneral,
precioMostrado,
filasVista,
subtotalVista,
montoImpuestoVista,
totalVista,
costoAccesoriosVista,
filasComprobante,
subtotalOrden,
montoImpuestoOrden,
costoAccesoriosOrden,
costoEnvio,
totalConEnvio,
montoAnticipo,
montoSaldo,
politicas,
garantiaDias,
materialNombre,
colorNombre,
imagenProducto,
codigoPedido,
nombreClienteMostrado,
direccionLocal,
direccionMapsUrl,
notasLegales,
qrImagenSrc,
qrPagoTitular,
};
}

export type UseVoucherCotizacionReturn = ReturnType<typeof useVoucherCotizacion>;

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type {
TipoEntrega,
MetodoPago,
TipoMontoPago,
TipoPagoRegistro,
CotizacionPublica,
PiezaDetalle,
CrearPedidoDesdeCotizacionDTO,
} from "../types/voucher.types";
import { calcularTotalesPedido } from "../utils/calcularTotalesPedido";
import {
crearPedidoPendienteService,
actualizarOpcionesPedidoService,
registrarPagoPedidoService,
subirComprobantePagoService,
getPedidoPorCotizacionIdService,
getUltimoPagoPedidoService,
anularUltimoPagoPedidoService,
} from "../services/pedidos.service";

interface UseVoucherFlujoProps {
cotizacion: CotizacionPublica;
onAceptarPedidoSuccess?: (pedidoId: string) => void;
onSubirComprobante?: (file: File) => void;
onConfirmarPedidoEfectivo?: () => void;
}

export function useVoucherFlujo({
cotizacion,
onAceptarPedidoSuccess,
onSubirComprobante,
onConfirmarPedidoEfectivo,
}: UseVoucherFlujoProps) {
const router = useRouter();

const [tema, setTema] = useState<string>("rosa");
const [tabActivo, setTabActivo] = useState<string>("general");
const [pedidoAceptado, setPedidoAceptado] = useState<boolean>(false);
const [isCreatingPedido, setIsCreatingPedido] = useState<boolean>(false);
const [isUpdatingPedido, setIsUpdatingPedido] = useState<boolean>(false);
const [pedidoId, setPedidoId] = useState<string | null>(null);

const [tipoEntrega, setTipoEntrega] = useState<TipoEntrega | null>(null);
const [metodoPago, setMetodoPago] = useState<MetodoPago | null>(null);

const [direccionDomicilio, setDireccionDomicilio] = useState<string>("");
const [ubicacionUrl, setUbicacionUrl] = useState<string | null>(null);
const [obteniendoUbicacion, setObteniendoUbicacion] = useState<boolean>(false);
const [errorUbicacion, setErrorUbicacion] = useState<string | null>(null);

const [comprobanteArchivo, setComprobanteArchivo] = useState<File | null>(null);
const [pedidoConfirmadoEfectivo, setPedidoConfirmadoEfectivo] = useState<boolean>(false);

const [pagoId, setPagoId] = useState<string | null>(null);
const [comprobanteVerificado, setComprobanteVerificado] = useState<boolean>(false);

const [isRegistrandoPago, setIsRegistrandoPago] = useState<boolean>(false);

const fileInputRef = useRef<HTMLInputElement>(null);
const fechaEmision = new Date();

// 1. Cargar estado inicial del pedido y su último pago
useEffect(() => {
let activo = true;

    (async () => {
      const pedidoExistente = await getPedidoPorCotizacionIdService(cotizacion.id);
      if (!activo || !pedidoExistente) return;

      setPedidoId(pedidoExistente.id);
      setPedidoAceptado(true);

      if (pedidoExistente.envio_tipo) {
        setTipoEntrega(pedidoExistente.envio_tipo as TipoEntrega);
      }

      if (pedidoExistente.envio_direccion) {
        setDireccionDomicilio(pedidoExistente.envio_direccion);
      }

      if (pedidoExistente.envio_ubicacion_url) {
        setUbicacionUrl(pedidoExistente.envio_ubicacion_url);
      }

      const ultimoPago = await getUltimoPagoPedidoService(pedidoExistente.id);
      if (ultimoPago && activo) {
        setMetodoPago(ultimoPago.metodo as MetodoPago);
        setPagoId(ultimoPago.id);
        setComprobanteVerificado(Boolean(ultimoPago.verificado));
        if (ultimoPago.metodo === "efectivo") setPedidoConfirmadoEfectivo(true);
      }
    })();

    return () => {
      activo = false;
    };

}, [cotizacion.id]);

// 2. Suscripción Realtime: Cambios en la verificación del PAGO
useEffect(() => {
if (!pagoId) return;

    const channel = supabase
      .channel(`realtime-pago-${pagoId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pedido_pagos",
          filter: `id=eq.${pagoId}`,
        },
        (payload) => {
          if (payload.new && typeof payload.new.verificado !== "undefined") {
            setComprobanteVerificado(Boolean(payload.new.verificado));
          }
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };

}, [pagoId, router]);

// 3. Suscripción Realtime: Cambios directos en la tabla PEDIDOS
useEffect(() => {
if (!pedidoId) return;

    const channel = supabase
      .channel(`realtime-pedido-${pedidoId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pedidos",
          filter: `id=eq.${pedidoId}`,
        },
        (payload) => {
          if (payload.new?.envio_tipo) {
            setTipoEntrega(payload.new.envio_tipo as TipoEntrega);
          }
          if (payload.new?.envio_direccion) {
            setDireccionDomicilio(payload.new.envio_direccion);
          }
          if (payload.new?.envio_ubicacion_url) {
            setUbicacionUrl(payload.new.envio_ubicacion_url);
          }
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };

}, [pedidoId, router]);

const alternarTema = () => setTema((prev) => (prev === "rosa" ? "morado" : "rosa"));

const handleAceptarPedido = async () => {
if (isCreatingPedido || pedidoId) return;

    try {
      setIsCreatingPedido(true);

      const descripcionPiezas = cotizacion.piezas?.length
        ? cotizacion.piezas.map((p: PiezaDetalle) => p.nombre_pieza).join(", ")
        : "Pieza 3D personalizada";

      const dto: CrearPedidoDesdeCotizacionDTO = {
        cotizacionId: cotizacion.id,
        empresaId: cotizacion.empresa?.id ?? "",
        clienteId: null,
        creadoPor: null,
        piezaDescripcion: descripcionPiezas,
        pagoTotal: cotizacion.precio_final ?? 0,
        pagoAnticipoPct: 50,
      };

      const pedidoCreado = await crearPedidoPendienteService(dto);

      setPedidoId(pedidoCreado.id);
      setPedidoAceptado(true);
      onAceptarPedidoSuccess?.(pedidoCreado.id);
    } catch (error) {
      console.error("Error al procesar el pedido:", error);
      alert("Ocurrió un error al crear tu pedido. Por favor intenta nuevamente.");
    } finally {
      setIsCreatingPedido(false);
    }

};

const handleSeleccionarEntrega = async (tipo: TipoEntrega) => {
setTipoEntrega(tipo);
if (!pedidoId) return;

    try {
      setIsUpdatingPedido(true);
      const { costoEnvio, totalConEnvio } = calcularTotalesPedido(
        cotizacion.precio_final ?? 0,
        tipo
      );

      await actualizarOpcionesPedidoService(pedidoId, {
        envioTipo: tipo,
        envioCosto: costoEnvio,
        pagoTotal: totalConEnvio,
      });
    } catch (error) {
      console.error("Error al guardar tipo de entrega:", error);
    } finally {
      setIsUpdatingPedido(false);
    }

};

const handleSeleccionarPago = (metodo: MetodoPago) => {
setMetodoPago(metodo);
};

const handleGuardarDireccion = async (direccion: string) => {
setDireccionDomicilio(direccion);
if (!pedidoId) return;

    try {
      setIsUpdatingPedido(true);
      await actualizarOpcionesPedidoService(pedidoId, { envioDireccion: direccion });
    } catch (error) {
      console.error("Error al guardar la dirección:", error);
    } finally {
      setIsUpdatingPedido(false);
    }

};

const handleUsarUbicacionActual = () => {
if (!("geolocation" in navigator)) {
setErrorUbicacion("Tu navegador no soporta geolocalización.");
return;
}

    setObteniendoUbicacion(true);
    setErrorUbicacion(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
        setUbicacionUrl(mapsUrl);

        if (pedidoId) {
          try {
            setIsUpdatingPedido(true);
            await actualizarOpcionesPedidoService(pedidoId, { envioUbicacionUrl: mapsUrl });
          } catch (error) {
            console.error("Error al guardar la ubicación:", error);
            setErrorUbicacion("No se pudo guardar la ubicación. Intenta nuevamente.");
          } finally {
            setIsUpdatingPedido(false);
          }
        }
        setObteniendoUbicacion(false);
      },
      (geoError) => {
        setObteniendoUbicacion(false);
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setErrorUbicacion("Debes permitir el acceso a tu ubicación para usar esta opción.");
        } else {
          setErrorUbicacion("No se pudo obtener tu ubicación. Intenta nuevamente.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

};

const handleSeleccionarComprobante = () => {
if (isRegistrandoPago) return;
fileInputRef.current?.click();
};

const handleComprobanteChange = async (
e: React.ChangeEvent<HTMLInputElement>,
tipoMontoPago: TipoMontoPago | null = null
) => {
const file = e.target.files?.[0];
if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Solo se permiten archivos de imagen (JPG, PNG, WEBP, etc.).");
      if (e.target) e.target.value = "";
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (isRegistrandoPago) {
      e.target.value = "";
      return;
    }

    setComprobanteArchivo(file);
    onSubirComprobante?.(file);
    e.target.value = "";

    if (!pedidoId || !tipoEntrega) return;

    try {
      setIsRegistrandoPago(true);
      setIsUpdatingPedido(true);

      const { montoAnticipo, totalConEnvio } = calcularTotalesPedido(
        cotizacion.precio_final ?? 0,
        tipoEntrega
      );

      const esTotal = tipoMontoPago === "total";
      const tipoPago: TipoPagoRegistro = esTotal ? "pago_final" : "anticipo";
      const montoEsperado = esTotal ? totalConEnvio : montoAnticipo;

      const comprobanteUrl = await subirComprobantePagoService(pedidoId, file);

      const pago = await registrarPagoPedidoService(pedidoId, {
        tipo: tipoPago,
        metodo: "qr",
        comprobanteUrl,
        montoEsperado,
      });

      setPagoId(pago.id);
      setComprobanteVerificado(Boolean(pago.verificado));
    } catch (error) {
      console.error("Error al registrar el pago QR:", error);
      alert("No se pudo registrar tu comprobante. Intenta nuevamente.");
    } finally {
      setIsUpdatingPedido(false);
      setIsRegistrandoPago(false);
    }

};

const handleConfirmarEfectivo = async (tipoMontoPago: TipoMontoPago | null = null) => {
if (!pedidoId || !tipoEntrega || isRegistrandoPago) return;

    try {
      setIsRegistrandoPago(true);
      setIsUpdatingPedido(true);

      const { montoAnticipo, totalConEnvio } = calcularTotalesPedido(
        cotizacion.precio_final ?? 0,
        tipoEntrega
      );

      const esTotal = tipoMontoPago === "total";
      const tipoPago: TipoPagoRegistro = esTotal ? "pago_final" : "anticipo";
      const montoEsperado = esTotal ? totalConEnvio : montoAnticipo;

      const pago = await registrarPagoPedidoService(pedidoId, {
        tipo: tipoPago,
        metodo: "efectivo",
        montoEsperado,
      });

      setPagoId(pago.id);
      setComprobanteVerificado(Boolean(pago.verificado));
      setPedidoConfirmadoEfectivo(true);
      onConfirmarPedidoEfectivo?.();
    } catch (error) {
      console.error("Error al confirmar el pago en efectivo:", error);
      alert("No se pudo confirmar tu pedido. Intenta nuevamente.");
    } finally {
      setIsUpdatingPedido(false);
      setIsRegistrandoPago(false);
    }

};

const handleCambiarOpciones = async () => {
if (pedidoId) {
try {
await anularUltimoPagoPedidoService(pedidoId);
} catch (error) {
console.warn("⚠️ No se pudo anular el pago previo:", error);
}
}

    setTipoEntrega(null);
    setMetodoPago(null);
    setPagoId(null);
    setPedidoConfirmadoEfectivo(false);
    setComprobanteArchivo(null);
    setComprobanteVerificado(false);
    setErrorUbicacion(null);

};

const seleccionCompleta = Boolean(tipoEntrega && metodoPago);

return {
tema,
alternarTema,
tabActivo,
setTabActivo,
pedidoAceptado,
pedidoId,
pagoId,
isCreatingPedido,
isUpdatingPedido,
tipoEntrega,
metodoPago,
direccionDomicilio,
ubicacionUrl,
obteniendoUbicacion,
errorUbicacion,
comprobanteArchivo,
pedidoConfirmadoEfectivo,
comprobanteVerificado,
seleccionCompleta,
fechaEmision,
fileInputRef,
handleAceptarPedido,
handleSeleccionarEntrega,
handleSeleccionarPago,
handleGuardarDireccion,
handleUsarUbicacionActual,
handleSeleccionarComprobante,
handleComprobanteChange,
handleConfirmarEfectivo,
handleCambiarOpciones,
};
}

// src/features/voucher/services/getCotizacionPorToken.ts
import { supabaseServer } from "@/lib/supabaseServer"; // 🔒 USAR SIEMPRE EL CLIENTE DEL SERVIDOR
import type {
CotizacionPublica,
PiezaDetalle,
EmpresaInfo,
VoucherData,
FilamentoInfo,
AccesorioAplicado,
} from "../types/voucher.types";

interface DBFilamento {
id: string;
material: string;
color: string;
color_hex?: string | null;
marca?: string | null;
}

// 🔩 Catálogo de accesorio (tabla `accesorios`)
interface DBAccesorioCatalogo {
nombre: string;
descripcion?: string | null;
unidad_medida?: string | null;
}

// 🔩 Renglón de la tabla puente `cotizacion_item_accesorios`
interface DBCotizacionItemAccesorio {
id: string;
accesorio_id: string;
cantidad: number;
costo_unitario_aplicado: number;
costo_total_accesorio: number; // columna GENERATED
accesorios: DBAccesorioCatalogo | DBAccesorioCatalogo[] | null;
}

interface DBCotizacionItem {
id: string;
nombre_pieza: string | null;
cantidad: number | null;
peso_gramos: number | null;
tiempo_impresion_horas: number | null;
tiempo_preparacion_minutos: number | null;
tiempo_postprocesado_minutos: number | null;
costo_material: number | null;
costo_energia: number | null;
costo_amortizacion: number | null;
costo_mantenimiento: number | null;
costo_mano_obra: number | null;
costo_subtotal_item: number | null;
filamento_id?: string | null;
imagen_url?: string | null;
filamentos: DBFilamento | DBFilamento[] | null;
cotizacion_item_accesorios?: DBCotizacionItemAccesorio[] | null;
}

interface DBConfiguracionEmpresa {
qr_pago_url?: string | null;
qr_pago_titular?: string | null;
}

interface DBEmpresa {
id: string;
nombre_comercial?: string | null;
razon_social?: string | null;
logo_url?: string | null;
garantia?: string | null;
sitio_web?: string | null;
nit?: string | null;
whatsapp?: string | null;
direccion_fiscal?: string | null;
instagram?: string | null;
facebook?: string | null;
ciudad?: string | null;
ubicacion_url?: string | null;
configuracion_empresa?: DBConfiguracionEmpresa | DBConfiguracionEmpresa[] | null;
}

// 🔩 Mapea los renglones de cotizacion_item_accesorios a AccesorioAplicado[]
function mapearAccesoriosPieza(item: DBCotizacionItem): AccesorioAplicado[] {
const raw = item.cotizacion_item_accesorios ?? [];
return raw.map((a) => {
const catalogo = Array.isArray(a.accesorios) ? a.accesorios[0] : a.accesorios;
return {
id: a.id,
accesorioId: a.accesorio_id,
nombre: catalogo?.nombre || "Accesorio",
descripcion: catalogo?.descripcion || null,
cantidad: Number(a.cantidad) || 0,
unidadMedida: catalogo?.unidad_medida || "unidad",
costoUnitario: Number(a.costo_unitario_aplicado) || 0,
costoTotal: Number(a.costo_total_accesorio) || 0,
};
});
}

function mapearPiezaItem(
item: DBCotizacionItem,
costoDirectoTotal: number,
costoFallosTotal: number,
montoGananciaTotal: number,
montoImpuestoTotal: number
): PiezaDetalle {
const cantidad = Number(item.cantidad) || 1;
const subtotalDirecto = Number(item.costo_subtotal_item) || 0;

const proporcionPct = costoDirectoTotal > 0 ? subtotalDirecto / costoDirectoTotal : 0;
const costoFallosPieza = costoFallosTotal _ proporcionPct;
const montoGananciaPieza = montoGananciaTotal _ proporcionPct;
const costoBasePieza = subtotalDirecto + costoFallosPieza;
const impuestoPieza = montoImpuestoTotal \* proporcionPct;

const precioTotalPieza =
subtotalDirecto > 0
? costoBasePieza + montoGananciaPieza + impuestoPieza
: subtotalDirecto;

const rawFilamento = Array.isArray(item.filamentos)
? item.filamentos[0]
: item.filamentos;

const filamento: FilamentoInfo | null =
rawFilamento && rawFilamento.material
? {
id: rawFilamento.id,
material: rawFilamento.material,
color: rawFilamento.color,
color_hex: rawFilamento.color_hex || null,
marca: rawFilamento.marca || null,
}
: null;

// 🔩 Accesorios de esta pieza — su costo YA está reflejado dentro de
// costo_subtotal_item (calculado al crear la cotización). Aquí solo lo desglosamos.
const accesorios = mapearAccesoriosPieza(item);
const costoAccesoriosTotal = accesorios.reduce((acc, a) => acc + a.costoTotal, 0);

return {
id: item.id,
nombre_pieza: item.nombre_pieza || "Pieza sin nombre",
cantidad,
precio_total_pieza: precioTotalPieza,
imagen_url: item.imagen_url || null,
peso_gramos: item.peso_gramos ? Number(item.peso_gramos) : null,
tiempo_impresion_horas: item.tiempo_impresion_horas ? Number(item.tiempo_impresion_horas) : null,
tiempo_preparacion_minutos: item.tiempo_preparacion_minutos ? Number(item.tiempo_preparacion_minutos) : null,
tiempo_postprocesado_minutos: item.tiempo_postprocesado_minutos ? Number(item.tiempo_postprocesado_minutos) : null,
filamento_id: item.filamento_id || filamento?.id || null,
filamento,
accesorios,
costo_accesorios_total: costoAccesoriosTotal,
costo_material: Number(item.costo_material) || 0,
costo_mano_obra: Number(item.costo_mano_obra) || 0,
costo_depreciacion: Number(item.costo_amortizacion) || 0,
costo_energia: Number(item.costo_energia) || 0,
costo_mantenimiento: Number(item.costo_mantenimiento) || 0,
subtotal_directo: subtotalDirecto,
proporcion_pct: proporcionPct \* 100,
costo_fallos_pieza: costoFallosPieza,
costo_base_pieza: costoBasePieza,
monto_ganancia_pieza: montoGananciaPieza,
};
}

export async function getCotizacionPorToken(token: string): Promise<CotizacionPublica | null> {
try {
// 🔒 Usamos supabaseServer para saltarnos las restricciones RLS con permisos de servidor
const { data, error } = await supabaseServer
.from("cotizaciones")
.select(`         id,
        created_at,
        codigo_cotizacion,
        cliente_nombre,
        cliente_contacto,
        costo_directo_total,
        costo_indirecto_total,
        costo_fallos_total,
        costo_diseno_total,
        subtotal_costo_base,
        monto_ganancia,
        monto_impuesto,
        precio_final,
        margen_ganancia_aplicado_pct,
        estado,
        notas,
        imagen_referencia_url,
        voucher_data,
        empresa:empresas (
          id,
          nombre_comercial,
          razon_social,
          logo_url,
          garantia,
          sitio_web,
          nit,
          whatsapp,
          direccion_fiscal,
          instagram,
          facebook,
          ciudad,
          ubicacion_url,
          configuracion_empresa (
            qr_pago_url,
            qr_pago_titular
          )
        ),
        cotizacion_items (
          id,
          nombre_pieza,
          cantidad,
          peso_gramos,
          tiempo_impresion_horas,
          tiempo_preparacion_minutos,
          tiempo_postprocesado_minutos,
          costo_material,
          costo_energia,
          costo_amortizacion,
          costo_mantenimiento,
          costo_mano_obra,
          costo_subtotal_item,
          filamento_id,
          imagen_url,
          filamentos (
            id,
            material,
            color,
            color_hex,
            marca
          ),
          cotizacion_item_accesorios (
            id,
            accesorio_id,
            cantidad,
            costo_unitario_aplicado,
            costo_total_accesorio,
            accesorios (
              nombre,
              descripcion,
              unidad_medida
            )
          )
        )
      `)
.eq("token_publico", token)
.single();

    if (error || !data) {
      console.error("[Voucher Service] Error al consultar la cotización:", error);
      return null;
    }

    const voucherDataObj = (data.voucher_data as VoucherData) || null;

    const costoDirectoTotal = Number(data.costo_directo_total) || 0;
    const costoFallosTotal = Number(data.costo_fallos_total) || 0;
    const montoGananciaTotal = Number(data.monto_ganancia) || 0;
    const montoImpuestoTotal = Number(data.monto_impuesto) || 0;

    const rawItems = (data.cotizacion_items as unknown as DBCotizacionItem[]) || [];
    const piezasMapeadas = rawItems.map((item) =>
      mapearPiezaItem(
        item,
        costoDirectoTotal,
        costoFallosTotal,
        montoGananciaTotal,
        montoImpuestoTotal
      )
    );

    const rawEmpresa = (Array.isArray(data.empresa) ? data.empresa[0] : data.empresa) as DBEmpresa | null;

    const rawConfig = rawEmpresa
      ? (Array.isArray(rawEmpresa.configuracion_empresa)
          ? rawEmpresa.configuracion_empresa[0]
          : rawEmpresa.configuracion_empresa)
      : null;

    const empresaMapeada: EmpresaInfo | null = rawEmpresa
      ? {
          id: rawEmpresa.id,
          nombre: rawEmpresa.nombre_comercial || rawEmpresa.razon_social || "Empresa",
          nombre_comercial: rawEmpresa.nombre_comercial,
          razon_social: rawEmpresa.razon_social,
          logo_url: rawEmpresa.logo_url,
          garantia: rawEmpresa.garantia,
          sitio_web: rawEmpresa.sitio_web,
          nit: rawEmpresa.nit,
          telefono: rawEmpresa.whatsapp || null,
          whatsapp_url: rawEmpresa.whatsapp ? `https://wa.me/${rawEmpresa.whatsapp}` : null,
          direccion: rawEmpresa.direccion_fiscal || null,
          ciudad: rawEmpresa.ciudad || null,
          instagram_url: rawEmpresa.instagram || null,
          facebook_url: rawEmpresa.facebook || null,
          ubicacion_url: rawEmpresa.ubicacion_url || null,
          qr_pago_url: rawConfig?.qr_pago_url || null,
          qr_pago_titular: rawConfig?.qr_pago_titular || null,
        }
      : null;

    return {
      id: data.id,
      creado_en: data.created_at,
      codigo_cotizacion: data.codigo_cotizacion ? String(data.codigo_cotizacion) : null,
      precio_final: Number(data.precio_final) || 0,
      monto_impuesto: data.monto_impuesto ? Number(data.monto_impuesto) : null,
      costo_diseno_total: Number(data.costo_diseno_total) || 0,
      costo_directo_total: costoDirectoTotal,
      costo_indirecto_total: Number(data.costo_indirecto_total) || 0,
      costo_fallos_total: costoFallosTotal,
      subtotal_costo_base: Number(data.subtotal_costo_base) || 0,
      monto_ganancia: montoGananciaTotal,
      margen_ganancia_aplicado_pct: Number(data.margen_ganancia_aplicado_pct) || 0,
      cliente_nombre: data.cliente_nombre || null,
      cliente_contacto: data.cliente_contacto || null,
      estado: data.estado || null,
      notas: data.notas || null,
      imagen_referencia_url: data.imagen_referencia_url || voucherDataObj?.productImageUri || null,
      piezas: piezasMapeadas,
      empresa: empresaMapeada,
      voucher_data: voucherDataObj,
    };

} catch (err) {
console.error("[Voucher Service] Excepción no controlada:", err);
return null;
}
}

import type { RefObject, ChangeEvent } from "react";

export type TipoEntrega = "recoger" | "domicilio";
export type MetodoPago = "efectivo" | "qr";
export type TipoMontoPago = "anticipo" | "total";
export type EstadoPagoPedido = "sin_pagar" | "anticipo" | "pagado";
export type TipoPagoRegistro = "anticipo" | "pago_final";
export type Tema = "rosa" | "morado";
export type TabId = "general" | string;

// ==========================================
// DTOs & Interfaces de Pago / Pedido
// ==========================================

export interface CrearPedidoDesdeCotizacionDTO {
cotizacionId: string;
empresaId: string;
clienteId?: string | null;
envioTipo?: TipoEntrega | string | null;
creadoPor?: string | null;
piezaDescripcion: string;
pagoTotal: number;
pagoAnticipoPct?: number;
}

export interface ActualizarOpcionesPedidoDTO {
envioTipo?: TipoEntrega | string | null;
envioCosto?: number | null;
pagoTotal?: number | null;
pagoAnticipoPct?: number;
envioDireccion?: string | null;
envioUbicacionUrl?: string | null;
}

export interface RegistrarPagoPedidoDTO {
tipo: TipoPagoRegistro;
metodo: MetodoPago;
comprobanteUrl?: string | null;
montoEsperado?: number;
}

export interface PedidoExistente {
id: string;
estado: string;
envio_tipo: string | null;
envio_costo: number | null;
envio_direccion: string | null;
envio_ubicacion_url: string | null;
pago_total: number | null;
pago_monto_cobrado: number | null;
pago_estado: EstadoPagoPedido | string | null;
}

export interface UltimoPago {
id: string;
metodo: MetodoPago;
tipo: TipoPagoRegistro | string;
monto: number;
comprobante_url: string | null;
verificado: boolean;
}

// ==========================================
// Dominios Principales (Filamento, Accesorios, Pieza, Empresa)
// ==========================================

export interface FilamentoInfo {
id: string;
material: string;
color: string;
color_hex?: string | null;
marca?: string | null;
}

/\*\*

- 🔩 Accesorio aplicado a una pieza (proviene de cotizacion_item_accesorios
- - su catálogo accesorios). costoTotal ya viene calculado por la columna
- generada `costo_total_accesorio` (cantidad _ costo_unitario_aplicado).
  _/
  export interface AccesorioAplicado {
  id: string;
  accesorioId: string;
  nombre: string;
  descripcion?: string | null;
  cantidad: number;
  unidadMedida: string;
  costoUnitario: number;
  costoTotal: number;
  }

export interface PiezaDetalle {
id: string;
nombre_pieza: string;
cantidad: number;
precio_total_pieza: number;
imagen_url?: string | null;

filamento_id?: string | null;
filamento?: FilamentoInfo | null;

// 🔩 Accesorios aplicados a esta pieza (ya incluidos dentro de
// precio_total_pieza / costo_subtotal_item — ver mapearPiezaItem)
accesorios: AccesorioAplicado[];
costo_accesorios_total: number;

peso_gramos?: number | null;
tiempo_impresion_horas?: number | null;
tiempo_preparacion_minutos?: number | null;
tiempo_postprocesado_minutos?: number | null;

costo_material: number;
costo_mano_obra: number;
costo_depreciacion: number;
costo_energia: number;
costo_mantenimiento: number;
subtotal_directo: number;
proporcion_pct: number;
costo_fallos_pieza: number;
costo_base_pieza: number;
monto_ganancia_pieza: number;
}

export interface EmpresaInfo {
id: string;
nombre: string;
nombre_comercial?: string | null;
razon_social?: string | null;
logo_url?: string | null;
garantia?: string | null;
sitio_web?: string | null;
nit?: string | null;
telefono?: string | null;
direccion?: string | null;
ciudad?: string | null;
whatsapp_url?: string | null;
tiktok_url?: string | null;
instagram_url?: string | null;
facebook_url?: string | null;
ubicacion_url?: string | null;
qr_pago_url?: string | null;
qr_pago_titular?: string | null;
}

export interface VoucherPolicy {
label: string;
text: string;
}

export interface VoucherData {
documentTitle?: string | null;
companyTagline?: string | null;
validityLabel?: string | null;
footerNote?: string | null;
logoUri?: string | null;
productImageUri?: string | null;
policies?: VoucherPolicy[] | null;
garantiaDias?: number | null;
notasLegales?: string[] | null;
}

export interface CotizacionPublica {
id: string;
creado_en: string;
codigo_cotizacion?: string | null;
precio_final: number;
monto_impuesto?: number | null;
porcentaje_impuesto?: number | null;
costo_diseno_total: number;
costo_directo_total: number;
costo_indirecto_total: number;
costo_fallos_total: number;
subtotal_costo_base: number;
monto_ganancia: number;
margen_ganancia_aplicado_pct: number;
cliente_nombre?: string | null;
cliente_contacto?: string | null;
estado?: string | null;
notas?: string | null;
imagen_referencia_url?: string | null;
piezas: PiezaDetalle[];
empresa?: EmpresaInfo | null;
voucher_data?: VoucherData | null;
}

export interface FilaVoucher {
pieza: PiezaDetalle;
descripcion: string;
cantidad: number;
precioUnitario: number;
total: number;
material: string;
color: string;
colorHex?: string | null;
materialColor: string;
detalleTecnico?: string | null;

// 🔩 Desglose de accesorios de esta fila/pieza (informativo — ya incluido en `total`)
accesorios: AccesorioAplicado[];
costoAccesorios: number;
}

// ==========================================
// Props de Componentes
// ==========================================

export interface VoucherPublicoProps {
cotizacion: CotizacionPublica;
onAceptarPedido?: () => void;
onCancelarPedido?: () => void;
clienteNombre?: string;
clienteDocumento?: string;
clienteTelefono?: string;
atendidoPor?: string;
numeroPedido?: string;
qrPagoUri?: string;
ubicacionLocal?: string;
ubicacionMapsUrl?: string;
onSubirComprobante?: (archivo: File) => void;
onConfirmarPedidoEfectivo?: () => void;
instagramUrl?: string;
whatsappUrl?: string;
facebookUrl?: string;
tiktokUrl?: string;
}

export interface VoucherTablaResumenProps {
filas: FilaVoucher[];
costoDisenoTotal?: number | null;
subtotal: number;
montoImpuesto: number;
total: number;
}

export interface VoucherHeaderProps {
empresaNombre?: string | null;
empresa?: EmpresaInfo | null;
voucherData?: VoucherData | null;
creadoEn?: string;
tema: Tema;
onAlternarTema: () => void;
}

export interface TicketComprobanteProps {
empresa?: EmpresaInfo | null;
empresaNombre?: string | null;
voucherData?: VoucherData | null;
codigoPedido?: string | null;
fechaEmision?: Date | string;
atendidoPor?: string;
nombreCliente?: string | null;
clienteDocumento?: string;
clienteTelefono?: string;
tipoEntrega: TipoEntrega | null;
filasComprobante: FilaVoucher[];
subtotalOrden: number;
montoImpuestoOrden: number;
costoEnvio: number;
costoDiseno?: number | string;
totalConEnvio: number;
montoAnticipo: number;
montoSaldo: number;
metodoPago: MetodoPago | null;
tipoMontoPago?: TipoMontoPago | null;
qrImagenSrc?: string | null;
comprobanteArchivo: File | null;
pedidoConfirmadoEfectivo: boolean;
verificado?: boolean;
direccionLocal?: string | null;
notasLegales?: string[] | null;
fileInputRef: RefObject<HTMLInputElement>;
onSeleccionarComprobante: () => void;
onComprobanteChange: (
e: ChangeEvent<HTMLInputElement>,
tipoMontoPago?: TipoMontoPago | null
) => void;
onConfirmarEfectivo: () => void;
onCambiarOpciones: () => void;
}

//src/features/voucher/utils/voucherFormatters.ts
import type { PiezaDetalle, FilaVoucher } from "../types/voucher.types";

export function formatBs(monto: number): string {
const numero = new Intl.NumberFormat("es-BO", {
minimumFractionDigits: 2,
maximumFractionDigits: 2,
}).format(monto);
return `${numero} Bs`;
}

export function formatFecha(iso?: string): string {
if (!iso) return formatFecha(new Date().toISOString());
try {
return new Date(iso).toLocaleDateString("es-BO", {
day: "numeric",
month: "long",
year: "numeric",
});
} catch {
return iso;
}
}

export function formatFechaHora(fecha: Date): string {
const fechaTexto = fecha.toLocaleDateString("es-BO", {
day: "2-digit",
month: "2-digit",
year: "numeric",
});
const horaTexto = fecha.toLocaleTimeString("es-BO", {
hour: "2-digit",
minute: "2-digit",
hour12: false,
});
return `${fechaTexto} · ${horaTexto}`;
}

/\*\*

- 🔩 Formatea cantidad + unidad de medida de un accesorio de forma legible.
- Ej: (2, "unidad") -> "2 unidades" | (1.5, "metro") -> "1.5 metro"
  \*/
  export function formatCantidadUnidad(cantidad: number, unidadMedida?: string | null): string {
  const unidad = (unidadMedida || "unidad").trim().toLowerCase();
  if (unidad === "unidad") {
  return `${cantidad} ${cantidad === 1 ? "unidad" : "unidades"}`;
  }
  return `${cantidad} ${unidad}`;
  }

export function detalleTecnicoPieza(p: PiezaDetalle): string | null {
const partes: string[] = [];
if (typeof p.peso_gramos === "number" && p.peso_gramos > 0) {
partes.push(`Peso: ~${p.peso_gramos}g`);
}
if (typeof p.tiempo_impresion_horas === "number" && p.tiempo_impresion_horas > 0) {
partes.push(`Tiempo: ${p.tiempo_impresion_horas}h`);
}
return partes.length > 0 ? partes.join(" · ") : null;
}

export function mapearPiezaAFilaVoucher(pieza: PiezaDetalle): FilaVoucher {
const material = pieza.filamento?.material || "PLA";
const color = pieza.filamento?.color || "Estándar";
const colorHex = pieza.filamento?.color_hex || null;

return {
pieza,
descripcion: pieza.nombre_pieza,
cantidad: pieza.cantidad,
precioUnitario: pieza.cantidad > 0 ? pieza.precio_total_pieza / pieza.cantidad : 0,
total: pieza.precio_total_pieza,
material,
color,
colorHex,
materialColor: `${material} - ${color}`,
detalleTecnico: detalleTecnicoPieza(pieza),
accesorios: pieza.accesorios ?? [],
costoAccesorios: pieza.costo_accesorios_total ?? 0,
};
}

export function mapearPiezasAFilasVoucher(piezas: PiezaDetalle[]): FilaVoucher[] {
if (!Array.isArray(piezas)) return [];
return piezas.map(mapearPiezaAFilaVoucher);
}

// src/features/voucher/components/VoucherHeroCard.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { Layers, Package, Palette, Maximize2, X } from "lucide-react";
import { formatBs } from "../utils/voucherFormatters";
import type { CotizacionPublica } from "../types/voucher.types";

interface VoucherHeroCardProps {
cotizacion: CotizacionPublica;
piezaSeleccionadaId?: string | null;
}

function obtenerUrlValida(val: unknown): string | null {
if (typeof val === "string" && val.trim().length > 0) {
return val;
}
return null;
}

export function VoucherHeroCard({
cotizacion,
piezaSeleccionadaId,
}: VoucherHeroCardProps) {
const [imagenAmpliada, setImagenAmpliada] = useState<string | null>(null);

const piezaSeleccionada = piezaSeleccionadaId
? cotizacion.piezas.find((p) => p.id === piezaSeleccionadaId)
: null;

const esGeneral = !piezaSeleccionada;

const precioMostrado = piezaSeleccionada
? piezaSeleccionada.precio_total_pieza
: cotizacion.precio_final;

// Todas las fotos disponibles (una por pieza) — para el collage de "General"
const imagenesPiezas = cotizacion.piezas
.map((p) => ({
id: p.id,
nombre: p.nombre_pieza,
url: obtenerUrlValida(p.imagen_url),
}))
.filter((p): p is { id: string; nombre: string; url: string } => Boolean(p.url));

const imagenPiezaSeleccionada = piezaSeleccionada
? obtenerUrlValida(piezaSeleccionada.imagen_url)
: null;

const cerrarModal = useCallback(() => setImagenAmpliada(null), []);

const manejarKeyDown = useCallback(
(e: KeyboardEvent) => {
if (e.key === "Escape") cerrarModal();
},
[cerrarModal],
);

useEffect(() => {
if (imagenAmpliada) {
window.addEventListener("keydown", manejarKeyDown);
document.body.style.overflow = "hidden";
} else {
document.body.style.overflow = "unset";
}
return () => {
window.removeEventListener("keydown", manejarKeyDown);
document.body.style.overflow = "unset";
};
}, [imagenAmpliada, manejarKeyDown]);

let materialTxt = "No especificado";
let colorTxt = "No especificado";
let colorHex: string | null = null;

if (piezaSeleccionada) {
materialTxt = piezaSeleccionada.filamento?.material || "No especificado";
colorTxt = piezaSeleccionada.filamento?.color || "No especificado";
colorHex = piezaSeleccionada.filamento?.color_hex || null;
} else if (cotizacion.piezas && cotizacion.piezas.length > 0) {
const materialesUnicos = Array.from(
new Set(
cotizacion.piezas
.map((p) => p.filamento?.material)
.filter((m): m is string => Boolean(m)),
),
);

    const coloresUnicos = Array.from(
      new Set(
        cotizacion.piezas
          .map((p) => p.filamento?.color)
          .filter((c): c is string => Boolean(c)),
      ),
    );

    if (materialesUnicos.length === 1) {
      materialTxt = materialesUnicos[0];
    } else if (materialesUnicos.length > 1) {
      materialTxt = "Múltiples materiales";
    }

    if (coloresUnicos.length === 1) {
      colorTxt = coloresUnicos[0];
      const primerHex = cotizacion.piezas.find((p) => p.filamento?.color_hex);
      colorHex = primerHex?.filamento?.color_hex || null;
    } else if (coloresUnicos.length > 1) {
      colorTxt = "Varios colores";
    }

}

return (
<>
<div className="mt-6 flex flex-col items-center gap-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:flex-row md:items-stretch md:p-6">
{/_ ── Bloque de imagen ── _/}
{esGeneral ? (
imagenesPiezas.length > 0 ? (
<div className="grid w-full grid-cols-2 gap-2 md:w-1/2">
{imagenesPiezas.slice(0, 4).map((img, idx) => {
const esOverflow = idx === 3 && imagenesPiezas.length > 4;
return (
<div
key={img.id}
onClick={() => setImagenAmpliada(img.url)}
className="group relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50 shadow-inner transition-all hover:border-slate-300"
title={img.nombre} >
{/_ eslint-disable-next-line @next/next/no-img-element _/}
<img
                      src={img.url}
                      alt={img.nombre}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
<div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/20" />
{esOverflow && (
<div className="absolute inset-0 flex items-center justify-center bg-black/60 text-lg font-bold text-white">
+{imagenesPiezas.length - 3}
</div>
)}
<div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded-md bg-black/65 px-2 py-1 text-[10px] font-semibold text-white opacity-0 backdrop-blur-md transition-opacity group-hover:opacity-100">
<Maximize2 className="h-3 w-3" />
</div>
</div>
);
})}
</div>
) : (
<div className="flex aspect-square w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/80 text-xs font-semibold text-slate-400 md:w-1/2">
<div className="mb-2 rounded-full bg-slate-100 p-3.5 text-slate-400">
<Package className="h-8 w-8" />
</div>
<span>Sin vista previa disponible</span>
</div>
)
) : imagenPiezaSeleccionada ? (
<div
onClick={() => setImagenAmpliada(imagenPiezaSeleccionada)}
className="group relative aspect-square w-full cursor-pointer overflow-hidden rounded-xl border border-slate-200/70 bg-slate-50 shadow-inner transition-all hover:border-slate-300 md:w-1/2"
title="Haz clic para ampliar la imagen" >
{/_ eslint-disable-next-line @next/next/no-img-element _/}
<img
src={imagenPiezaSeleccionada}
alt={piezaSeleccionada?.nombre_pieza || "Vista previa de la pieza"}
className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
/>
<div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-80" />
<div className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-black/65 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md transition-transform group-hover:scale-105">
<Maximize2 className="h-3.5 w-3.5" />
<span>Ampliar</span>
</div>
</div>
) : (
<div className="flex aspect-square w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/80 text-xs font-semibold text-slate-400 md:w-1/2">
<div className="mb-2 rounded-full bg-slate-100 p-3.5 text-slate-400">
<Package className="h-8 w-8" />
</div>
<span>Sin vista previa disponible</span>
</div>
)}

        <div className="flex w-full flex-col justify-center gap-4 py-2 md:w-1/2 md:py-4">
          <div className="relative flex flex-col justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[var(--brand)] to-[var(--brand)]/90 p-5 text-white shadow-md sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              {esGeneral ? "PRECIO TOTAL ESTIMADO" : "PRECIO DE ESTA PIEZA"}
            </p>
            <p className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">
              {formatBs(precioMostrado)}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs shadow-2xs">
              <div className="rounded-lg bg-white p-2 text-slate-600 shadow-xs">
                <Layers className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Material
                </span>
                <span className="truncate font-bold text-slate-800">
                  {materialTxt}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-xs shadow-2xs">
              <div className="rounded-lg bg-white p-2 text-slate-600 shadow-xs">
                <Palette className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Color
                </span>
                <div className="flex items-center gap-1.5 truncate font-bold text-slate-800">
                  {colorHex && (
                    <span
                      className="inline-block h-3.5 w-3.5 flex-shrink-0 rounded-full border border-slate-300 shadow-xs"
                      style={{ backgroundColor: colorHex }}
                      title={`HEX: ${colorHex}`}
                    />
                  )}
                  <span className="truncate">{colorTxt}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: siempre muestra UNA sola imagen, la que se haya clicado */}
      {imagenAmpliada && (
        <div
          onClick={cerrarModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[90vh] max-w-4xl flex-col items-center overflow-hidden rounded-2xl bg-slate-900/40 p-2 shadow-2xl ring-1 ring-white/10"
          >
            <button
              type="button"
              onClick={cerrarModal}
              className="absolute right-4 top-4 z-10 rounded-full bg-black/60 p-2.5 text-white backdrop-blur-sm transition-transform hover:scale-110 hover:bg-black/80"
              title="Cerrar (Esc)"
            >
              <X className="h-5 w-5" />
            </button>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imagenAmpliada}
              alt="Vista previa ampliada del modelo 3D"
              className="max-h-[85vh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </>

);
}

ya analizando todos mis codigos ya sea de mi web y mi app explicame detalladamente por que en mi web me muestra estos precios en mi VoucherHeroCard.tsx:
en mi cotizacion general en mi PRECIO TOTAL ESTIMADO:206,42 Bs
en mi cotizacion de mi pieza (A) PRECIO DE ESTA PIEZA: 30,06 Bs cuando deberia salirme 116,77 bs
en mi cotizacion de mi pieza (B) PRECIO DE ESTA PIEZA: 21,89 Bs cuando deberia salirme 89,65 bs

ya con todos estos codigos y estos contexto quiero que me digas que codigos estan mal de mi web o de mi app y dime que archivs tengo qeu modifiacr para solucionar el ese error que tengo de que no me estan mostrando correctamente la informacion dime si el error es que no estoy guardando correctamente desde mi app mis datos y precios de cotizacion o el error esta en mi web que no estoy consumiendo correctamente los datos dime que archvo tengo qeu modificar si de m web o mi app
