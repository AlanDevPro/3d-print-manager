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

      // Ejecución en paralelo con manejo de diagnóstico detallado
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
      // 🔍 REGISTRO DETALLADO EN CONSOLA PARA DEPURAR SUPABASE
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

  const esAdmin = useMemo(() => contexto?.rol === "admin", [contexto]);

  const filamentosBajoStock = useMemo(
    () => filamentos.filter((f) => f.stockGramos <= f.umbralBajoStock),
    [filamentos],
  );

  const piezasBajoStock = useMemo(
    () => piezas.filter((p) => p.bajoStock),
    [piezas],
  );

  const agregarFilamento = useCallback(
    async (nuevo: NuevoFilamento) => {
      if (!contexto || contexto.rol !== "admin") {
        throw new Error("Solo los administradores pueden registrar filamentos");
      }
      const creado = await inventarioService.crearFilamento(
        nuevo,
        contexto.empresaId,
      );
      setFilamentos((prev) => [creado, ...prev]);
    },
    [contexto],
  );

  const agregarImpresora = useCallback(
    async (nueva: NuevaImpresora) => {
      if (!contexto || contexto.rol !== "admin") {
        throw new Error("Solo los administradores pueden registrar impresoras");
      }
      const creada = await inventarioService.crearImpresora(
        nueva,
        contexto.empresaId,
      );
      setImpresoras((prev) => [creada, ...prev]);
    },
    [contexto],
  );

  const agregarPieza = useCallback(
    async (nueva: NuevaPiezaStock) => {
      if (!contexto) {
        throw new Error("No hay una empresa activa para registrar la pieza");
      }
      const creada = await inventarioService.crearPiezaStock(nueva, contexto);
      setPiezas((prev) => [creada, ...prev]);
    },
    [contexto],
  );

  const agregarCategoria = useCallback(
    async (nombre: string): Promise<Categoria> => {
      if (!contexto) {
        throw new Error("No hay una empresa activa para crear la categoría");
      }
      const existente = categorias.find(
        (c) => c.nombre.toLowerCase() === nombre.trim().toLowerCase(),
      );
      if (existente) return existente;

      const orden =
        categorias.reduce((max, c) => Math.max(max, c.orden), 0) + 1;
      const creada = await inventarioService.crearCategoria(
        nombre,
        contexto.empresaId,
        orden,
      );
      setCategorias((prev) => [...prev, creada]);
      return creada;
    },
    [contexto, categorias],
  );

  const recargarPiezas = useCallback(async () => {
    if (!contexto) return;
    const pzs = await inventarioService.obtenerPiezasStock(contexto.empresaId);
    setPiezas(pzs);
  }, [contexto]);

  return {
    empresaId: contexto?.empresaId ?? null,
    filamentos,
    impresoras,
    piezas,
    categorias,
    cargando,
    error,
    esAdmin,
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