import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet } from "react-native";

import type { SpinSpeed } from "../types/auth.types";
import FloatingPiece from "./FloatingPiece";

type PieceConfig = {
  icon: keyof typeof Ionicons.glyphMap;
  size: number;
  color: string;
  startX: number;
  startY: number;
  duration: number;
  delay: number;
  spin: SpinSpeed;
  bounce?: boolean;
};

const PIECES: PieceConfig[] = [
  { icon: "cube-outline", size: 36, color: "#00F2FE", startX: 20, startY: 80, duration: 2600, delay: 0, spin: "slow" },
  { icon: "prism-outline", size: 28, color: "#38BDF8", startX: 290, startY: 120, duration: 3200, delay: 300, spin: "slow" },
  { icon: "diamond-outline", size: 24, color: "#FBBF24", startX: 30, startY: 450, duration: 2400, delay: 200, spin: "fast" },
  { icon: "ellipse-outline", size: 22, color: "#F472B6", startX: 320, startY: 520, duration: 1500, delay: 100, spin: "none", bounce: true },
  { icon: "disc-outline", size: 18, color: "#A78BFA", startX: 60, startY: 210, duration: 1300, delay: 450, spin: "none", bounce: true },
  { icon: "hardware-chip-outline", size: 26, color: "#10B981", startX: 270, startY: 60, duration: 3600, delay: 150, spin: "slow" },
  { icon: "cube", size: 20, color: "#38BDF8", startX: 330, startY: 360, duration: 2200, delay: 350, spin: "slow" },
];

export default function AuthBackground({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LinearGradient
      colors={["#0B132B", "#1C2541", "#0B132B"]}
      style={styles.screen}
    >
      {PIECES.map((p) => (
        <FloatingPiece key={`${p.icon}-${p.startX}-${p.startY}`} {...p} />
      ))}
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
});