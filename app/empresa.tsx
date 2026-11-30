// src/app/empresa.tsx
import { CampoEditable } from "@/components/forms/CampoEditable";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { SeccionEditable } from "@/components/ui/SeccionEditable";
import { useEmpresa } from "@/context/EmpresaContext";
import { EmpresaHero } from "@/features/empresa/components/EmpresaHero";
import { UbicacionLocalCard } from "@/features/empresa/components/UbicacionLocalCard";
import { UbicacionPickerModal } from "@/features/empresa/components/UbicacionPickerModal";
import {
  CAMPOS_CONTACTO,
  CAMPOS_FISCAL,
  CAMPOS_GARANTIA,
  CAMPOS_IDENTIDAD,
  CAMPOS_LOGO,
} from "@/features/empresa/constants";
import { useSeccionEditable } from "@/features/empresa/hooks/useSeccionEditable";
import { useSeleccionarLogo } from "@/features/empresa/hooks/useSeleccionarLogo";
import { useUbicacionLocal } from "@/features/empresa/hooks/useUbicacionLocal";
import { EMPRESA_VACIA, type EmpresaInfo } from "@/features/empresa/types";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import React, { useCallback } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

export default function EmpresaScreen() {
  const { theme, isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    empresa: guardada,
    cargando,
    guardando,
    error,
    guardar,
  } = useEmpresa();
  const empresa = guardada ?? EMPRESA_VACIA;

  const guardarParcial = useCallback(
    async (cambios: Partial<EmpresaInfo>) => {
      const empresaActualizada: EmpresaInfo = {
        ...empresa,
        ...cambios,
        logoUrl:
          cambios.logoUrl !== undefined
            ? (cambios.logoUrl ?? null)
            : empresa.logoUrl,
      };
      await guardar(empresaActualizada);
    },
    [empresa, guardar],
  );

  const logo = useSeccionEditable(CAMPOS_LOGO, empresa, guardarParcial);
  const identidad = useSeccionEditable(
    CAMPOS_IDENTIDAD,
    empresa,
    guardarParcial,
  );
  const fiscal = useSeccionEditable(CAMPOS_FISCAL, empresa, guardarParcial);
  const contacto = useSeccionEditable(CAMPOS_CONTACTO, empresa, guardarParcial);
  const garantia = useSeccionEditable(CAMPOS_GARANTIA, empresa, guardarParcial);

  const seleccionarLogo = useSeleccionarLogo();
  const ubicacion = useUbicacionLocal(guardarParcial);

  const handlePickLogo = async () => {
    const uri = await seleccionarLogo();
    if (uri) logo.setCampo("logoUrl", uri);
  };

  const volverAlDashboard = () => {
    router.replace("/(tabs)" as any);
  };

  const topSpacing = Math.max(insets.top > 0 ? 8 : 12, 12);

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />

      <SafeAreaView
        style={[styles.safe, { backgroundColor: theme.bgPrimary }]}
        edges={["top"]}
      >
        {cargando ? (
          <View style={[styles.loading, { backgroundColor: theme.bgPrimary }]}>
            <ActivityIndicator size="large" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
              Cargando información del taller...
            </Text>
          </View>
        ) : (
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              key={isDark ? "dark" : "light"}
              style={[styles.container, { backgroundColor: theme.bgPrimary }]}
              contentContainerStyle={[
                styles.content,
                { paddingTop: topSpacing },
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <ScreenHeader
                theme={theme}
                icono="business-outline"
                titulo="Mi Empresa"
                descripcion="Gestión y datos del taller."
                onBack={volverAlDashboard}
              />

              {error && (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color="#DC2626" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <EmpresaHero
                logoUrl={logo.draft.logoUrl}
                nombreComercial={empresa.nombreComercial}
                isEditing={logo.editing}
                guardando={guardando}
                onEdit={logo.iniciar}
                onSave={logo.guardarSeccion}
                onCancel={logo.cancelar}
                onPickLogo={handlePickLogo}
              />

              <SeccionEditable
                titulo="Identidad del Taller"
                icono="finger-print-outline"
                isEditing={identidad.editing}
                guardando={guardando}
                onEdit={identidad.iniciar}
                onSave={identidad.guardarSeccion}
                onCancel={identidad.cancelar}
              >
                <CampoEditable
                  label="Nombre comercial"
                  value={identidad.draft.nombreComercial}
                  onChangeText={(t) => identidad.setCampo("nombreComercial", t)}
                  isEditing={identidad.editing}
                  placeholder="Ej. Mi Taller 3D"
                />
                <CampoEditable
                  label="NIT / RUC"
                  value={identidad.draft.nit}
                  onChangeText={(t) => identidad.setCampo("nit", t)}
                  isEditing={identidad.editing}
                  keyboardType="number-pad"
                  placeholder="Ej. 1029384019"
                />
              </SeccionEditable>

              <SeccionEditable
                titulo="Datos Fiscales"
                icono="document-text-outline"
                isEditing={fiscal.editing}
                guardando={guardando}
                onEdit={fiscal.iniciar}
                onSave={fiscal.guardarSeccion}
                onCancel={fiscal.cancelar}
              >
                <CampoEditable
                  label="Razón social"
                  value={fiscal.draft.razonSocial}
                  onChangeText={(t) => fiscal.setCampo("razonSocial", t)}
                  isEditing={fiscal.editing}
                  placeholder="Ej. Servicios de Impresión S.R.L."
                />
                <CampoEditable
                  label="Dirección fiscal"
                  value={fiscal.draft.direccionFiscal}
                  onChangeText={(t) => fiscal.setCampo("direccionFiscal", t)}
                  isEditing={fiscal.editing}
                  placeholder="Ej. Av. Las Banderas #123"
                />
                <CampoEditable
                  label="Ciudad"
                  value={fiscal.draft.ciudad}
                  onChangeText={(t) => fiscal.setCampo("ciudad", t)}
                  isEditing={fiscal.editing}
                  placeholder="Ej. Sucre"
                />
                <UbicacionLocalCard
                  ubicacionUrl={empresa.ubicacionUrl}
                  ocupado={ubicacion.ocupado}
                  onUsarUbicacionActual={ubicacion.usarUbicacionActual}
                  onElegirEnMapa={ubicacion.abrirMapa}
                />
              </SeccionEditable>

              <SeccionEditable
                titulo="Redes Sociales y Contacto"
                icono="share-social-outline"
                isEditing={contacto.editing}
                guardando={guardando}
                onEdit={contacto.iniciar}
                onSave={contacto.guardarSeccion}
                onCancel={contacto.cancelar}
              >
                <CampoEditable
                  label="WhatsApp"
                  value={contacto.draft.whatsapp}
                  onChangeText={(t) => contacto.setCampo("whatsapp", t)}
                  isEditing={contacto.editing}
                  keyboardType="phone-pad"
                  icono="logo-whatsapp"
                  iconoColor="#25D366"
                  placeholder="+591 70000000"
                />
                <CampoEditable
                  label="Instagram"
                  value={contacto.draft.instagram}
                  onChangeText={(t) => contacto.setCampo("instagram", t)}
                  isEditing={contacto.editing}
                  icono="logo-instagram"
                  iconoColor="#E1306C"
                  autoCapitalize="none"
                  placeholder="@mi.taller.3d"
                />
                <CampoEditable
                  label="Facebook"
                  value={contacto.draft.facebook}
                  onChangeText={(t) => contacto.setCampo("facebook", t)}
                  isEditing={contacto.editing}
                  icono="logo-facebook"
                  iconoColor="#1877F2"
                  autoCapitalize="none"
                  placeholder="facebook.com/mitaller3d"
                />
                <CampoEditable
                  label="Sitio web"
                  value={contacto.draft.sitioWeb}
                  onChangeText={(t) => contacto.setCampo("sitioWeb", t)}
                  isEditing={contacto.editing}
                  icono="globe-outline"
                  iconoColor={theme.primary}
                  keyboardType="url"
                  autoCapitalize="none"
                  placeholder="https://mitaller3d.com"
                />
              </SeccionEditable>

              <SeccionEditable
                titulo="Políticas de Garantía"
                icono="shield-checkmark-outline"
                isEditing={garantia.editing}
                guardando={guardando}
                onEdit={garantia.iniciar}
                onSave={garantia.guardarSeccion}
                onCancel={garantia.cancelar}
              >
                {garantia.editing ? (
                  <TextInput
                    style={[
                      styles.textarea,
                      {
                        color: theme.textPrimary,
                        borderColor: theme.primary,
                        backgroundColor: theme.bgPrimary,
                      },
                    ]}
                    value={garantia.draft.garantia}
                    onChangeText={(t) => garantia.setCampo("garantia", t)}
                    multiline
                    numberOfLines={5}
                    textAlignVertical="top"
                    placeholder="Describe tus términos de garantía..."
                    placeholderTextColor={theme.textMuted}
                  />
                ) : (
                  <Text
                    style={[
                      styles.garantiaText,
                      {
                        color: empresa.garantia
                          ? theme.textPrimary
                          : theme.textMuted,
                      },
                    ]}
                  >
                    {empresa.garantia || "Sin políticas registradas."}
                  </Text>
                )}
                <Text style={[styles.hint, { color: theme.textSecondary }]}>
                  Este texto se adjuntará automáticamente en los reportes y
                  documentos PDF.
                </Text>
              </SeccionEditable>

              <View style={{ height: 32 }} />
            </ScrollView>
          </KeyboardAvoidingView>
        )}

        <UbicacionPickerModal
          visible={ubicacion.mapaVisible}
          ubicacionActual={empresa.ubicacionUrl}
          guardando={ubicacion.guardandoUbicacion}
          onConfirmar={ubicacion.confirmarDesdeMapa}
          onCerrar={ubicacion.cerrarMapa}
        />
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 20, gap: 20 },
  loading: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  loadingText: { fontSize: 13 },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
  },
  errorText: { flex: 1, fontSize: 12, color: "#DC2626", fontWeight: "500" },
  textarea: {
    fontSize: 13,
    lineHeight: 18,
    minHeight: 90,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  garantiaText: { fontSize: 13, lineHeight: 18 },
  hint: { fontSize: 11, marginTop: 4 },
});
