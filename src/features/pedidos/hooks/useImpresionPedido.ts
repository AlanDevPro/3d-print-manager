import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import {
  fallarImpresionPedido,
  fetchPedidoActivoPorImpresora,
  finalizarImpresionPedido,
  iniciarImpresionPedido,
} from "../services/pedidosService";
import { Pedido } from "../types";

export interface InfoPedidoOcupante {
  pieza: string;
  impresoraNombre: string | null;
  filamentoMaterial: string | null;
  filamentoColor: string | null;
  gramosTotales: number;
  horasTotales: number;
  gramosActuales: number;
  horasActuales: number;
  progreso: number;
}

interface UseImpresionPedidoResult {
  progreso: number;
  gramosActuales: number;
  horasActuales: number;
  imprimiendo: boolean;
  impresoraOcupadaPorOtro: boolean;
  pedidoOcupante: InfoPedidoOcupante | null;
  cargando: boolean;
  iniciar: () => Promise<void>;
  marcarFallida: () => Promise<void>;
}

export function useImpresionPedido(
  pedido: Pedido | null,
  onCambio: () => Promise<void>,
): UseImpresionPedidoResult {
  const [progreso, setProgreso] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [pedidoOcupante, setPedidoOcupante] =
    useState<InfoPedidoOcupante | null>(null);

  const [overrideImprimiendo, setOverrideImprimiendo] = useState<
    boolean | null
  >(null);
  const finalizadoRef = useRef(false);

  const impresion = pedido?.impresion;
  const inicio = impresion?.fechaInicioImpresion;
  const horasPlanificadas =
    impresion?.intentoActual?.horasPlanificadas ??
    impresion?.tiempoImpresionHoras ??
    0;
  const gramosPlanificados =
    impresion?.intentoActual?.gramosPlanificados ??
    impresion?.gramosImpresion ??
    0;

  const imprimiendoReal = Boolean(inicio) && pedido?.estado === "en_impresion";
  const imprimiendo = overrideImprimiendo ?? imprimiendoReal;

  // 🔧 FIX 1: el string comparado tenía un typo ("impresiendo") que nunca
  // podía coincidir con el valor real guardado en Supabase ("imprimiendo"),
  // así que impresoraOcupadaPorOtro siempre era false.
  const impresoraOcupadaPorOtro =
    !imprimiendo && impresion?.impresoraEstado === "imprimiendo";

  // 🔧 FIX 2: antes se intentaba reconstruir el id desde relaciones crudas
  // que el Pedido mapeado no tiene (pedido.cotizaciones, pedido_impresion_intentos
  // no existen en el objeto Pedido de la app). Ahora se usa directamente el
  // campo que el mapper ya resuelve correctamente.
  const impresoraId = impresion?.impresoraId ?? null;

  useEffect(() => {
    let isMounted = true;
    if (!impresoraOcupadaPorOtro || !impresoraId) {
      setPedidoOcupante(null);
      return;
    }

    const cargarOcupante = async () => {
      try {
        const row = await fetchPedidoActivoPorImpresora(impresoraId);
        if (!row || !isMounted) return;

        const pieza = row.pieza_descripcion || "Pieza sin nombre";
        const itemCot = row.cotizaciones?.cotizacion_items?.[0];
        const intentoActivo = row.pedido_impresion_intentos?.[0];

        const filamentoMaterial =
          intentoActivo?.filamentos?.material ??
          itemCot?.filamentos?.material ??
          null;
        const filamentoColor =
          intentoActivo?.filamentos?.color ??
          itemCot?.filamentos?.color ??
          null;
        const gramosTotales =
          intentoActivo?.gramos_planificados ?? itemCot?.peso_gramos ?? 0;
        const horasTotales =
          intentoActivo?.horas_planificadas ??
          itemCot?.tiempo_impresion_horas ??
          0;
        const impresoraNombre =
          intentoActivo?.impresoras?.modelo ??
          itemCot?.impresoras?.modelo ??
          impresion?.impresoraNombre ??
          "Impresora";
        const inicioImpresion =
          row.fecha_inicio_impresion || intentoActivo?.iniciado_at;

        let prog = 0;
        if (inicioImpresion && horasTotales > 0) {
          const inicioMs = new Date(inicioImpresion).getTime();
          const totalMs = horasTotales * 60 * 60 * 1000;
          const transcurridoMs = Date.now() - inicioMs;
          prog = Math.min(1, Math.max(0, transcurridoMs / totalMs));
        }

        setPedidoOcupante({
          pieza,
          impresoraNombre,
          filamentoMaterial,
          filamentoColor,
          gramosTotales,
          horasTotales,
          gramosActuales: Math.round(gramosTotales * prog * 10) / 10,
          horasActuales: Math.round(horasTotales * prog * 100) / 100,
          progreso: prog,
        });
      } catch (e) {
        console.warn("Error al cargar pedido ocupante:", e);
      }
    };

    cargarOcupante();
    const interval = setInterval(cargarOcupante, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [impresoraOcupadaPorOtro, impresoraId, impresion?.impresoraNombre]);

  useEffect(() => {
    setOverrideImprimiendo(null);
  }, [inicio, pedido?.estado]);

  useEffect(() => {
    finalizadoRef.current = false;
    if (!imprimiendo || !inicio || horasPlanificadas <= 0 || !pedido) {
      setProgreso(0);
      return;
    }

    const inicioMs = new Date(inicio).getTime();
    const totalMs = horasPlanificadas * 60 * 60 * 1000;

    const tick = async () => {
      const transcurridoMs = Date.now() - inicioMs;
      const pct = Math.min(1, Math.max(0, transcurridoMs / totalMs));
      setProgreso(pct);

      if (pct >= 1 && !finalizadoRef.current) {
        finalizadoRef.current = true;
        try {
          await finalizarImpresionPedido(pedido.id);
          setOverrideImprimiendo(false);
          await onCambio();
        } catch (e: any) {
          finalizadoRef.current = false;
          Alert.alert(
            "Error",
            e.message || "No se pudo finalizar la impresión.",
          );
        }
      }
    };

    tick();
    const interval = setInterval(tick, 5000);
    return () => clearInterval(interval);
  }, [imprimiendo, inicio, horasPlanificadas, pedido, onCambio]);

  const iniciar = useCallback(async () => {
    if (!pedido || cargando) return;
    try {
      setCargando(true);
      await iniciarImpresionPedido(pedido.id);
      setOverrideImprimiendo(true);
      await onCambio();
      Alert.alert("Impresión iniciada", "Se inició nuevamente la impresión.");
    } catch (e: any) {
      Alert.alert("Error", e.message || "No se pudo iniciar la impresión.");
    } finally {
      setCargando(false);
    }
  }, [pedido, onCambio, cargando]);

  const marcarFallida = useCallback(async () => {
    if (!pedido || cargando || !imprimiendo) return;

    const gramosReales = Math.round(gramosPlanificados * progreso * 100) / 100;
    const horasReales = Math.round(horasPlanificadas * progreso * 100) / 100;

    Alert.alert(
      "Confirmar fallo de impresión",
      `Se descontarán aproximadamente ${gramosReales} g de filamento y ${horasReales} hrs de uso. ¿Continuar?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar fallo",
          style: "destructive",
          onPress: async () => {
            try {
              setCargando(true);
              await fallarImpresionPedido(pedido.id, gramosReales, horasReales);
              setOverrideImprimiendo(false);
              await onCambio();
              Alert.alert(
                "Impresión detenida",
                "Se registró el fallo correctamente.",
              );
            } catch (e: any) {
              Alert.alert(
                "Error",
                e.message || "No se pudo registrar el fallo.",
              );
            } finally {
              setCargando(false);
            }
          },
        },
      ],
    );
  }, [
    pedido,
    progreso,
    gramosPlanificados,
    horasPlanificadas,
    onCambio,
    cargando,
    imprimiendo,
  ]);

  const progresoEfectivo = imprimiendo ? progreso : 0;

  return {
    progreso: progresoEfectivo,
    gramosActuales: Math.round(gramosPlanificados * progresoEfectivo * 10) / 10,
    horasActuales: Math.round(horasPlanificadas * progresoEfectivo * 100) / 100,
    imprimiendo,
    impresoraOcupadaPorOtro,
    pedidoOcupante,
    cargando,
    iniciar,
    marcarFallida,
  };
}
