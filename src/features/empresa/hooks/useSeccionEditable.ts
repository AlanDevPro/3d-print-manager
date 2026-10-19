import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import type { EmpresaCambios, EmpresaInfo } from "../types";

/**
 * Borrador independiente por sección: solo edita y guarda sus propios campos.
 * `campos` debe ser una constante de módulo (referencia estable).
 */
export function useSeccionEditable<K extends keyof EmpresaInfo>(
  campos: readonly K[],
  guardada: EmpresaInfo,
  guardar: (cambios: EmpresaCambios) => Promise<void>,
) {
  type Draft = Pick<EmpresaInfo, K>;

  const extraer = useCallback((): Draft => {
    const d = {} as Draft;
    campos.forEach((k) => {
      d[k] = guardada[k];
    });
    return d;
  }, [campos, guardada]);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(extraer);

  // Sincroniza con lo guardado solo cuando NO se está editando
  useEffect(() => {
    if (!editing) setDraft(extraer());
  }, [editing, extraer]);

  const setCampo = useCallback(
    <C extends K>(campo: C, valor: EmpresaInfo[C]) => {
      setDraft((prev) => ({ ...prev, [campo]: valor }) as Draft);
    },
    [],
  );

  const iniciar = useCallback(() => setEditing(true), []);

  const cancelar = useCallback(() => {
    setDraft(extraer());
    setEditing(false);
  }, [extraer]);

  const guardarSeccion = useCallback(async () => {
    try {
      await guardar(draft);
      setEditing(false);
    } catch (err: any) {
      Alert.alert(
        "Error al guardar",
        err?.message ?? "No se pudieron actualizar los datos de la empresa.",
      );
    }
  }, [draft, guardar]);

  return { editing, draft, setCampo, iniciar, cancelar, guardarSeccion };
}
