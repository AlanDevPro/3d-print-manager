// src/features/pedidos/components/modal/EstadoSelector.tsx
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { ESTADOS } from "../../constants";
import { EstadoPedido } from "../../types";

interface EstadoSelectorProps {
  theme: any;
  estadoActual: EstadoPedido;
}

export function EstadoSelector({ theme, estadoActual }: EstadoSelectorProps) {
  // Animación de pulso para el nodo activo actual
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();

    return () => animation.stop();
  }, [pulseAnim]);

  // Si el pedido está cancelado, podemos manejarlo visualmente de forma especial
  const esCancelado = estadoActual === "cancelado";

  const estadosLineales = ESTADOS.filter(
    (e) => (e.key as string) !== "cancelado",
  );

  const currentIndex = estadosLineales.findIndex((e) => e.key === estadoActual);

  return (
    <View style={styles.container}>
      <Text style={[styles.titulo, { color: theme.textSecondary }]}>
        Progreso del pedido
      </Text>

      {esCancelado ? (
        <View
          style={[
            styles.canceladoBanner,
            { backgroundColor: "#EF444415", borderColor: "#EF4444" },
          ]}
        >
          <Ionicons name="alert-circle" size={18} color="#EF4444" />
          <Text style={[styles.canceladoTexto, { color: "#EF4444" }]}>
            Este pedido ha sido cancelado
          </Text>
        </View>
      ) : (
        <View style={styles.stepperContainer}>
          {estadosLineales.map((config, index) => {
            const isCurrent = config.key === estadoActual;
            const isCompleted = currentIndex !== -1 && index < currentIndex;

            // Colores dinámicos según el estado del nodo
            let nodeBg = theme.bgSecondary;
            let nodeBorder = theme.border || "#ccc";
            let iconColor = theme.textSecondary;
            let textColor = theme.textSecondary;

            if (isCurrent) {
              nodeBg = config.color;
              nodeBorder = config.color;
              iconColor = "#FFFFFF";
              textColor = config.color;
            } else if (isCompleted) {
              nodeBg = config.color + "20"; // Tono suave transparente
              nodeBorder = config.color;
              iconColor = config.color;
              textColor = theme.textPrimary;
            }

            return (
              <React.Fragment key={config.key}>
                {/* Línea conectora entre nodos */}
                {index > 0 && (
                  <View
                    style={[
                      styles.connectorLine,
                      {
                        backgroundColor:
                          index <= currentIndex
                            ? config.color
                            : theme.border + "40",
                      },
                    ]}
                  />
                )}

                {/* Nodo de paso (Visual puro, sin interacción) */}
                <View style={styles.stepWrapper}>
                  {isCurrent ? (
                    <Animated.View
                      style={[
                        styles.nodeCircle,
                        {
                          backgroundColor: nodeBg,
                          borderColor: nodeBorder,
                          transform: [{ scale: pulseAnim }],
                        },
                        styles.nodeCurrentShadow,
                      ]}
                    >
                      <Ionicons
                        name={config.icono}
                        size={16}
                        color={iconColor}
                      />
                    </Animated.View>
                  ) : (
                    <View
                      style={[
                        styles.nodeCircle,
                        {
                          backgroundColor: nodeBg,
                          borderColor: nodeBorder,
                        },
                      ]}
                    >
                      <Ionicons
                        name={isCompleted ? "checkmark" : config.icono}
                        size={13}
                        color={iconColor}
                      />
                    </View>
                  )}

                  <Text
                    style={[
                      styles.stepLabel,
                      { color: textColor },
                      isCurrent && { fontWeight: "800" },
                    ]}
                    numberOfLines={1}
                  >
                    {config.label}
                  </Text>
                </View>
              </React.Fragment>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  titulo: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 4,
  },
  stepWrapper: {
    alignItems: "center",
    flex: 1,
    maxWidth: 75,
  },
  nodeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  nodeCurrentShadow: {
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  connectorLine: {
    flex: 1,
    height: 2.5,
    marginHorizontal: -8,
    marginBottom: 22, // Alineado verticalmente al centro de los círculos
    borderRadius: 1.5,
  },
  stepLabel: {
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
  },
  canceladoBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  canceladoTexto: {
    fontSize: 13,
    fontWeight: "700",
  },
});
