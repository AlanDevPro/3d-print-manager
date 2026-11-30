import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

import type { SpinSpeed } from "../types/auth.types";

type Props = {
  icon: keyof typeof Ionicons.glyphMap;
  size: number;
  color: string;
  startX: number;
  startY: number;
  duration: number;
  delay: number;
  spin?: SpinSpeed;
  bounce?: boolean;
};

export default function FloatingPiece({
  icon,
  size,
  color,
  startX,
  startY,
  duration,
  delay,
  spin = "slow",
  bounce = false,
}: Props) {
  const translateY = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loops: Animated.CompositeAnimation[] = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(translateY, {
            toValue: bounce ? -24 : -16,
            duration: bounce ? duration * 0.55 : duration,
            delay,
            easing: bounce ? Easing.out(Easing.quad) : Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: 0,
            duration: bounce ? duration * 0.75 : duration,
            easing: bounce ? Easing.bounce : Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ),
    ];

    if (spin !== "none") {
      loops.push(
        Animated.loop(
          Animated.timing(rotate, {
            toValue: 1,
            duration: spin === "fast" ? duration * 1.5 : duration * 4,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ),
      );
    }

    if (bounce) {
      loops.push(
        Animated.loop(
          Animated.sequence([
            Animated.timing(scale, {
              toValue: 0.85,
              duration: duration * 0.55,
              delay,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
            Animated.timing(scale, {
              toValue: 1,
              duration: duration * 0.35,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
        ),
      );
    }

    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [translateY, rotate, scale, duration, delay, spin, bounce]);

  const spinInterp = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: startX,
        top: startY,
        opacity: 0.4,
        transform: [{ translateY }, { rotate: spinInterp }, { scale }],
      }}
    >
      <Ionicons name={icon} size={size} color={color} />
    </Animated.View>
  );
}