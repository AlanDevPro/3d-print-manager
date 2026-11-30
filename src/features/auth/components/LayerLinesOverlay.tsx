import React from "react";
import { StyleSheet, View } from "react-native";

export default function LayerLinesOverlay({ height }: { height: number }) {
  if (!height) return null;
  const spacing = 12;
  const count = Math.ceil(height / spacing);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: i * spacing,
            height: 1,
            backgroundColor: "#0F172A",
            opacity: i % 4 === 0 ? 0.05 : 0.02,
          }}
        />
      ))}
    </View>
  );
}