import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { PRINT_ACCENT } from "../constants/authTheme";
import { useAuthForm } from "../hooks/useAuthForm";
import AuthBackground from "./AuthBackground";
import FormField from "./FormField";
import GoogleColorIcon from "./GoogleColorIcon";
import PrintedCard from "./PrintedCard";

export default function AuthScreen() {
  const {
    isRegister,
    values,
    errors,
    infoMessage,
    loading,
    showPassword,
    showConfirmPassword,
    setField,
    toggleMode,
    submit,
    googleLogin,
    toggleShowPassword,
    toggleShowConfirmPassword,
  } = useAuthForm();

  return (
    <AuthBackground>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <PrintedCard isRegister={isRegister}>
            <View style={styles.headerRow}>
              <Ionicons
                name="cube"
                size={26}
                color={PRINT_ACCENT}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.title}>Cotizador 3D</Text>
            </View>
            <Text style={styles.subtitle}>
              {isRegister
                ? "Crea tu cuenta para empezar a cotizar"
                : "Inicia sesión para continuar"}
            </Text>

            {infoMessage && (
              <View style={styles.infoBanner}>
                <Ionicons name="mail-outline" size={16} color="#0369A1" />
                <Text style={styles.infoText}>{infoMessage}</Text>
              </View>
            )}

            {errors.general && (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color="#B91C1C" />
                <Text style={styles.errorBannerText}>{errors.general}</Text>
              </View>
            )}

            <View style={styles.form}>
              {isRegister && (
                <FormField
                  icon="person-outline"
                  placeholder="Nombre completo"
                  value={values.nombreCompleto}
                  onChangeText={setField("nombreCompleto")}
                  error={errors.nombreCompleto}
                  autoCapitalize="words"
                />
              )}

              {isRegister && (
                <FormField
                  icon="call-outline"
                  placeholder="Teléfono"
                  value={values.telefono}
                  onChangeText={setField("telefono")}
                  error={errors.telefono}
                  keyboardType="phone-pad"
                />
              )}

              <FormField
                icon="mail-outline"
                placeholder="Correo electrónico"
                value={values.email}
                onChangeText={setField("email")}
                error={errors.email}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <FormField
                icon="lock-closed-outline"
                placeholder="Contraseña"
                value={values.password}
                onChangeText={setField("password")}
                error={errors.password}
                secureTextEntry={!showPassword}
                rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                onRightIconPress={toggleShowPassword}
              />

              {isRegister && (
                <FormField
                  icon="lock-closed-outline"
                  placeholder="Confirmar contraseña"
                  value={values.confirmPassword}
                  onChangeText={setField("confirmPassword")}
                  error={errors.confirmPassword}
                  secureTextEntry={!showConfirmPassword}
                  rightIcon={
                    showConfirmPassword ? "eye-off-outline" : "eye-outline"
                  }
                  onRightIconPress={toggleShowConfirmPassword}
                />
              )}

              <TouchableOpacity
                style={[styles.primaryButton, loading && styles.disabledButton]}
                onPress={submit}
                disabled={loading}
                activeOpacity={0.88}
              >
                <LinearGradient
                  colors={[PRINT_ACCENT, "#0284C7"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.buttonGradient}
                >
                  <Ionicons
                    name="hardware-chip-outline"
                    size={18}
                    color="#FFFFFF"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.buttonText}>
                    {loading
                      ? "Procesando..."
                      : isRegister
                        ? "Registrarse"
                        : "Iniciar Sesión"}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            <View style={styles.dividerContainer}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>O</Text>
              <View style={styles.divider} />
            </View>

            <TouchableOpacity
              style={[styles.googleButton, loading && styles.disabledButton]}
              onPress={googleLogin}
              disabled={loading}
              activeOpacity={0.88}
            >
              <LinearGradient
                colors={["#8B5CF6", "#6D28D9"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.buttonGradient}
              >
                <View style={styles.googleIconContainer}>
                  <GoogleColorIcon size={18} />
                </View>
                <Text style={styles.buttonText}>
                  {loading ? "Redirigiendo..." : "Continuar con Google"}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchButton}
              onPress={toggleMode}
              disabled={loading}
            >
              <Text style={styles.switchText}>
                {isRegister ? "¿Ya tienes cuenta? " : "¿No tienes cuenta? "}
                <Text style={styles.switchTextHighlight}>
                  {isRegister ? "Inicia sesión" : "Regístrate aquí"}
                </Text>
              </Text>
            </TouchableOpacity>
          </PrintedCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </AuthBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 24,
    paddingHorizontal: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 4,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 22,
    fontWeight: "500",
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#E0F2FE",
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  infoText: { flex: 1, color: "#0369A1", fontSize: 13, fontWeight: "500" },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEE2E2",
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    color: "#B91C1C",
    fontSize: 13,
    fontWeight: "500",
  },
  form: { width: "100%" },
  primaryButton: {
    marginTop: 8,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: PRINT_ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledButton: {
    opacity: 0.65,
  },
  buttonGradient: {
    flexDirection: "row",
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
    letterSpacing: 0.2,
  },
  dividerContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 16,
  },
  divider: { flex: 1, height: 1, backgroundColor: "#E2E8F0" },
  dividerText: {
    marginHorizontal: 12,
    color: "#94A3B8",
    fontSize: 13,
    fontWeight: "600",
  },
  googleButton: {
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#8B5CF6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  googleIconContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    width: 26,
    height: 26,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  switchButton: { marginTop: 18, alignItems: "center" },
  switchText: { color: "#64748B", fontSize: 14, fontWeight: "500" },
  switchTextHighlight: { color: "#0284C7", fontWeight: "700" },
});
