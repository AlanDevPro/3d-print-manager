// app/(admin)/empresa/[id].tsx — Detalle de empresa + control de suscripción
import React, { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AdminButton, AdminScreen, EmptyState, EstadoBadge, InicialesAvatar, InputModal, PagoCard, RegistrarPagoModal,
} from "@/features/admin/components";
import { SUSCRIPCION_META, useAdminColors } from "@/features/admin/constants";
import { useEmpresaAdminDetalle } from "@/features/admin/hooks/useEmpresaAdminDetalle";
import { usePlanesAdmin } from "@/features/admin/hooks/usePlanesAdmin";
import { abrirWhatsApp, formatFecha, llamar, textoVencimiento } from "@/features/admin/utils/format";
import type { PagoAdmin } from "@/features/admin/types";

type Modal = null | "cobrar" | "extender" | "suspender" | "bloquear";

interface MiembroEmpresa {
  id: string;
  userId: string;
  nombre: string;
  email: string;
  rol: string;
  cuentaActiva: boolean;
}

export default function EmpresaAdminDetalleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useAdminColors();
  const router = useRouter();
  const [modal, setModal] = useState<Modal>(null);
  const [usuarioBloqueo, setUsuarioBloqueo] = useState<string | null>(null);

  const d = useEmpresaAdminDetalle(id);
  const { planes } = usePlanesAdmin(true);
  const e = d.empresa;

  // 🔍 BLOQUE DE DIAGNÓSTICO TEMPORAL PARA CAPTURAR CUALQUIER FALLO DE PANTALLA
  useEffect(() => {
    if (d.error) {
      console.error("🔥 [EMPRESA DETALLE ERROR DE HOOK]:", d.error);
    }
  }, [d.error]);

  const volver = () => (router.canGoBack() ? router.back() : router.replace("/(admin)/empresas" as never));

  if (d.loading && !e) {
    return <AdminScreen title="Empresa" onBack={volver}><ActivityIndicator color={c.primary} style={{ marginTop: 48 }} /></AdminScreen>;
  }
  if (!e) {
    return <AdminScreen title="Empresa" onBack={volver}><EmptyState icon="alert-circle-outline" title="No se encontró la empresa" text={d.error ?? undefined} /></AdminScreen>;
  }

  const estadoClave = (e.estado as keyof typeof SUSCRIPCION_META) in SUSCRIPCION_META
    ? (e.estado as keyof typeof SUSCRIPCION_META)
    : "sin_suscripcion"; // 👈 Corregido aquí (coincide con el tipo EstadoSuscripcion)

  const meta = SUSCRIPCION_META[estadoClave];
  const bloqueada = e.estado === "suspendida";
  const cerrar = () => { setModal(null); setUsuarioBloqueo(null); };

  return (
    <AdminScreen title={e.nombre} subtitle={e.ciudad || "Detalle de empresa"} onBack={volver}>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={d.refreshing} onRefresh={d.reload} tintColor={c.primary} />}
      >
        {/* Suscripción */}
        <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={s.row}>
            <InicialesAvatar nombre={e.nombre} uri={e.logoUrl} size={52} />
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={[s.h, { color: c.text }]}>{e.planNombre}</Text>
              <EstadoBadge label={meta.label} tone={meta.tone} />
            </View>
          </View>
          <View style={s.kv}><Text style={[s.k, { color: c.muted }]}>Vencimiento</Text><Text style={[s.v, { color: c.text }]}>{formatFecha(e.venceEn)} · {textoVencimiento(e.diasRestantes)}</Text></View>
          {bloqueada && !!e.motivoSuspension && <View style={s.kv}><Text style={[s.k, { color: c.muted }]}>Motivo</Text><Text style={[s.v, { color: c.warning }]}>{e.motivoSuspension}</Text></View>}
          <View style={s.kv}><Text style={[s.k, { color: c.muted }]}>Miembros</Text><Text style={[s.v, { color: c.text }]}>{e.miembros}</Text></View>
          <View style={s.kv}><Text style={[s.k, { color: c.muted }]}>NIT</Text><Text style={[s.v, { color: c.text }]}>{e.nit || "—"}</Text></View>

          <View style={s.actions}>
            <AdminButton label="Registrar cobro" icon="cash-outline" tone="success" onPress={() => setModal("cobrar")} flex />
            <AdminButton label="Dar días" icon="add-circle-outline" variant="soft" onPress={() => setModal("extender")} flex />
          </View>
          {bloqueada ? (
            <AdminButton label="Reactivar acceso" icon="lock-open-outline" tone="success" variant="soft" loading={d.busyId === "reactivar"} onPress={() => void d.reactivar()} />
          ) : (
            <AdminButton label="Suspender acceso" icon="lock-closed-outline" tone="danger" variant="soft" onPress={() => setModal("suspender")} />
          )}
          <Text style={[s.hint, { color: c.muted }]}>
            Al vencer o suspender, el propietario y todos sus empleados pierden el acceso a la empresa hasta que se renueve.
          </Text>
        </View>

        {/* Propietario */}
        <Text style={[s.section, { color: c.text }]}>Propietario</Text>
        <View style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={s.row}>
            <InicialesAvatar nombre={e.propietarioNombre} />
            <View style={{ flex: 1 }}>
              <Text style={[s.h, { color: c.text }]} numberOfLines={1}>{e.propietarioNombre}</Text>
              <Text style={{ color: c.muted, fontSize: 12 }} numberOfLines={1}>{e.propietarioEmail}</Text>
            </View>
          </View>
          {!!e.propietarioTelefono && (
            <View style={s.actions}>
              <AdminButton label="WhatsApp" icon="logo-whatsapp" tone="success" variant="soft" small flex
                onPress={() => abrirWhatsApp(e.propietarioTelefono, `Hola ${e.propietarioNombre}, te escribimos sobre tu suscripción de ${e.nombre}.`)} />
              <AdminButton label="Llamar" icon="call-outline" variant="soft" small flex onPress={() => llamar(e.propietarioTelefono)} />
            </View>
          )}
        </View>

        {/* Miembros */}
        <Text style={[s.section, { color: c.text }]}>Equipo ({d.miembros.length})</Text>
        {d.miembros.length === 0 ? (
          <Text style={{ color: c.muted, fontSize: 13 }}>Sin empleados ni clientes asociados.</Text>
        ) : (
          d.miembros.map((m: MiembroEmpresa) => (
            <View key={m.id} style={[s.card, s.row, { backgroundColor: c.card, borderColor: c.border }]}>
              <InicialesAvatar nombre={m.nombre} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={[s.h, { color: c.text, fontSize: 14 }]} numberOfLines={1}>{m.nombre}</Text>
                <Text style={{ color: c.muted, fontSize: 12 }} numberOfLines={1}>{m.rol} · {m.email}</Text>
              </View>
              {m.cuentaActiva ? (
                <AdminButton label="Bloquear" tone="danger" variant="soft" small loading={d.busyId === m.userId}
                  onPress={() => { setUsuarioBloqueo(m.userId); setModal("bloquear"); }} />
              ) : (
                <AdminButton label="Activar" tone="success" small loading={d.busyId === m.userId} onPress={() => void d.bloquearUsuario(m.userId, true)} />
              )}
            </View>
          ))
        )}

        {/* Pagos */}
        <Text style={[s.section, { color: c.text }]}>Historial de pagos</Text>
        {d.pagos.length === 0 ? (
          <Text style={{ color: c.muted, fontSize: 13 }}>Aún no hay pagos registrados.</Text>
        ) : (
          d.pagos.map((p: PagoAdmin) => <PagoCard key={p.id} pago={p} mostrarEmpresa={false} />)
        )}
      </ScrollView>

      <RegistrarPagoModal
        visible={modal === "cobrar"}
        empresaNombre={e.nombre}
        planes={planes}
        loading={d.busyId === "cobrar"}
        onClose={cerrar}
        onSubmit={async (v) => {
          if (!v.planId) {
            Alert.alert("Dato requerido", "Selecciona un plan válido.");
            return;
          }
          if (await d.cobrar({ planId: v.planId, monto: v.monto, metodo: v.metodo, referencia: v.referencia })) {
            cerrar();
            Alert.alert("Cobro registrado", "La suscripción fue extendida y el acceso está activo.");
          }
        }}
      />
      <InputModal
        visible={modal === "extender"}
        title="Dar días de cortesía"
        message="Extiende el vencimiento sin generar un cobro (útil para ampliar la prueba)."
        fields={[
          { key: "dias", label: "Días", keyboardType: "number-pad", required: true, initialValue: "7" },
          { key: "motivo", label: "Motivo (opcional)", placeholder: "Ej: compensación por falla" },
        ]}
        submitLabel="Extender"
        loading={d.busyId === "extender"}
        onClose={cerrar}
        onSubmit={async ({ dias, motivo }) => {
          const n = parseInt(dias, 10);
          if (!Number.isFinite(n) || n < 1 || n > 365) return Alert.alert("Días inválidos", "Ingresa un valor entre 1 y 365.");
          if (await d.extender(n, motivo)) cerrar();
        }}
      />
      <InputModal
        visible={modal === "suspender"}
        title="Suspender acceso"
        message="El propietario y sus empleados não podrán usar la empresa hasta reactivarla."
        fields={[{ key: "motivo", label: "Motivo", placeholder: "Ej: falta de pago", multiline: true }]}
        submitLabel="Suspender"
        tone="danger"
        loading={d.busyId === "suspender"}
        onClose={cerrar}
        onSubmit={async ({ motivo }) => { if (await d.suspender(motivo)) cerrar(); }}
      />
      <InputModal
        visible={modal === "bloquear"}
        title="Bloquear cuenta"
        message="El usuario no podrá entrar a la app en ninguna empresa."
        fields={[{ key: "motivo", label: "Motivo", multiline: true }]}
        submitLabel="Bloquear"
        tone="danger"
        loading={!!usuarioBloqueo && d.busyId === usuarioBloqueo}
        onClose={cerrar}
        onSubmit={async ({ motivo }) => { if (usuarioBloqueo && (await d.bloquearUsuario(usuarioBloqueo, false, motivo))) cerrar(); }}
      />
    </AdminScreen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 4, gap: 12, paddingBottom: 40 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  h: { fontSize: 17, fontWeight: "800" },
  section: { fontSize: 16, fontWeight: "800", marginTop: 8 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  k: { fontSize: 13 },
  v: { fontSize: 13, fontWeight: "700", flexShrink: 1, textAlign: "right" },
  actions: { flexDirection: "row", gap: 8 },
  hint: { fontSize: 11, lineHeight: 16 },
});