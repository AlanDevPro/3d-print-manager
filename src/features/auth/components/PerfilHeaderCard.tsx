import { useTheme } from "@/hooks/useTheme";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { RolUsuario } from "../types";
import { AvatarEditable } from "./AvatarEditable";
import { RoleBadge } from "./RoleBadge";

interface Props {
  nombre: string;
  email: string;
  rol: RolUsuario;
  avatarUri: string | null;
  procesandoAvatar: boolean;
  onPressAvatar: () => void;
}

export function PerfilHeaderCard({
  nombre,
  email,
  rol,
  avatarUri,
  procesandoAvatar,
  onPressAvatar,
}: Props) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.bgSurface, borderColor: theme.border },
      ]}
    >
      <AvatarEditable
        uri={avatarUri}
        nombre={nombre}
        procesando={procesandoAvatar}
        onPress={onPressAvatar}
      />

      <Text style={[styles.hint, { color: theme.textMuted }]}>
        {procesandoAvatar
          ? "Actualizando foto..."
          : "Toca la foto para cambiarla"}
      </Text>

      <Text
        style={[styles.nombre, { color: theme.textPrimary }]}
        numberOfLines={1}
      >
        {nombre}
      </Text>
      <Text
        style={[styles.email, { color: theme.textSecondary }]}
        numberOfLines={1}
      >
        {email}
      </Text>

      <RoleBadge rol={rol} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    borderWidth: 1,
  },
  hint: { fontSize: 11, marginTop: 8, marginBottom: 10 },
  nombre: { fontSize: 18, fontWeight: "700" },
  email: { fontSize: 13, marginTop: 2 },
});
