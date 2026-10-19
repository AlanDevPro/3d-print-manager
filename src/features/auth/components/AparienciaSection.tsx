import { CardGroup } from "@/components/ui/CardGroup";
import { Seccion } from "@/components/ui/Seccion";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Switch, Text, View } from "react-native";

export function AparienciaSection() {
  const { theme, isDark, mode, setThemeMode } = useTheme();

  return (
    <Seccion titulo="Apariencia">
      <CardGroup>
        <View style={styles.row}>
          <View style={styles.left}>
            <Ionicons
              name={isDark ? "moon-outline" : "sunny-outline"}
              size={20}
              color={theme.textPrimary}
            />
            <View>
              <Text style={[styles.label, { color: theme.textPrimary }]}>
                Modo Oscuro
              </Text>
              {mode === "system" && (
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  (Sincronizado con el sistema)
                </Text>
              )}
            </View>
          </View>
          <Switch
            value={isDark}
            onValueChange={(value) => setThemeMode(value ? "dark" : "light")}
            trackColor={{ false: theme.border, true: theme.primary }}
            thumbColor={theme.bgSurface}
            ios_backgroundColor={theme.border}
          />
        </View>
      </CardGroup>
    </Seccion>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  left: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontSize: 14, fontWeight: "500" },
  sub: { fontSize: 11, marginTop: 2 },
});
