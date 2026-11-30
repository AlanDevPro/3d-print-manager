import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  LayoutAnimation,
  LayoutChangeEvent,
  Platform,
  StyleSheet,
  View,
} from "react-native";

import { CARD_BG, PRINT_ACCENT } from "../constants/authTheme";
import LayerLinesOverlay from "./LayerLinesOverlay";

type Props = {
  children: React.ReactNode;
  isRegister: boolean;
};

export default function PrintedCard({ children, isRegister }: Props) {
  const [measuredHeight, setMeasuredHeight] = useState(0);
  const printProgress = useRef(new Animated.Value(0)).current;
  const scanLine = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setMeasuredHeight(0);
    printProgress.setValue(0);
  }, [isRegister, printProgress]);

  const onMeasureLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0 && h !== measuredHeight) {
      if (Platform.OS === "android" || Platform.OS === "ios") {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setMeasuredHeight(h);
    }
  };

  useEffect(() => {
    if (measuredHeight <= 0) return;

    let scanLoop: Animated.CompositeAnimation | null = null;

    const printAnim = Animated.timing(printProgress, {
      toValue: 1,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });

    printAnim.start(({ finished }) => {
      if (!finished) return;
      scanLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(scanLine, {
            toValue: 1,
            duration: 2200,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(scanLine, {
            toValue: 0,
            duration: 2200,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );
      scanLoop.start();
    });

    return () => {
      printAnim.stop();
      scanLoop?.stop();
    };
  }, [measuredHeight, printProgress, scanLine]);

  const animatedHeight = printProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, measuredHeight || 1],
  });

  const scanTranslateY = scanLine.interpolate({
    inputRange: [0, 1],
    outputRange: [0, Math.max(measuredHeight - 4, 0)],
  });

  return (
    <View style={styles.printedCardOuter}>
      <View style={styles.printSkirt} pointerEvents="none" />

      <View style={styles.hiddenMeasurer} pointerEvents="none">
        <View onLayout={onMeasureLayout} style={styles.card}>
          {children}
        </View>
      </View>

      {measuredHeight > 0 && (
        <Animated.View
          style={{ height: animatedHeight, overflow: "hidden", width: "100%" }}
        >
          <View style={styles.card}>
            <LayerLinesOverlay height={measuredHeight} />
            {children}
            <Animated.View
              style={[
                styles.scanLine,
                { transform: [{ translateY: scanTranslateY }] },
              ]}
              pointerEvents="none"
            >
              <LinearGradient
                colors={["transparent", PRINT_ACCENT, "transparent"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.scanGradient}
              />
            </Animated.View>
          </View>
        </Animated.View>
      )}

      {measuredHeight > 0 && (
        <Animated.View
          style={[styles.printHeadLine, { top: animatedHeight }]}
          pointerEvents="none"
        />
      )}

      <View style={[styles.calibrationMark, styles.calibrationTopLeft]} pointerEvents="none" />
      <View style={[styles.calibrationMark, styles.calibrationTopRight]} pointerEvents="none" />
      <View style={[styles.calibrationMark, styles.calibrationBottomLeft]} pointerEvents="none" />
      <View style={[styles.calibrationMark, styles.calibrationBottomRight]} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  printedCardOuter: {
    width: "90%",
    maxWidth: 400,
    position: "relative",
  },
  printSkirt: {
    position: "absolute",
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: PRINT_ACCENT,
    opacity: 0.45,
    borderRadius: 28,
  },
  hiddenMeasurer: {
    position: "absolute",
    opacity: 0,
    zIndex: -1,
    width: "100%",
  },
  printHeadLine: {
    position: "absolute",
    left: -2,
    right: -2,
    height: 3,
    marginTop: -1.5,
    backgroundColor: PRINT_ACCENT,
    shadowColor: PRINT_ACCENT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 8,
    borderRadius: 2,
  },
  scanLine: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 12,
    justifyContent: "center",
    zIndex: 10,
  },
  scanGradient: {
    height: 3,
    width: "100%",
    opacity: 0.85,
    shadowColor: PRINT_ACCENT,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 6,
  },
  calibrationMark: {
    position: "absolute",
    width: 14,
    height: 14,
    borderColor: PRINT_ACCENT,
    opacity: 0.7,
  },
  calibrationTopLeft: { top: -12, left: -12, borderTopWidth: 2, borderLeftWidth: 2 },
  calibrationTopRight: { top: -12, right: -12, borderTopWidth: 2, borderRightWidth: 2 },
  calibrationBottomLeft: { bottom: -12, left: -12, borderBottomWidth: 2, borderLeftWidth: 2 },
  calibrationBottomRight: { bottom: -12, right: -12, borderBottomWidth: 2, borderRightWidth: 2 },
  card: {
    width: "100%",
    backgroundColor: CARD_BG,
    borderRadius: 22,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
    overflow: "hidden",
  },
});