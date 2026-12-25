//app/(admin)/\_layout.tsx
import { useAdminColors } from "@/features/admin/constants";
import { useEsAdmin } from "@/features/admin/hooks/useEsAdmin";
import { obtenerMetricas } from "@/features/admin/services/dashboardAdminService";
import { useAsyncData } from "@/hooks/useAsyncData";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React, { useEffect } from "react";
import { ActivityIndicator, ColorValue, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type IconName = keyof typeof Ionicons.glyphMap;

const icon =
(activo: IconName, inactivo: IconName) =>
({
color,
focused,
size,
}: {
color?: ColorValue;
focused: boolean;
size: number;
}) => (
<Ionicons
name={focused ? activo : inactivo}
size={size}
color={color as string}
/>
);

export default function AdminLayout() {
const c = useAdminColors();
const insets = useSafeAreaInsets();
const esAdmin = useEsAdmin();
const puedeCargarMetricas = esAdmin === true;

const { data: metricas, reloadSilent } = useAsyncData(obtenerMetricas, [], {
enabled: puedeCargarMetricas,
label: "admin-layout-metricas",
});

// Refresca los contadores (badges) cada minuto solo cuando el acceso admin está confirmado
useEffect(() => {
if (!puedeCargarMetricas) return;
const t = setInterval(() => void reloadSilent(), 60_000);
return () => clearInterval(t);
}, [puedeCargarMetricas, reloadSilent]);

if (esAdmin === null) {
return (
<View
style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: c.bg,
        }} >
<ActivityIndicator color={c.primary} />
</View>
);
}

if (!esAdmin) {
return <Redirect href="/" />;
}

const badge = (n?: number) => (n && n > 0 ? n : undefined);

return (
<Tabs
screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
        tabBarStyle: {
          backgroundColor: c.card,
          borderTopColor: c.border,
          height: 58 + insets.bottom,
          paddingTop: 6,
          paddingBottom:
            Platform.OS === "ios" ? insets.bottom : Math.max(insets.bottom, 8),
        },
      }} >
<Tabs.Screen
name="index"
options={{ title: "Panel", tabBarIcon: icon("grid", "grid-outline") }}
/>
<Tabs.Screen
name="solicitudes"
options={{
          title: "Solicitudes",
          tabBarIcon: icon("person-add", "person-add-outline"),
          tabBarBadge: badge(metricas?.solicitudesPendientes),
        }}
/>
<Tabs.Screen
name="empresas"
options={{
          title: "Empresas",
          tabBarIcon: icon("business", "business-outline"),
        }}
/>
<Tabs.Screen
name="cobros"
options={{
          title: "Cobros",
          tabBarIcon: icon("wallet", "wallet-outline"),
          tabBarBadge: badge(metricas?.pagosPendientes),
        }}
/>
<Tabs.Screen
name="mas"
options={{
          title: "Más",
          tabBarIcon: icon(
            "ellipsis-horizontal-circle",
            "ellipsis-horizontal-circle-outline",
          ),
        }}
/>
{/_ Pantallas ocultas del tab bar (se navega a ellas desde Panel / Más / Empresas) _/}
<Tabs.Screen name="empresa/[id]" options={{ href: null }} />
<Tabs.Screen name="propietarios" options={{ href: null }} />
<Tabs.Screen name="planes" options={{ href: null }} />
<Tabs.Screen name="auditoria" options={{ href: null }} />
</Tabs>
);
}

//src/features/admin/hooks/useAuditoriaAdmin.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarAuditoria } from "../services/auditoriaAdminService";

export function useAuditoriaAdmin(limite = 100) {
const { session, profile, initialized } = useAuth();
const esAdmin = profile?.rol === "admin";
const habilitado = initialized && Boolean(session) && esAdmin;

const { data, ...estado } = useAsyncData(
() => listarAuditoria(limite),
[session?.user?.id, esAdmin, limite],
{
enabled: habilitado,
label: "admin-auditoria",
},
);

return { eventos: data ?? [], ...estado };
}

