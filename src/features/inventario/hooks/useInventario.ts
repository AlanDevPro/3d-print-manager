// src/features/inventario/hooks/useInventario.ts
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ContextoUsuario } from "../services/inventarioService";
import * as inventarioService from "../services/inventarioService";
import type {
  Categoria,
  Filamento,
  Impresora,
  NuevaImpresora,
  NuevaPiezaStock,
  NuevoFilamento,
  PiezaStock,
} from "../types";

const ROLES_GESTION_INVENTARIO = ["propietario", "empleado"] as const;
type RolGestionInventario = (typeof ROLES_GESTION_INVENTARIO)[number];

function esRolGestionInventario(
  rol: string | undefined,
): rol is RolGestionInventario {
  return Boolean(
    rol && ROLES_GESTION_INVENTARIO.includes(rol as RolGestionInventario),
  );
}

export function useInventario() {
  const [contexto, setContexto] = useState<ContextoUsuario | null>(null);
  const [filamentos, setFilamentos] = useState<Filamento[]>([]);
  const [impresoras, setImpresoras] = useState<Impresora[]>([]);
  const [piezas, setPiezas] = useState<PiezaStock[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarTodo = useCallback(async () => {
    try {
      setCargando(true);
      setError(null);

      const ctx = await inventarioService.obtenerContextoUsuario();
      setContexto(ctx);

      const [fils, imps, pzs, cats] = await Promise.all([
        inventarioService.obtenerFilamentos(ctx.empresaId),
        inventarioService.obtenerImpresoras(ctx.empresaId),
        inventarioService.obtenerPiezasStock(ctx.empresaId),
        inventarioService.obtenerCategorias(ctx.empresaId),
      ]);

      setFilamentos(fils);
      setImpresoras(imps);
      setPiezas(pzs);
      setCategorias(cats);
    } catch (e) {
      console.error("❌ ERROR DETALLADO AL CARGAR INVENTARIO EN SUPABASE:", {
        mensaje: e instanceof Error ? e.message : e,
        stack: e instanceof Error ? e.stack : undefined,
        objetoCompleto: e,
      });

      const mensajeError =
        e instanceof Error
          ? `Error de Inventario: ${e.message}`
          : "No se pudo cargar el inventario debido a un error desconocido.";

      setError(mensajeError);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const puedeGestionarInventario = useMemo(
    () => Boolean(contexto?.empresaId && esRolGestionInventario(contexto.rol)),
    [contexto],
  );

  const filamentosBajoStock = useMemo(
    () => filamentos.filter((f) => f.stockGramos <= f.umbralBajoStock),
    [filamentos],
  );

  const piezasBajoStock = useMemo(
    () => piezas.filter((p) => p.bajoStock),
    [piezas],
  );

  const obtenerContextoAutorizado = useCallback(
    (accion: string): ContextoUsuario => {
      if (!contexto || !contexto.empresaId) {
        throw new Error(`No hay una empresa activa para ${accion}`);
      }
      if (!esRolGestionInventario(contexto.rol)) {
        throw new Error(
          `Solo propietarios y empleados activos de la empresa pueden ${accion}`,
        );
      }
      return contexto;
    },
    [contexto],
  );

  /* ───────────────────────── Filamentos ───────────────────────── */

  const agregarFilamento = useCallback(
    async (nuevo: NuevoFilamento) => {
      const ctx = obtenerContextoAutorizado("registrar filamentos");
      const creado = await inventarioService.crearFilamento(
        nuevo,
        ctx.empresaId,
      );
      setFilamentos((prev) => [creado, ...prev]);
      return creado;
    },
    [obtenerContextoAutorizado],
  );

  /* ───────────────────────── Impresoras ───────────────────────── */

  const agregarImpresora = useCallback(
    async (nueva: NuevaImpresora) => {
      const ctx = obtenerContextoAutorizado("registrar impresoras");
      const creada = await inventarioService.crearImpresora(
        nueva,
        ctx.empresaId,
      );
      setImpresoras((prev) => [creada, ...prev]);
      return creada;
    },
    [obtenerContextoAutorizado],
  );

  /* ───────────────────────── Piezas en stock ───────────────────────── */

  const agregarPieza = useCallback(
    async (nueva: NuevaPiezaStock) => {
      const ctx = obtenerContextoAutorizado("registrar piezas en stock");
      const creada = await inventarioService.crearPiezaStock(nueva, ctx);
      setPiezas((prev) => [creada, ...prev]);
      return creada;
    },
    [obtenerContextoAutorizado],
  );

  const recargarPiezas = useCallback(async () => {
    if (!contexto?.empresaId) return;
    const pzs = await inventarioService.obtenerPiezasStock(contexto.empresaId);
    setPiezas(pzs);
  }, [contexto]);

  /* ───────────────────────── Categorías ───────────────────────── */

  const agregarCategoria = useCallback(
    async (nombre: string): Promise<Categoria> => {
      const ctx = obtenerContextoAutorizado("crear categorías");
      const existente = categorias.find(
        (c) => c.nombre.toLowerCase() === nombre.trim().toLowerCase(),
      );
      if (existente) return existente;

      const orden =
        categorias.reduce((max, c) => Math.max(max, c.orden), 0) + 1;
      const creada = await inventarioService.crearCategoria(
        nombre,
        ctx.empresaId,
        orden,
      );
      setCategorias((prev) => [...prev, creada]);
      return creada;
    },
    [categorias, obtenerContextoAutorizado],
  );

  return {
    empresaId: contexto?.empresaId ?? null,
    rol: contexto?.rol ?? null,
    filamentos,
    impresoras,
    piezas,
    categorias,
    cargando,
    error,
    puedeGestionarInventario,
    filamentosBajoStock,
    piezasBajoStock,
    agregarFilamento,
    agregarImpresora,
    agregarPieza,
    agregarCategoria,
    recargarPiezas,
    recargar: cargarTodo,
  };
}
