import React from "react";
import { View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";

type Props = { data: number[]; color: string; width?: number; height?: number };

export function Sparkline({ data, color, width = 56, height = 26 }: Props) {
  if (data.length < 2) return <View style={{ width, height }} />;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const rango = max - min || 1;

  const puntos = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / rango) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const ultimaY = height - ((data[data.length - 1] - min) / rango) * height;

  return (
    <Svg width={width} height={height}>
      <Polyline
        points={puntos}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={width - 1} cy={ultimaY} r={2.5} fill={color} />
    </Svg>
  );
}
