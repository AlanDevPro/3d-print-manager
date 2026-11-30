// src/features/admin/components/InicialesAvatar.tsx
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { useAdminColors } from "../constants";
import { iniciales } from "../utils/format";

export function InicialesAvatar({ nombre, uri, size = 44 }: { nombre: string; uri?: string | null; size?: number }) {
  const c = useAdminColors();
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 3 }} />;
  return (
    <View style={[s.box, { width: size, height: size, borderRadius: size / 3, backgroundColor: `${c.primary}22` }]}>
      <Text style={{ color: c.primary, fontWeight: "800", fontSize: size * 0.36 }}>{iniciales(nombre)}</Text>
    </View>
  );
}

const s = StyleSheet.create({ box: { alignItems: "center", justifyContent: "center" } });
