// src/features/cotizacion/hooks/useCotizacion.ts
//
// 🆕 Cambios de fondo:
//  1) `form.filamento_id` (global) desapareció: ahora cada pieza tiene su
//     propio `filamento_id` (types/index.ts debe tenerlo en PiezaFormState).
//  2) Nuevo flujo "pieza ya cotizada": `agregarPiezaDesdeHistorial`,
//     `aplicarPiezaDeHistorial`, `cancelarBusquedaHistorial` y el set
//     `piezasPendientesHistorial` (qué piezas están mostrando el buscador
//     en vez del formulario normal).
//  3) `agregarPieza` se dividió en `agregarPiezaNueva` (antes "Otra pieza")
//     y `agregarPiezaDesdeHistorial`.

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
  >(new Set());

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

  /** Si la impresora seleccionada desaparece del catálogo, se limpia la selección. */
  useEffect(() => {
    setForm((prev) => {
      const impresoraSigueExistiendo =
        !prev.impresora_id ||
        impresoras.some((i) => i.id === prev.impresora_id);
      if (impresoraSigueExistiendo) return prev;
      return { ...prev, impresora_id: "" };
    });
  }, [impresoras]);

  /**
   * 🆕 Igual, pero por pieza: si el filamento elegido en una pieza deja de
   * existir en el catálogo, se limpia SOLO el filamento de esa pieza.
   */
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

  /** "Nueva pieza": formulario en blanco para llenar a mano. */
  const agregarPiezaNueva = useCallback(() => {
    setPiezas((prev) => {
      const nueva = crearPiezaVacia(prev.length + 1);
      setPiezaActivaId(nueva.id);
      return [...prev, nueva];
    });
    setResultado(null);
  }, []);

  /** "Pieza ya cotizada": crea la pieza y la marca para mostrar el buscador de historial. */
  const agregarPiezaDesdeHistorial = useCallback(() => {
    setPiezas((prev) => {
      const nueva = crearPiezaVacia(prev.length + 1);
      setPiezaActivaId(nueva.id);
      setPiezasPendientesHistorial((set) => new Set(set).add(nueva.id));
      return [...prev, nueva];
    });
    setResultado(null);
  }, []);

  /** El usuario eligió una pieza del historial: se llenan sus campos. */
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

  /** El usuario canceló la búsqueda en el historial: pasa a llenar la pieza a mano. */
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
