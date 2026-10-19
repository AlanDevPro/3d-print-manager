// src/features/auth/hooks/usePerfilForm.ts
import { useUpdatePerfil } from "@/features/auth/hooks/usePerfilHibrido";
import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";
import type { AccountInfo, ErroresPerfil, PerfilDraft } from "../types";
import { tieneErrores, validarPerfil } from "../utils/perfil";

/** Edición de "Datos Personales" (nombre y teléfono). La foto se gestiona aparte. */
export function usePerfilForm(cuenta: AccountInfo) {
  const { mutateAsync, isPending } = useUpdatePerfil();

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<PerfilDraft>({
    nombre: cuenta.nombre,
    telefono: cuenta.telefono,
  });
  const [errores, setErrores] = useState<ErroresPerfil>({});

  // Mientras no se edita, el borrador sigue a los datos guardados
  useEffect(() => {
    if (!editing) {
      setDraft({ nombre: cuenta.nombre, telefono: cuenta.telefono });
    }
  }, [editing, cuenta.nombre, cuenta.telefono]);

  const hayCambios =
    draft.nombre.trim() !== cuenta.nombre.trim() ||
    draft.telefono.trim() !== cuenta.telefono.trim();

  const setNombre = useCallback((nombre: string) => {
    setDraft((prev) => ({ ...prev, nombre }));
    setErrores((prev) => ({ ...prev, nombre: undefined }));
  }, []);

  const setTelefono = useCallback((telefono: string) => {
    setDraft((prev) => ({ ...prev, telefono }));
    setErrores((prev) => ({ ...prev, telefono: undefined }));
  }, []);

  const iniciar = useCallback(() => {
    setDraft({ nombre: cuenta.nombre, telefono: cuenta.telefono });
    setErrores({});
    setEditing(true);
  }, [cuenta.nombre, cuenta.telefono]);

  const cancelar = useCallback(() => {
    setErrores({});
    setEditing(false);
  }, []);

  const guardar = useCallback(async () => {
    const encontrados = validarPerfil(draft);
    if (tieneErrores(encontrados)) {
      setErrores(encontrados);
      return;
    }
    if (!hayCambios) {
      setEditing(false);
      return;
    }
    try {
      await mutateAsync({
        userId: cuenta.id,
        updates: {
          full_name: draft.nombre.trim(),
          telefono: draft.telefono.trim(),
        },
      });
      setEditing(false);
      Alert.alert("Listo", "Tus datos se actualizaron correctamente.");
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.message ?? "No se pudo actualizar el perfil.",
      );
    }
  }, [draft, hayCambios, mutateAsync, cuenta.id]);

  return {
    editing,
    nombre: editing ? draft.nombre : cuenta.nombre,
    telefono: editing ? draft.telefono : cuenta.telefono,
    errores,
    guardando: isPending,
    setNombre,
    setTelefono,
    iniciar,
    cancelar,
    guardar,
  };
}
