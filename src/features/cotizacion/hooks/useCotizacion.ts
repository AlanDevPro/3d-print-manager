// src/features/cotizacion/hooks/useCotizacion.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClientes } from "@/features/clientes/hooks/useClientes";
import { useMaterialesTaller } from "@/features/materiales/hooks/useMaterialesTaller";
import { useCallback, useEffect, useRef, useState } from "react";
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
  // 🕒 Placeholder hasta que cargue configuracion_empresa.tiempo_dedicacion_minutos;
  // el efecto de sincronización más abajo lo sobrescribe con el valor real
  // y lo mantiene al día en tiempo real mientras el usuario no lo edite a mano.
  tiempo_preparacion_minutos: "0",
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

  /**
   * ⚠️ ELIMINADO A PROPÓSITO:
   * El efecto que auto-asignaba impresoras[0] y filamentos[0] al form.
   * Provocaba que la cotización se calculara con un filamento que el usuario
   * nunca eligió (y sin verificar stock), rompiendo la validación secuencial.
   * La selección ahora es 100% explícita del usuario.
   */

  /**
   * 🕒 SINCRONIZACIÓN EN TIEMPO REAL de tiempo_preparacion_minutos con
   * configuracion_empresa.tiempo_dedicacion_minutos.
   */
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

  /**
   * Si el filamento o la impresora seleccionados desaparecen del catálogo
   * (se borraron, se quedaron sin stock, cambió la empresa), limpiamos la
   * selección para que la validación secuencial vuelva a bloquear el paso.
   */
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

        // 🕒 Al terminar, liberamos el "candado" de edición manual para
        // que la próxima cotización vuelva a autocompletarse con el valor
        // real y actual de configuracion_empresa.tiempo_dedicacion_minutos.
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