//src/features/admin/hooks/useDashboardAdmin.ts
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useAsyncData } from "@/hooks/useAsyncData";
import {
listarPorVencer,
obtenerMetricas,
} from "../services/dashboardAdminService";

export function useDashboardAdmin() {
const { session, profile, initialized } = useAuth();
const esAdmin = profile?.rol === "admin";
const habilitado = initialized && Boolean(session) && esAdmin;

const { data, ...estado } = useAsyncData(
async () => {
const [metricas, porVencer] = await Promise.all([
obtenerMetricas(),
listarPorVencer(),
]);
return { metricas, porVencer };
},
[session?.user?.id, esAdmin],
{
enabled: habilitado,
label: "admin-dashboard",
},
);

return {
metricas: data?.metricas ?? null,
porVencer: data?.porVencer ?? [],
...estado,
};
}

// src/features/admin/hooks/useEmpresaAdminDetalle.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import {
extenderSuscripcion, listarMiembrosEmpresa, obtenerEmpresa, reactivarEmpresa, suspenderEmpresa,
} from "../services/empresasAdminService";
import { listarPagos, registrarPago } from "../services/suscripcionesAdminService";
import { setUsuarioActivo } from "../services/propietariosAdminService";
import type { RegistrarPagoInput } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function useEmpresaAdminDetalle(empresaId: string) {
const { data, reload, reloadSilent, ...estado } = useAsyncData(async () => {
const [empresa, miembros, pagos] = await Promise.all([
obtenerEmpresa(empresaId),
listarMiembrosEmpresa(empresaId),
listarPagos("todos", empresaId, 20),
]);
return { empresa, miembros, pagos };
}, [empresaId]);

const { busyId, ejecutar } = useAdminAccion(reloadSilent);

return {
empresa: data?.empresa ?? null,
miembros: data?.miembros ?? [],
pagos: data?.pagos ?? [],
busyId,
reload,
suspender: (motivo?: string) => ejecutar("suspender", () => suspenderEmpresa(empresaId, motivo)),
reactivar: () => ejecutar("reactivar", () => reactivarEmpresa(empresaId)),
extender: (dias: number, motivo?: string) => ejecutar("extender", () => extenderSuscripcion(empresaId, dias, motivo)),
cobrar: (input: Omit<RegistrarPagoInput, "empresaId">) => ejecutar("cobrar", () => registrarPago({ ...input, empresaId })),
bloquearUsuario: (userId: string, activo: boolean, motivo?: string) =>
ejecutar(userId, () => setUsuarioActivo(userId, activo, motivo)),
...estado,
};
}

// src/features/admin/hooks/useEmpresasAdmin.ts
import { useMemo } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarEmpresas } from "../services/empresasAdminService";
import type { EstadoSuscripcion } from "../types";

export function useEmpresasAdmin(filtro: EstadoSuscripcion | "todas", busqueda: string) {
const { data, ...estado } = useAsyncData(() => listarEmpresas(filtro), [filtro]);

const empresas = useMemo(() => {
const q = busqueda.trim().toLowerCase();
const lista = data ?? [];
if (!q) return lista;
return lista.filter((e) =>
[e.nombre, e.propietarioNombre, e.propietarioEmail, e.nit, e.ciudad].some((v) => v.toLowerCase().includes(q)),
);
}, [data, busqueda]);

return { empresas, total: data?.length ?? 0, ...estado };
}

// src/features/admin/hooks/usePagosAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { confirmarPago, listarPagos, rechazarPago } from "../services/suscripcionesAdminService";
import type { EstadoPago } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function usePagosAdmin(filtro: EstadoPago | "todos") {
const { data, reload, reloadSilent, ...estado } = useAsyncData(() => listarPagos(filtro), [filtro]);
const { busyId, ejecutar } = useAdminAccion(reloadSilent);

return {
pagos: data ?? [],
busyId,
reload,
confirmar: (id: string) => ejecutar(id, () => confirmarPago(id)),
rechazar: (id: string, motivo?: string) => ejecutar(id, () => rechazarPago(id, motivo)),
...estado,
};
}

