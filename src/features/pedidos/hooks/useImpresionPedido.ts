//src/features/pedidos/hooks/useImpresionPedido.ts
import { useEmpresaActual } from "@/context/EmpresaContext";
import { esRolStaffEmpresa } from "@/features/empresa/utils/roles";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import { supabase } from "../../../../supabase/client";
import {
  fallarImpresionPieza,
  iniciarImpresionPieza,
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
  puedeGestionarImpresion: boolean;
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
  const { empresaId, rol } = useEmpresaActual();
  const [progreso, setProgreso] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [pedidoOcupante, setPedidoOcupante] =
    useState<InfoPedidoOcupante | null>(null);

  const [overrideImprimiendo, setOverrideImprimiendo] = useState<
    boolean | null
  >(null);

  const puedeGestionarImpresion = useMemo(
    () => Boolean(empresaId && esRolStaffEmpresa(rol)),
    [empresaId, rol],
  );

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

  const impresoraOcupadaPorOtro =
    !imprimiendo && impresion?.impresoraEstado === "imprimiendo";
  const impresoraId = impresion?.impresoraId ?? null;

  useEffect(() => {
    let isMounted = true;
    if (!impresoraOcupadaPorOtro || !impresoraId) {
      setPedidoOcupante(null);
      return;
    }

    const cargarOcupante = async () => {
      try {
        const { data: row, error } = await supabase
          .from("pedidos")
          .select(
            "id, pieza_descripcion, fecha_inicio_impresion, impresoras(modelo), cotizaciones(cotizacion_items(peso_gramos, tiempo_impresion_horas, filamentos(material, color), impresoras(modelo)))",
          )
          .eq("impresora_id", impresoraId)
          .eq("estado", "en_impresion")
          .neq("id", pedido?.id ?? "")
          .order("fecha_inicio_impresion", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error || !row || !isMounted) return;

        const r = row as any;
        const pieza = r.pieza_descripcion || "Pieza sin nombre";
        const itemCot = r.cotizaciones?.cotizacion_items?.[0];

        const filamentoMaterial = itemCot?.filamentos?.material ?? null;
        const filamentoColor = itemCot?.filamentos?.color ?? null;
        const gramosTotales = Number(itemCot?.peso_gramos ?? 0);
        const horasTotales = Number(itemCot?.tiempo_impresion_horas ?? 0);
        const impresoraNombre =
          r.impresoras?.modelo ??
          itemCot?.impresoras?.modelo ??
          impresion?.impresoraNombre ??
          "Impresora";
        const inicioImpresion = r.fecha_inicio_impresion;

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
  }, [
    impresoraOcupadaPorOtro,
    impresoraId,
    impresion?.impresoraNombre,
    pedido?.id,
  ]);

  useEffect(() => {
    setOverrideImprimiendo(null);
  }, [inicio, pedido?.estado]);

  useEffect(() => {
    if (!imprimiendo || !inicio || horasPlanificadas <= 0) {
      setProgreso(0);
      return;
    }

    const inicioMs = new Date(inicio).getTime();
    const totalMs = horasPlanificadas * 60 * 60 * 1000;

    const tick = () => {
      const transcurridoMs = Date.now() - inicioMs;
      const pct = Math.min(1, Math.max(0, transcurridoMs / totalMs));
      setProgreso(pct);
    };

    tick();
    const interval = setInterval(tick, 5000);
    return () => clearInterval(interval);
  }, [imprimiendo, inicio, horasPlanificadas]);

  const obtenerItemId = useCallback((): string => {
    const intentoRaw = impresion?.intentoActual as
      | Record<string, unknown>
      | undefined;
    const pedidoRaw = pedido as unknown as Record<string, unknown> | null;
    const val =
      intentoRaw?.cotizacionItemId ??
      intentoRaw?.cotizacion_item_id ??
      pedidoRaw?.cotizacionItemId ??
      pedidoRaw?.cotizacion_item_id ??
      "";
    return typeof val === "string" ? val : "";
  }, [impresion, pedido]);

  const iniciar = useCallback(async () => {
    if (!pedido || cargando) return;
    if (!puedeGestionarImpresion) {
      Alert.alert(
        "Acceso restringido",
        "Solo propietarios y empleados activos de la empresa pueden iniciar impresiones.",
      );
      return;
    }
    const itemId = obtenerItemId();
    try {
      setCargando(true);
      await iniciarImpresionPieza(pedido.id, itemId);
      setOverrideImprimiendo(true);
      await onCambio();
      Alert.alert("Impresión iniciada", "Se inició nuevamente la impresión.");
    } catch (e: any) {
      Alert.alert("Error", e.message || "No se pudo iniciar la impresión.");
    } finally {
      setCargando(false);
    }
  }, [pedido, obtenerItemId, onCambio, cargando, puedeGestionarImpresion]);

  const marcarFallida = useCallback(async () => {
    if (!pedido || cargando || !imprimiendo) return;
    if (!puedeGestionarImpresion) {
      Alert.alert(
        "Acceso restringido",
        "Solo propietarios y empleados activos de la empresa pueden registrar fallos de impresión.",
      );
      return;
    }

    const gramosReales = Math.round(gramosPlanificados * progreso * 100) / 100;
    const horasReales = Math.round(horasPlanificadas * progreso * 100) / 100;
    const itemId = obtenerItemId();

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
              await fallarImpresionPieza(
                pedido.id,
                itemId,
                gramosReales,
                horasReales,
              );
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
    obtenerItemId,
    progreso,
    gramosPlanificados,
    horasPlanificadas,
    onCambio,
    cargando,
    imprimiendo,
    puedeGestionarImpresion,
  ]);

  const progresoEfectivo = imprimiendo ? progreso : 0;

  return {
    puedeGestionarImpresion,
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
