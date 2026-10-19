//src/features/empresa/utils/ubicacion.ts
import type { Coordenadas } from "../types";

export const COORDENADAS_SUCRE: Coordenadas = {
  latitude: -19.0333,
  longitude: -65.2627,
};

/** https://www.google.com/maps/search/?api=1&query=-19.0505963,-65.2457787 */
export function construirUrlGoogleMaps({
  latitude,
  longitude,
}: Coordenadas): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitude.toFixed(7)},${longitude.toFixed(7)}`;
}

export function extraerCoordenadas(url?: string | null): Coordenadas | null {
  if (!url) return null;
  const match =
    url.match(/query=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/) ??
    url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (!match) return null;

  const latitude = parseFloat(match[1]);
  const longitude = parseFloat(match[2]);
  const valido =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180;

  return valido ? { latitude, longitude } : null;
}

export function formatearCoordenadas({
  latitude,
  longitude,
}: Coordenadas): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}
