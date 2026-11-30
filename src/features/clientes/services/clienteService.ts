// src/features/clientes/services/clienteService.ts
import { supabase } from "../../../../supabase/client";
import {
  mapClienteToDbInsert,
  mapDbToCliente,
  mapDbToClienteResumen,
  type ClienteDbRow,
} from "../mappers/clienteMapper";
import type {
  Cliente,
  ClienteInsertInput,
  ClienteResumen,
  ClienteUpdateInput,
} from "../types";

const TABLE = "clientes";
const ROLES_PERMITIDOS_INSERTAR = ["propietario", "empleado"] as const;

function logSupabaseError(contexto: string, error: any, extra?: object) {
  console.error(`❌ [clienteService] Error en ${contexto}:`, error?.message, {
    code: error?.code,
    details: error?.details,
    extra,
  });
}

function exigirEmpresaId(
  empresaId: string | null | undefined,
  contexto: string,
): string {
  const id = empresaId?.trim();
  if (!id) {
    throw new Error(
      `No se pudo determinar la empresa actual (${contexto}). Cierra sesión y vuelve a entrar, o verifica que tu cuenta esté asociada a una empresa.`,
    );
  }
  return id;
}

/**
 * Verifica que el usuario autenticado tenga membresía activa en la empresa
 * con rol "propietario" o "empleado" (excluyendo "admin" y "cliente").
 */
async function assertPuedeInsertarCliente(empresaId: string): Promise<void> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) {
    logSupabaseError("assertPuedeInsertarCliente:auth", authError, {
      empresaId,
    });
    throw authError;
  }

  const userId = authData.user?.id;
  if (!userId) {
    throw new Error(
      "Debes iniciar sesión para registrar clientes en la empresa.",
    );
  }

  const { data: membresia, error: miembroError } = await supabase
    .from("empresa_miembros")
    .select("rol, estado")
    .eq("empresa_id", empresaId)
    .eq("user_id", userId)
    .eq("estado", "activo")
    .maybeSingle();

  if (miembroError) {
    logSupabaseError("assertPuedeInsertarCliente:membresia", miembroError, {
      empresaId,
      userId,
    });
    throw miembroError;
  }

  if (
    !membresia ||
    !ROLES_PERMITIDOS_INSERTAR.includes(
      membresia.rol as (typeof ROLES_PERMITIDOS_INSERTAR)[number],
    )
  ) {
    throw new Error(
      "Solo los usuarios con rol de propietario o empleado activos en esta empresa pueden registrar clientes.",
    );
  }
}

