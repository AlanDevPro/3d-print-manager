// src/features/inventario/hooks/useItemsCotizados.ts
import { useEffect, useState } from "react";
import { buscarItemsCotizados } from "../services/inventarioService";
import type { ItemCotizado } from "../types";

export function useItemsCotizados(empresaId: string | null, activo: boolean) {
  const [termino, setTermino] = useState("");
  const [items, setItems] = useState<ItemCotizado[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activo || !empresaId) {
      setBuscando(false);
      return;
    }

    let cancelado = false;
    setBuscando(true);

    const t = setTimeout(async () => {
      try {
        const resultado = await buscarItemsCotizados(empresaId, termino);
        if (!cancelado) {
          setItems(resultado);
          setError(null);
        }
      } catch (e) {
        if (!cancelado) {
          setError(
            e instanceof Error ? e.message : "No se pudo buscar las piezas",
          );
        }
      } finally {
        if (!cancelado) setBuscando(false);
      }
    }, 300);

    return () => {
      cancelado = true;
      clearTimeout(t);
    };
  }, [empresaId, activo, termino]);

  return { termino, setTermino, items, buscando, error };
}
