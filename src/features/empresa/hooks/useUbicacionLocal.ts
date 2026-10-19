//src/features/empresa/hooks/useUbicacionLocal.ts
import { useCallback, useState } from "react";
import { Alert } from "react-native";
import { obtenerUbicacionActual } from "../services/ubicacionService";
import type { Coordenadas, EmpresaCambios } from "../types";
import { construirUrlGoogleMaps } from "../utils/ubicacion";

export function useUbicacionLocal(
  guardar: (cambios: EmpresaCambios) => Promise<void>,
) {
  const [obteniendoGps, setObteniendoGps] = useState(false);
  const [guardandoUbicacion, setGuardandoUbicacion] = useState(false);
  const [mapaVisible, setMapaVisible] = useState(false);

  const persistir = useCallback(
    async (coords: Coordenadas): Promise<boolean> => {
      setGuardandoUbicacion(true);
      try {
        await guardar({ ubicacionUrl: construirUrlGoogleMaps(coords) });
        return true;
      } catch (err: any) {
        Alert.alert(
          "Error al guardar",
          err?.message ?? "No se pudo guardar la ubicación.",
        );
        return false;
      } finally {
        setGuardandoUbicacion(false);
      }
    },
    [guardar],
  );

  /** Opción "Me encuentro en el local": toma el GPS del dispositivo. */
  const usarUbicacionActual = useCallback(async () => {
    setObteniendoGps(true);
    try {
      const coords = await obtenerUbicacionActual();
      const ok = await persistir(coords);
      if (ok)
        Alert.alert(
          "Ubicación registrada",
          "Se guardó la ubicación exacta del local.",
        );
    } catch (err: any) {
      Alert.alert(
        "No se pudo obtener la ubicación",
        err?.message ?? "Intenta nuevamente.",
      );
    } finally {
      setObteniendoGps(false);
    }
  }, [persistir]);

  /** Opción "No me encuentro en el local": confirma el punto elegido en el mapa. */
  const confirmarDesdeMapa = useCallback(
    async (coords: Coordenadas) => {
      const ok = await persistir(coords);
      if (ok) setMapaVisible(false);
    },
    [persistir],
  );

  return {
    ocupado: obteniendoGps || guardandoUbicacion,
    guardandoUbicacion,
    mapaVisible,
    abrirMapa: () => setMapaVisible(true),
    cerrarMapa: () => setMapaVisible(false),
    usarUbicacionActual,
    confirmarDesdeMapa,
  };
}