function normalizarNombre(nombre?: string | null): string {
  return (nombre ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export async function existeTelefonoEnEmpresa(
  empresaId: string,
  telefono: string,
  excluirClienteId?: string,
): Promise<boolean> {
  const t = telefono.trim();
  if (!t) return false;

  let query = supabase
    .from(TABLE)
    .select("id", { count: "exact", head: true })
    .eq("empresa_id", empresaId)
    .eq("telefono", t);

  if (excluirClienteId) {
    query = query.neq("id", excluirClienteId);
  }

  const { count, error } = await query;
  if (error) {
    logSupabaseError("existeTelefonoEnEmpresa", error, { empresaId, t });
    throw error;
  }

  return (count ?? 0) > 0;
}

export async function buscarClientePorTelefono(
  empresaId: string,
  telefono: string,
  excluirClienteId?: string,
): Promise<Cliente | null> {
  const t = telefono.trim();
  if (!t) return null;

  let query = supabase
    .from(TABLE)
    .select("*")
    .eq("empresa_id", empresaId)
    .eq("telefono", t);

  if (excluirClienteId) {
    query = query.neq("id", excluirClienteId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    logSupabaseError("buscarClientePorTelefono", error, { empresaId, t });
    throw error;
  }

  return data ? mapDbToCliente(data as ClienteDbRow) : null;
}

export async function getClientesActivos(
  empresaId: string,
): Promise<ClienteResumen[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("id, nombre, telefono, user_id")
    .eq("empresa_id", empresaId)
    .order("nombre", { ascending: true });

  if (error) {
    logSupabaseError("getClientesActivos", error, { empresaId });
    throw error;
  }
  return (data as ClienteDbRow[]).map(mapDbToClienteResumen);
}

export async function getClientes(empresaId: string): Promise<Cliente[]> {
  const { data, error } = await supabase
    .from(TABLE)
    .select("*")
    .eq("empresa_id", empresaId)
    .order("created_at", { ascending: false });

  if (error) {
    logSupabaseError("getClientes", error, { empresaId });
    throw error;
  }
  return (data as ClienteDbRow[]).map(mapDbToCliente);
}

export async function crearCliente(
  empresaId: string,
  input: ClienteInsertInput,
): Promise<Cliente> {
  const empresaIdValida = exigirEmpresaId(empresaId, "crearCliente");
  await assertPuedeInsertarCliente(empresaIdValida);

  const nombre = input.nombre?.trim();
  if (!nombre) {
    throw new Error("Falta el nombre del cliente.");
  }

  const telefono = input.telefono?.trim();

  if (telefono) {
    const clienteExistente = await buscarClientePorTelefono(
      empresaIdValida,
      telefono,
    );

    if (clienteExistente) {
      const nombreExistente = normalizarNombre(clienteExistente.nombre);
      const nombreNuevo = normalizarNombre(nombre);

      if (nombreExistente === nombreNuevo) {
        console.log(
          `ℹ️ [crearCliente] Teléfono "${telefono}" ya registrado para "${clienteExistente.nombre}". Reutilizando cliente existente (ID: ${clienteExistente.id}).`,
        );
        return clienteExistente;
      }

      throw new Error(
        `El número de teléfono "${telefono}" ya está registrado para "${clienteExistente.nombre}". Verifica los datos o corrige el nombre del cliente.`,
      );
    }
  }

  const payload = {
    ...mapClienteToDbInsert(empresaIdValida, { ...input, nombre }),
    empresa_id: empresaIdValida,
  };

  if (__DEV__) {
    console.log("🧾 [crearCliente] Insertando cliente:", {
      empresa_id: payload.empresa_id,
      nombre,
      telefono: telefono ?? null,
    });
  }

  const { data, error } = await supabase
    .from(TABLE)
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    logSupabaseError("crearCliente", error, {
      empresaId: empresaIdValida,
      payload,
    });

    if (error.code === "42501") {
      throw new Error(
        "No tienes permisos para registrar clientes en esta empresa. Verifica que tu cuenta esté activa como propietario o empleado.",
      );
    }
    if (error.code === "23503") {
      throw new Error("La empresa actual no existe o fue eliminada.");
    }
    throw error;
  }

  if (input.userId) {
    const { error: miembroError } = await supabase
      .from("empresa_miembros")
      .upsert(
        {
          empresa_id: empresaIdValida,
          user_id: input.userId,
          rol: "cliente",
          estado: "activo",
        },
        { onConflict: "empresa_id,user_id", ignoreDuplicates: true },
      );

    if (miembroError) {
      logSupabaseError("vincularEmpresaMiembroCliente", miembroError, {
        empresaId: empresaIdValida,
        userId: input.userId,
      });
    }
  }

  return mapDbToCliente(data as ClienteDbRow);
}

export async function actualizarCliente(
  clienteId: string,
  input: ClienteUpdateInput,
  empresaId?: string,
): Promise<Cliente> {
  if (input.telefono?.trim() && empresaId) {
    const existe = await existeTelefonoEnEmpresa(
      empresaId,
      input.telefono,
      clienteId,
    );
    if (existe) {
      throw new Error(
        `El teléfono "${input.telefono}" ya pertenece a otro cliente registrado.`,
      );
    }
  }

  const cambios: Record<string, any> = {
    ...(input.nombre !== undefined && { nombre: input.nombre.trim() }),
    ...(input.telefono !== undefined && {
      telefono: input.telefono?.trim() || null,
    }),
    ...(input.direccion !== undefined && {
      direccion: input.direccion?.trim() || null,
    }),
    ...(input.notas !== undefined && { notas: input.notas?.trim() || null }),
    ...(input.userId !== undefined && { user_id: input.userId || null }),
  };

  const { data, error } = await supabase
    .from(TABLE)
    .update(cambios)
    .eq("id", clienteId)
    .select("*")
    .single();

  if (error) {
    logSupabaseError("actualizarCliente", error, { clienteId, cambios });
    throw error;
  }

  return mapDbToCliente(data as ClienteDbRow);
}
