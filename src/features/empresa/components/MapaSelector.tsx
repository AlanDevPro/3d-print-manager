import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { StyleSheet } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
import type { Coordenadas } from "../types";
import { construirHtmlMapa } from "../utils/leafletHtml";

const WebViewNative = WebView as unknown as React.ComponentType<any>;

export type TipoCapa = "calle" | "satelite";

export interface MapaSelectorHandle {
  moverA: (coords: Coordenadas, zoom?: number) => void;
  cambiarCapa: (tipo: TipoCapa) => void;
  mostrarUsuario: (coords: Coordenadas) => void;
}

interface Props {
  centroInicial: Coordenadas;
  zoomInicial: number;
  marcadorInicial: Coordenadas | null;
  onSeleccion: (coords: Coordenadas) => void;
  onListo: () => void;
  onError: (mensaje: string) => void;
}

export const MapaSelector = forwardRef<MapaSelectorHandle, Props>(
  function MapaSelector(
    {
      centroInicial,
      zoomInicial,
      marcadorInicial,
      onSeleccion,
      onListo,
      onError,
    },
    ref,
  ) {
    const webRef = useRef<any>(null);

    // El HTML se genera una sola vez: los cambios posteriores se envían por inyección de JS
    const [html] = useState(() =>
      construirHtmlMapa({
        centro: centroInicial,
        zoom: zoomInicial,
        marcador: marcadorInicial,
      }),
    );

    const ejecutar = useCallback((js: string) => {
      webRef.current?.injectJavaScript(`${js}; true;`);
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        moverA: (c, zoom = 18) =>
          ejecutar(`window.__mover(${c.latitude}, ${c.longitude}, ${zoom})`),
        cambiarCapa: (tipo) =>
          ejecutar(`window.__capa(${JSON.stringify(tipo)})`),
        mostrarUsuario: (c) =>
          ejecutar(`window.__usuario(${c.latitude}, ${c.longitude})`),
      }),
      [ejecutar],
    );

    const handleMessage = (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data);
        switch (data.tipo) {
          case "listo":
            onListo();
            break;
          case "seleccion":
            onSeleccion({ latitude: data.latitude, longitude: data.longitude });
            break;
          case "error":
            onError(data.mensaje ?? "No se pudo cargar el mapa.");
            break;
        }
      } catch {
        // mensajes ajenos al mapa: se ignoran
      }
    };

    return (
      <WebViewNative
        ref={webRef}
        style={styles.web}
        originWhitelist={["*"]}
        source={{ html, baseUrl: "https://cotizador3d.app" }}
        onMessage={handleMessage}
        onError={() =>
          onError("No se pudo cargar el mapa. Revisa tu conexión.")
        }
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        androidLayerType="hardware"
        setBuiltInZoomControls={false}
        setDisplayZoomControls={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />
    );
  },
);

const styles = StyleSheet.create({
  web: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#e5e3df",
  },
});
