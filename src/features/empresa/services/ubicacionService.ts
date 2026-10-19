//src/features/empresa/services/ubicacionService.ts
import * as Location from "expo-location";
import type { Coordenadas } from "../types";

export async function obtenerUbicacionActual(): Promise<Coordenadas> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error(
      "Debes permitir el acceso a la ubicación para usar esta opción.",
    );
  }
  const pos = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });
  return { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
}

export async function buscarDireccion(
  consulta: string,
): Promise<Coordenadas | null> {
  const resultados = await Location.geocodeAsync(consulta);
  const primero = resultados[0];
  return primero
    ? { latitude: primero.latitude, longitude: primero.longitude }
    : null;
}