// src/features/admin/hooks/usePlanesAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { actualizarPlan, listarPlanes } from "../services/suscripcionesAdminService";
import type { Plan } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function usePlanesAdmin(soloActivos = false) {
const { data, reload, reloadSilent, ...estado } = useAsyncData(() => listarPlanes(soloActivos), [soloActivos]);
const { busyId, ejecutar } = useAdminAccion(reloadSilent);

return {
planes: data ?? [],
busyId,
reload,
actualizar: (id: string, cambios: Partial<Pick<Plan, "precio" | "activo" | "duracionDias" | "nombre">>) =>
ejecutar(id, () => actualizarPlan(id, cambios)),
...estado,
};
}

// src/features/admin/hooks/usePropietariosAdmin.ts
import { useMemo } from "react";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listarPropietarios, setUsuarioActivo } from "../services/propietariosAdminService";
import { useAdminAccion } from "./useAdminAccion";

export function usePropietariosAdmin(busqueda: string) {
const { data, reload, reloadSilent, ...estado } = useAsyncData(listarPropietarios);
const { busyId, ejecutar } = useAdminAccion(reloadSilent);

const propietarios = useMemo(() => {
const q = busqueda.trim().toLowerCase();
const lista = data ?? [];
return q ? lista.filter((p) => [p.nombre, p.email, p.telefono].some((v) => v.toLowerCase().includes(q))) : lista;
}, [data, busqueda]);

return {
propietarios,
busyId,
reload,
setActivo: (id: string, activo: boolean, motivo?: string) => ejecutar(id, () => setUsuarioActivo(id, activo, motivo)),
...estado,
};
}

// src/features/admin/hooks/useSolicitudesAdmin.ts
import { useAsyncData } from "@/hooks/useAsyncData";
import { aprobarSolicitudPropietario, listarSolicitudes, rechazarSolicitudPropietario } from "../services/solicitudesAdminService";
import type { EstadoSolicitud } from "../types";
import { useAdminAccion } from "./useAdminAccion";

export function useSolicitudesAdmin(filtro: EstadoSolicitud | "todas") {
const { data, reload, reloadSilent, ...estado } = useAsyncData(() => listarSolicitudes(filtro), [filtro]);
const { busyId, ejecutar } = useAdminAccion(reloadSilent);

return {
solicitudes: data ?? [],
reload,
busyId,
aprobar: (id: string) => ejecutar(id, () => aprobarSolicitudPropietario(id)),
rechazar: (id: string, motivo?: string) => ejecutar(id, () => rechazarSolicitudPropietario(id, motivo)),
...estado,
};
}

import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

type Mode = "initial" | "refresh" | "silent";

