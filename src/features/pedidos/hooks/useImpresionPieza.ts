// src/features/pedidos/hooks/useImpresionPieza.ts
import { useEmpresaActual } from "@/context/EmpresaContext";
import { esRolStaffEmpresa } from "@/features/empresa/utils/roles";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import {
  fallarImpresionPieza,
  fetchOcupanteImpresora,
  iniciarImpresionPieza,
} from "../services/pedidosService";
import { Pedido, PiezaImpresion } from "../types";
import { formatCodigoPedido } from "../utils/formato";

const INTERVALO_MS = 5000;

const redondear = (n: number, decimales: number) => {
  const f = Math.pow(10, decimales);
  return Math.round(n * f) / f;
};

export interface InfoOcupante {
  pedidoCodigo: string | null;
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

interface UseImpresionPiezaResult {
  puedeGestionarImpresion: boolean;
  progreso: number;
  gramosActuales: number;
  horasActuales: number;
  imprimiendo: boolean;
  impresoraOcupadaPorOtro: boolean;
  ocupante: InfoOcupante | null;
  cargando: boolean;
  iniciar: () => Promise<void>;
  marcarFallida: () => Promise<void>;
}

export function useImpresionPieza(
  pedido: Pedido,
  pieza: PiezaImpresion,
  onCambio: () => Promise<void>,
  activo: boolean = true,
): UseImpresionPiezaResult {
  const { empresaId, rol } = useEmpresaActual();
  const [progreso, setProgreso] = useState(0);
  const [cargando, setCargando] = useState(false);
  const [ocupante, setOcupante] = useState<InfoOcupante | null>(null);
  const [overrideImprimiendo, setOverrideImprimiendo] = useState<
    boolean | null
  >(null);

  const puedeGestionarImpresion = useMemo(
    () => Boolean(empresaId && esRolStaffEmpresa(rol)),
    [empresaId, rol],
  );

  const lista = pieza.estado === "lista";
  const inicio = pieza.iniciadoAt;
  const horasPlanificadas = pieza.horasTotales;
  const gramosPlanificados = pieza.gramosTotales;
  const impresoraId = pieza.impresoraId;

  const imprimiendoReal = pieza.estado === "imprimiendo" && Boolean(inicio);
  const imprimiendo = !lista && (overrideImprimiendo ?? imprimiendoReal);

  const impresoraOcupadaPorOtro =
    !lista && !imprimiendo && pieza.impresoraEstado === "imprimiendo";

  useEffect(() => {
    setOverrideImprimiendo(null);
  }, [inicio, pieza.estado]);

  useEffect(() => {
    let isMounted = true;

    if (!activo || !impresoraOcupadaPorOtro || !impresoraId) {
      setOcupante(null);
      return;
    }

    const cargarOcupante = async () => {
      try {
        const row = await fetchOcupanteImpresora(impresoraId);
        if (!isMounted) return;
        if (!row) {
          setOcupante(null);
          return;
        }

        const gramosTotales = Number(row.gramos_planificados) || 0;
        const horasTotales = Number(row.horas_planificadas) || 0;

        let prog = 0;
        if (row.iniciado_at && horasTotales > 0) {
          const transcurridoMs =
            Date.now() - new Date(row.iniciado_at).getTime();
          prog = Math.min(
            1,
            Math.max(0, transcurridoMs / (horasTotales * 3600 * 1000)),
          );
        }

        const nombrePieza =
          row.cotizacion_items?.nombre?.trim() ||
          row.pedidos?.pieza_descripcion ||
          "Pieza sin nombre";

        const impresoraNombre = row.impresoras
          ? [row.impresoras.marca, row.impresoras.modelo]
              .filter(Boolean)
              .join(" ")
              .trim() || null
          : pieza.impresoraNombre;

        setOcupante({
          pedidoCodigo: row.pedidos
            ? formatCodigoPedido(row.pedidos.codigo_pedido)
            : null,
          pieza: nombrePieza,
          impresoraNombre,
          filamentoMaterial: row.filamentos?.material ?? null,
          filamentoColor: row.filamentos?.color ?? null,
          gramosTotales,
          horasTotales,
          gramosActuales: redondear(gramosTotales * prog, 1),
          horasActuales: redondear(horasTotales * prog, 2),
          progreso: prog,
        });
      } catch (e) {
        console.warn("Error al cargar el trabajo que ocupa la impresora:", e);
      }
    };

    cargarOcupante();
    const interval = setInterval(cargarOcupante, INTERVALO_MS);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [activo, impresoraOcupadaPorOtro, impresoraId, pieza.impresoraNombre]);

  useEffect(() => {
    if (!imprimiendo || !inicio || horasPlanificadas <= 0) {
      setProgreso(0);
      return;
    }

    const inicioMs = new Date(inicio).getTime();
    const totalMs = horasPlanificadas * 3600 * 1000;

    const tick = () => {
      const pct = (Date.now() - inicioMs) / totalMs;
      setProgreso(Math.min(1, Math.max(0, pct)));
    };

    tick();
    const interval = setInterval(tick, INTERVALO_MS);
    return () => clearInterval(interval);
  }, [imprimiendo, inicio, horasPlanificadas]);

  const iniciar = useCallback(async () => {
    if (cargando) return;
    if (!puedeGestionarImpresion) {
      Alert.alert(
        "Acceso restringido",
        "Solo propietarios y empleados activos de la empresa pueden iniciar impresiones.",
      );
      return;
    }
    try {
      setCargando(true);
      await iniciarImpresionPieza(pedido.id, pieza.itemId);
      setOverrideImprimiendo(true);
      await onCambio();
      Alert.alert(
        "Impresión iniciada",
        `Se inició la impresión de «${pieza.nombre}».`,
      );
    } catch (e: any) {
      Alert.alert("Error", e.message || "No se pudo iniciar la impresión.");
    } finally {
      setCargando(false);
    }
  }, [
    pedido.id,
    pieza.itemId,
    pieza.nombre,
    onCambio,
    cargando,
    puedeGestionarImpresion,
  ]);

  const marcarFallida = useCallback(async () => {
    if (cargando || !imprimiendo) return;
    if (!puedeGestionarImpresion) {
      Alert.alert(
        "Acceso restringido",
        "Solo propietarios y empleados activos de la empresa pueden registrar fallos de impresión.",
      );
      return;
    }

    const gramosReales = redondear(gramosPlanificados * progreso, 2);
    const horasReales = redondear(horasPlanificadas * progreso, 2);

    Alert.alert(
      "Confirmar fallo de impresión",
      `«${pieza.nombre}»: se descontarán aproximadamente ${gramosReales} g de filamento y ${horasReales} hrs de uso. ¿Continuar?`,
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
                pieza.itemId,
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
    pedido.id,
    pieza.itemId,
    pieza.nombre,
    progreso,
    gramosPlanificados,
    horasPlanificadas,
    onCambio,
    cargando,
    imprimiendo,
    puedeGestionarImpresion,
  ]);

  const progresoEfectivo = lista ? 1 : imprimiendo ? progreso : 0;

  return {
    puedeGestionarImpresion,
    progreso: progresoEfectivo,
    gramosActuales: redondear(gramosPlanificados * progresoEfectivo, 1),
    horasActuales: redondear(horasPlanificadas * progresoEfectivo, 2),
    imprimiendo,
    impresoraOcupadaPorOtro,
    ocupante,
    cargando,
    iniciar,
    marcarFallida,
  };
}
