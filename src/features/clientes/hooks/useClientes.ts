// src/features/clientes/hooks/useClientes.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useEmpresa } from "@/features/empresa/hooks/useEmpresa";
import { esRolStaffEmpresa } from "@/features/empresa/utils/roles";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../../../../supabase/client";
import {
  actualizarCliente as actualizarClienteService,
  crearCliente as crearClienteService,
  existeTelefonoEnEmpresa,
  getClientesActivos,
} from "../services/clienteService";
import type { ClienteInsertInput, ClienteResumen } from "../types";

/**
 * @param empresaIdExterno  Si el hook padre (p. ej. useCotizacion) ya conoce la
 *   empresa actual, se la pasa aquí para que TODO el flujo use el mismo
 *   empresa_id. Si no se pasa, se toma de useEmpresa().
 */
export function useClientes(empresaIdExterno?: string | null) {
  const { user, initialized } = useAuth();
  const { empresaId: empresaIdContexto, cargando: cargandoContexto } =
    useEmpresa();

  const cargandoAuth = !initialized;
  const empresaId: string | null =
    empresaIdExterno || empresaIdContexto || null;
  const cargandoEmpresa = !empresaId && (cargandoContexto || cargandoAuth);

  const [clientes, setClientes] = useState<ClienteResumen[]>([]);
  const [rol, setRol] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarClientes = useCallback(async () => {
    if (!empresaId || !user?.id) {
      setClientes([]);
      setRol(null);
      setCargando(false);
      return;
    }
    setCargando(true);
    setError(null);
    try {
      const [miembroRes, data] = await Promise.all([
        supabase
          .from("empresa_miembros")
          .select("rol")
          .eq("user_id", user.id)
          .eq("empresa_id", empresaId)
          .eq("estado", "activo")
          .single(),
        getClientesActivos(empresaId),
      ]);

      if (miembroRes.error) {
        throw new Error(
          `No se pudo verificar tu rol en la empresa: ${miembroRes.error.message}`,
        );
      }

      setRol(miembroRes.data?.rol ?? null);
      setClientes(data);
    } catch (e: any) {
      console.error("❌ [useClientes] Error cargando clientes:", e);
      setError(e.message ?? "Error cargando clientes");
      setRol(null);
    } finally {
      setCargando(false);
    }
  }, [empresaId, user?.id]);

  useEffect(() => {
    if (!cargandoEmpresa) {
      cargarClientes();
    }
  }, [cargarClientes, cargandoEmpresa]);

  const puedeGestionarClientes = useMemo(
    () => Boolean(empresaId && user?.id && esRolStaffEmpresa(rol)),
    [empresaId, user?.id, rol],
  );

  const validarPermisoCliente = useCallback(
    (accion: string) => {
      if (!user?.id) {
        throw new Error(`Inicia sesión para ${accion}`);
      }
      if (!empresaId) {
        throw new Error(`No hay empresa seleccionada. No se puede ${accion}.`);
      }
      if (!esRolStaffEmpresa(rol)) {
        throw new Error(
          `Solo propietarios y empleados activos de la empresa pueden ${accion}`,
        );
      }
    },
    [user?.id, empresaId, rol],
  );

  const crearCliente = useCallback(
    async (input: ClienteInsertInput): Promise<ClienteResumen> => {
      validarPermisoCliente("crear el cliente");
      const nuevo = await crearClienteService(empresaId!, input);
      const resumen: ClienteResumen = {
        id: nuevo.id,
        nombre: nuevo.nombre,
        telefono: nuevo.telefono ?? undefined,
        userId: nuevo.userId,
      };
      setClientes((prev) => [
        resumen,
        ...prev.filter((c) => c.id !== resumen.id),
      ]);
      return resumen;
    },
    [empresaId, validarPermisoCliente],
  );

  const actualizarCliente = useCallback(
    async (
      clienteId: string,
      input: Partial<ClienteInsertInput>,
    ): Promise<ClienteResumen> => {
      validarPermisoCliente("actualizar el cliente");
      const actualizado = await actualizarClienteService(
        clienteId,
        input,
        empresaId ?? undefined,
      );
      const resumen: ClienteResumen = {
        id: actualizado.id,
        nombre: actualizado.nombre,
        telefono: actualizado.telefono ?? undefined,
        userId: actualizado.userId,
      };
      setClientes((prev) =>
        prev.map((c) => (c.id === resumen.id ? resumen : c)),
      );
      return resumen;
    },
    [empresaId, validarPermisoCliente],
  );

  const guardarCliente = useCallback(
    async (cliente: {
      id?: string;
      nombre: string;
      telefono: string;
      userId?: string;
    }): Promise<string> => {
      validarPermisoCliente("guardar el cliente");
      if (!cliente.nombre?.trim()) {
        throw new Error("Falta el nombre del cliente.");
      }
      if (!cliente.telefono?.trim()) {
        throw new Error("Falta el teléfono del cliente.");
      }

      if (cliente.id) {
        const actualizado = await actualizarCliente(cliente.id, {
          nombre: cliente.nombre,
          telefono: cliente.telefono,
          userId: cliente.userId,
        });
        return actualizado.id;
      }

      const nuevo = await crearCliente({
        nombre: cliente.nombre,
        telefono: cliente.telefono,
        userId: cliente.userId,
      });
      return nuevo.id;
    },
    [validarPermisoCliente, actualizarCliente, crearCliente],
  );

  const buscarPorTelefono = useCallback(
    (telefono: string): ClienteResumen | undefined => {
      const t = telefono.trim();
      if (!t) return undefined;
      return clientes.find((c) => c.telefono === t);
    },
    [clientes],
  );

  const validarTelefono = useCallback(
    async (telefono: string, clienteIdActual?: string): Promise<boolean> => {
      if (!empresaId) return false;
      return existeTelefonoEnEmpresa(empresaId, telefono, clienteIdActual);
    },
    [empresaId],
  );

  return {
    clientes,
    empresaId,
    rol,
    puedeGestionarClientes,
    cargando: cargando || cargandoEmpresa,
    error,
    recargar: cargarClientes,
    crearCliente,
    actualizarCliente,
    guardarCliente,
    buscarPorTelefono,
    validarTelefono,
  };
}

export type UseClientesReturn = ReturnType<typeof useClientes>;
