import { Stack } from "expo-router";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";

import { ChangePasswordModal } from "@/components/forms/ChangePasswordModal";
import { CardGroup } from "@/components/ui/CardGroup";
import { MenuItemRow } from "@/components/ui/MenuItemRow";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { Seccion } from "@/components/ui/Seccion";
import { AparienciaSection } from "@/features/auth/components/AparienciaSection";
import { AvatarActionSheet } from "@/features/auth/components/AvatarActionSheet";
import { DatosPersonalesSection } from "@/features/auth/components/DatosPersonalesSection";
import { PerfilHeaderCard } from "@/features/auth/components/PerfilHeaderCard";
import { useAvatarPerfil } from "@/features/auth/hooks/useAvatarPerfil";
import { useCambiarPassword } from "@/features/auth/hooks/useCambiarPassword";
import { useCerrarSesion } from "@/features/auth/hooks/useCerrarSesion";
import { useCuentaInfo } from "@/features/auth/hooks/useCuentaInfo";
import { usePerfilForm } from "@/features/auth/hooks/usePerfilForm";
import { useTheme } from "@/hooks/useTheme";

export default function CuentaScreen() {
  const { theme, isDark } = useTheme();

  const cuenta = useCuentaInfo();
  const avatar = useAvatarPerfil(cuenta);
  const perfil = usePerfilForm(cuenta);
  const password = useCambiarPassword();
  const sesion = useCerrarSesion();

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={[styles.root, { backgroundColor: theme.bgPrimary }]}>
        <View style={styles.headerWrapper}>
          <ScreenHeader
            titulo="Mi Cuenta"
            subtitulo="Perfil y preferencias"
            safeArea
          />
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            key={isDark ? "dark" : "light"}
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <PerfilHeaderCard
              nombre={cuenta.nombre || "Usuario"}
              email={cuenta.email || "Cargando correo..."}
              rol={cuenta.rol}
              avatarUri={avatar.avatarUri}
              procesandoAvatar={avatar.procesando}
              onPressAvatar={avatar.abrirSheet}
            />

            <DatosPersonalesSection
              nombre={perfil.nombre}
              telefono={perfil.telefono}
              email={cuenta.email}
              editing={perfil.editing}
              guardando={perfil.guardando}
              errores={perfil.errores}
              onChangeNombre={perfil.setNombre}
              onChangeTelefono={perfil.setTelefono}
              onEdit={perfil.iniciar}
              onSave={perfil.guardar}
              onCancel={perfil.cancelar}
            />

            <AparienciaSection />

            <Seccion titulo="Seguridad">
              <CardGroup>
                <MenuItemRow
                  icono="key-outline"
                  label="Cambiar Contraseña"
                  onPress={password.abrir}
                />
              </CardGroup>
            </Seccion>

            <Seccion titulo="Sesión y Privacidad">
              <CardGroup>
                <MenuItemRow
                  icono="log-out-outline"
                  label={
                    sesion.isSigningOut ? "Cerrando sesión..." : "Cerrar Sesión"
                  }
                  color={theme.danger}
                  loading={sesion.isSigningOut}
                  chevron={false}
                  onPress={sesion.handleCerrarSesion}
                />
              </CardGroup>
            </Seccion>
          </ScrollView>
        </KeyboardAvoidingView>

        <AvatarActionSheet
          visible={avatar.sheetVisible}
          tieneAvatar={avatar.tieneAvatar}
          onElegirGaleria={avatar.elegirGaleria}
          onTomarFoto={avatar.tomarFoto}
          onEliminar={avatar.eliminarFoto}
          onCerrar={avatar.cerrarSheet}
        />
      </View>

      <ChangePasswordModal
        visible={password.visible}
        onClose={password.cerrar}
        passActual={password.passActual}
        setPassActual={password.setPassActual}
        passNueva={password.passNueva}
        setPassNueva={password.setPassNueva}
        onSubmit={password.enviar}
      />
    </>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  headerWrapper: { paddingHorizontal: 16 },
  content: { padding: 16, gap: 20, paddingBottom: 40 },
});
