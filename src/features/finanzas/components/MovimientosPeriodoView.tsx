// src/features/finanzas/components/MovimientosPeriodoView.tsx
import React, { useMemo, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { useEmpresaActual } from "@/context/EmpresaContext";
import { DiaMesModal } from "@/features/finanzas/components/DiaMesModal";
import { ListaMovimientos } from "@/features/finanzas/components/ListaMovimientos";
import { MonthIconSelector } from "@/features/finanzas/components/MonthIconSelector";
import { PaginacionNumerica } from "@/features/finanzas/components/PaginaIconNumerica";
import { WeekDaySelector } from "@/features/finanzas/components/WeekDaySelector";
import { Periodo } from "../types";

import { useMovimientosPorMes } from "../hooks/useMovimientosPorMes";
import { useMovimientosPorSemana } from "../hooks/useMovimientosPorSemana";
import { usePaginacion } from "../hooks/usePaginacion";

import { diaDelMesDeFecha, esMismaFechaIso } from "../utils/fechasComparacion";
import {
  MesInfo,
  obtenerMeses,
  obtenerMesPorDefecto,
} from "../utils/fechasMes";
import { obtenerDiaPorDefecto, obtenerDiasSemana } from "../utils/fechasSemana";
import {
  puedeGestionarFinanzas,
  puedeVerFinanzas,
} from "../utils/finanzasAcceso";
import { ordenarPorActividad } from "../utils/ordenMovimientos";

interface Props {
  theme: any;
  tipo: "ingreso" | "egreso";
  periodo: Periodo;
}

const MESES_POR_PAGINA = 6;
const POR_PAGINA = 10;

const fechaDe = (m: { fechaISO?: string; fecha: string }) =>
  m.fechaISO || m.fecha;

export function MovimientosPeriodoView({ theme, tipo, periodo }: Props) {
  const { empresaId, rol, cargando: cargandoEmpresa } = useEmpresaActual();
  const puedeVer = Boolean(
    !cargandoEmpresa && empresaId && puedeVerFinanzas(rol),
  );
  const puedeGestionar = puedeGestionarFinanzas(rol, empresaId);

  const esSemana = periodo === "semana";

  // ---------- Modo "semana": lun-dom + día seleccionado ----------
  const diasSemana = useMemo(() => obtenerDiasSemana(), []);
  const [diaSeleccionado, setDiaSeleccionado] = useState(() =>
    obtenerDiaPorDefecto(diasSemana),
  );

  const {
    movimientos: movimientosSemana,
    loading: cargandoSemana,
    error: errorSemana,
  } = useMovimientosPorSemana(tipo, diasSemana, esSemana && puedeVer);

  const movimientosDelDia = useMemo(
    () =>
      ordenarPorActividad(
        movimientosSemana.filter((m) =>
          esMismaFechaIso(fechaDe(m as any), diaSeleccionado),
        ),
      ),
    [movimientosSemana, diaSeleccionado],
  );

  // ---------- Modo "mes": 6 íconos de calendario + filtro opcional por día ----------
  const [retrocesoMeses, setRetrocesoMeses] = useState(0);
  const meses = useMemo(
    () => obtenerMeses(MESES_POR_PAGINA, retrocesoMeses),
    [retrocesoMeses],
  );

  const [mesSeleccionadoKey, setMesSeleccionadoKey] = useState(() =>
    obtenerMesPorDefecto(meses),
  );
  const mesSeleccionado =
    meses.find((m) => m.key === mesSeleccionadoKey) ?? meses[meses.length - 1];

  const [diaFiltradoDelMes, setDiaFiltradoDelMes] = useState<
    number | undefined
  >();
  const [modalVisible, setModalVisible] = useState(false);

  const {
    movimientos: movimientosDelMes,
    loading: cargandoMes,
    error: errorMes,
  } = useMovimientosPorMes(
    tipo,
    mesSeleccionado.anio,
    mesSeleccionado.mes,
    !esSemana && puedeVer,
  );

  const movimientosMesFiltrados = useMemo(() => {
    if (!diaFiltradoDelMes) return movimientosDelMes;
    return movimientosDelMes.filter(
      (m) => diaDelMesDeFecha(fechaDe(m as any)) === diaFiltradoDelMes,
    );
  }, [movimientosDelMes, diaFiltradoDelMes]);

  function seleccionarMes(mes: MesInfo) {
    setMesSeleccionadoKey(mes.key);
    setDiaFiltradoDelMes(undefined);
    setModalVisible(true);
  }

  // ---------- Lista + paginación según el modo activo ----------
  const listaActiva = esSemana ? movimientosDelDia : movimientosMesFiltrados;
  const cargandoLista =
    cargandoEmpresa || (esSemana ? cargandoSemana : cargandoMes);
  const errorLista = esSemana ? errorSemana : errorMes;

  const { pagina, totalPaginas, itemsPagina, irAPagina } = usePaginacion(
    listaActiva,
    {
      porPagina: POR_PAGINA,
      resetKey: esSemana
        ? diaSeleccionado
        : `${mesSeleccionadoKey}-${diaFiltradoDelMes ?? "todo"}`,
    },
  );

  const nombreTipo = tipo === "ingreso" ? "ingresos" : "egresos";

  if (!cargandoEmpresa && !puedeVer) {
    return (
      <Text
        style={{
          color: theme.textSecondary,
          fontSize: 13,
          textAlign: "center",
          paddingVertical: 12,
        }}
      >
        Solo propietarios y empleados activos de la empresa pueden consultar los{" "}
        {nombreTipo}.
      </Text>
    );
  }

  return (
    <View
      style={{ gap: 14 }}
      accessibilityState={{ disabled: !puedeGestionar }}
    >
      {esSemana ? (
        <WeekDaySelector
          theme={theme}
          dias={diasSemana}
          diaSeleccionado={diaSeleccionado}
          onSeleccionar={setDiaSeleccionado}
        />
      ) : (
        <>
          <MonthIconSelector
            theme={theme}
            meses={meses}
            mesSeleccionado={mesSeleccionadoKey}
            onSeleccionar={seleccionarMes}
            onVerMasAntiguos={() =>
              setRetrocesoMeses((r) => r + MESES_POR_PAGINA)
            }
          />
          {diaFiltradoDelMes && (
            <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
              Mostrando el día {diaFiltradoDelMes} de{" "}
              {mesSeleccionado.etiquetaCompleta}
            </Text>
          )}
        </>
      )}

      {cargandoLista ? (
        <View style={styles.centrado}>
          <ActivityIndicator color={theme.textSecondary} />
        </View>
      ) : errorLista ? (
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 13,
            textAlign: "center",
            paddingVertical: 12,
          }}
        >
          No se pudieron cargar los {nombreTipo}. {errorLista}
        </Text>
      ) : listaActiva.length === 0 ? (
        <Text
          style={{
            color: theme.textSecondary,
            fontSize: 13,
            textAlign: "center",
            paddingVertical: 12,
          }}
        >
          No hay {nombreTipo} registrados en{" "}
          {esSemana ? "este día" : "este período"}.
        </Text>
      ) : (
        <>
          <ListaMovimientos
            theme={theme}
            tipo={tipo}
            movimientos={itemsPagina}
          />
          <PaginacionNumerica
            theme={theme}
            paginaActual={pagina}
            totalPaginas={totalPaginas}
            onCambiar={irAPagina}
          />
        </>
      )}

      {!esSemana && (
        <DiaMesModal
          theme={theme}
          visible={modalVisible}
          mes={mesSeleccionado}
          diaSeleccionado={diaFiltradoDelMes}
          onSeleccionarDia={(dia) => {
            setDiaFiltradoDelMes(dia);
            setModalVisible(false);
          }}
          onVerTodoElMes={() => {
            setDiaFiltradoDelMes(undefined);
            setModalVisible(false);
          }}
          onCerrar={() => setModalVisible(false)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  centrado: { paddingVertical: 24, alignItems: "center" },
});