export interface UseAsyncDataOptions {
/** Recarga en silencio cada vez que la pantalla vuelve a tener foco. \*/
reloadOnFocus?: boolean;
/** Permite pausar la carga hasta que exista sesión o contexto listo (por defecto true). _/
enabled?: boolean;
/\*\* Etiqueta opcional para identificar qué consulta falló en los logs. _/
label?: string;
}

const UNAUTHORIZED_PG_CODE = "P0001";

function isUnauthorizedError(err: unknown): boolean {
if (!err || typeof err !== "object") return false;
const record = err as { code?: unknown; message?: unknown; name?: unknown };
if (
record.name === "AdminAccessError" ||
record.name === "DashboardAccessError"
) {
return true;
}
const codeMatch =
record.code === UNAUTHORIZED_PG_CODE || record.code === "UNAUTHORIZED";
const messageMatch =
typeof record.message === "string" &&
record.message.toLowerCase().includes("no autorizado");
return codeMatch || (record.code === UNAUTHORIZED_PG_CODE && messageMatch);
}

export function useAsyncData<T>(
fetcher: () => Promise<T>,
deps: ReadonlyArray<unknown> = [],
{ reloadOnFocus = true, enabled = true, label }: UseAsyncDataOptions = {},
) {
const [data, setData] = useState<T | null>(null);
const [loading, setLoading] = useState<boolean>(enabled);
const [refreshing, setRefreshing] = useState(false);
const [error, setError] = useState<string | null>(null);

const fetcherRef = useRef(fetcher);
fetcherRef.current = fetcher;

const enabledRef = useRef(enabled);
enabledRef.current = enabled;

const loadedOnce = useRef(false);
const requestSeq = useRef(0);
const mountedRef = useRef(true);

useEffect(() => {
mountedRef.current = true;
return () => {
mountedRef.current = false;
requestSeq.current += 1;
};
}, []);

const load = useCallback(
async (mode: Mode) => {
if (!enabledRef.current) {
if (mountedRef.current) {
setLoading(false);
setRefreshing(false);
setError(null);
}
return;
}

      const seq = ++requestSeq.current;

      if (mountedRef.current) {
        if (mode === "initial") setLoading(true);
        if (mode === "refresh") setRefreshing(true);
      }

      try {
        const result = await fetcherRef.current();
        if (!mountedRef.current || seq !== requestSeq.current) return;
        if (!enabledRef.current) return;

        setData(result);
        setError(null);
        loadedOnce.current = true;
      } catch (e: unknown) {
        if (!mountedRef.current || seq !== requestSeq.current) return;
        if (!enabledRef.current) return;

        const errObj = e as {
          name?: string;
          message?: string;
          code?: string;
          details?: string | null;
          hint?: string | null;
          stack?: string;
        };

        const unauthorized = isUnauthorizedError(e);
        const resolvedName =
          errObj?.name ?? (e instanceof Error ? e.name : "Error");
        const resolvedMessage =
          errObj?.message ??
          (e instanceof Error ? e.message : String(e ?? "Error inesperado"));
        const resolvedStack =
          errObj?.stack ?? (e instanceof Error ? e.stack : undefined);

        console.error("🔥 [useAsyncData - ERROR DETALLADO]:", {
          label: label ?? "sin-etiqueta",
          unauthorized,
          name: resolvedName,
          message: resolvedMessage,
          code: errObj?.code ?? null,
          details: errObj?.details ?? null,
          hint: errObj?.hint ?? null,
          stack: resolvedStack ?? null,
          rawError: e,
        });

        let errorMessage = resolvedMessage;

        if (unauthorized && !errObj?.message) {
          errorMessage =
            "Sesión no autorizada para consultar estos datos. Verifica tu sesión o permisos en el servidor.";
        } else if (errObj?.code) {
          errorMessage = `[${errObj.code}]: ${errorMessage}${
            errObj.details ? ` (${errObj.details})` : ""
          }`;
        }

        setError(errorMessage);
      } finally {
        if (mountedRef.current && seq === requestSeq.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [label],

);

useEffect(() => {
if (!enabled) {
requestSeq.current += 1;
setLoading(false);
setRefreshing(false);
setError(null);
return;
}

    void load("initial");
    // eslint-disable-next-line react-hooks/exhaustive-deps

}, [enabled, load, ...deps]);

useFocusEffect(
useCallback(() => {
if (enabledRef.current && reloadOnFocus && loadedOnce.current) {
void load("silent");
}
}, [load, reloadOnFocus]),
);

const reload = useCallback(() => {
if (!enabledRef.current) return Promise.resolve();
return load("refresh");
}, [load]);

const reloadSilent = useCallback(() => {
if (!enabledRef.current) return Promise.resolve();
return load("silent");
}, [load]);

return {
data,
loading,
refreshing,
error,
reload,
reloadSilent,
};
}

import { supabase } from "../../../../supabase/client";
import { CotizacionRow, ImpresoraRow, ProductoCatalogoRow } from "../types";

export class DashboardAccessError extends Error {
readonly code = "UNAUTHORIZED";
readonly statusCode = 401;

constructor(
message = "Debes iniciar sesión para consultar datos del panel.",
) {
super(message);
this.name = "DashboardAccessError";
}
}

export interface ActiveSessionStatus {
authenticated: boolean;
userId: string | null;
}

/\*\*

- Obtiene el estado de sesión actual desde Supabase.
  \*/
  export async function getDashboardSessionStatus(): Promise<ActiveSessionStatus> {
  const { data, error } = await supabase.auth.getSession();

if (error) {
return { authenticated: false, userId: null };
}

const userId = data.session?.user?.id ?? null;
return {
authenticated: Boolean(data.session && userId),
userId,
};
}

/\*\*

- Verifica que exista una sesión autenticada y un `empresaId` válido
- antes de ejecutar consultas en Supabase.
  \*/
  export async function assertAuthenticatedEmpresaSession(
  empresaId: string,
  ): Promise<ActiveSessionStatus> {
  const normalizedEmpresaId = empresaId?.trim();

if (!normalizedEmpresaId) {
throw new Error("El identificador de empresa (empresaId) es obligatorio.");
}

const status = await getDashboardSessionStatus();

if (!status.authenticated || !status.userId) {
throw new DashboardAccessError(
"Debes iniciar sesión para consultar datos del panel.",
);
}

return status;
}

/\*\*

- Calcula el primer día del mes actual en formato YYYY-MM-DD
- usando la zona horaria local (evita desfases por UTC).
  \*/
  function getInicioMesLocalISO(referencia = new Date()): string {
  const year = referencia.getFullYear();
  const month = String(referencia.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
  }

export async function fetchImpresoras(
empresaId: string,
): Promise<ImpresoraRow[]> {
await assertAuthenticatedEmpresaSession(empresaId);

const { data, error } = await supabase
.from("impresoras")
.select("id, modelo, marca, activa, estado, empresa_id")
.eq("empresa_id", empresaId)
.order("modelo", { ascending: true });

if (error) throw error;
return data ?? [];
}

export async function fetchCotizacionesPendientes(
empresaId: string,
limite = 5,
): Promise<CotizacionRow[]> {
await assertAuthenticatedEmpresaSession(empresaId);

const safeLimit = Math.max(1, Math.min(limite, 100));

const { data, error } = await supabase
.from("cotizaciones")
.select(
"id, codigo_cotizacion, cliente_nombre, precio_final, estado, created_at, empresa_id",
)
.eq("empresa_id", empresaId)
.eq("estado", "pendiente")
.order("created_at", { ascending: true })
.limit(safeLimit);

if (error) throw error;
return data ?? [];
}

export async function fetchIngresosDelMes(
empresaId: string,
): Promise<{ total: number; cantidad: number }> {
await assertAuthenticatedEmpresaSession(empresaId);

const inicioMes = getInicioMesLocalISO();

const { data, error } = await supabase
.from("ingresos")
.select("monto, fecha")
.eq("empresa_id", empresaId)
.gte("fecha", inicioMes);

if (error) throw error;

const rows = data ?? [];
const total = rows.reduce((acc, item) => acc + Number(item.monto ?? 0), 0);

return {
total,
cantidad: rows.length,
};
}

export async function fetchCatalogoProductos(
empresaId: string,
limite = 8,
): Promise<ProductoCatalogoRow[]> {
await assertAuthenticatedEmpresaSession(empresaId);

const safeLimit = Math.max(1, Math.min(limite, 100));

const { data, error } = await supabase
.from("catalogo_productos")
.select(
`       id,
      nombre,
      categoria,
      descripcion,
      precio_referencia,
      tiempo_impresion_horas,
      peso_gramos,
      imagen_url,
      stock_terminado,
      umbral_stock_bajo,
      activo,
      empresa_id
      `,
)
.eq("empresa_id", empresaId)
.eq("activo", true)
.order("created_at", { ascending: false })
.limit(safeLimit);

if (error) throw error;
return data ?? [];
}

si tengo todos estos codigos dame mis coidgos completos que tengo qeu modificar con la soluciona profeiosnal a este error que tengo en mi web que desarrrolle con react native + expogo
