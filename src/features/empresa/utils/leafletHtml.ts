// src/features/empresa/utils/leafletHtml.ts
import type { Coordenadas } from "../types";

export interface OpcionesMapaLeaflet {
  centro: Coordenadas;
  zoom?: number;
  marcador?: Coordenadas | null;
  tituloMarcador?: string;
}

export function construirHtmlMapa({
  centro,
  zoom = 16,
  marcador,
  tituloMarcador = "Ubicación del taller",
}: OpcionesMapaLeaflet): string {
  const latSafe = Number.isFinite(centro?.latitude)
    ? centro.latitude
    : -19.0478;
  const lngSafe = Number.isFinite(centro?.longitude)
    ? centro.longitude
    : -65.2596;
  const markerLat =
    marcador && Number.isFinite(marcador.latitude)
      ? marcador.latitude
      : latSafe;
  const markerLng =
    marcador && Number.isFinite(marcador.longitude)
      ? marcador.longitude
      : lngSafe;
  const zoomSafe = Number.isFinite(zoom) ? zoom : 16;
  const tituloEscapado = JSON.stringify(tituloMarcador);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      background: #e5e3df;
    }
    .leaflet-control-attribution {
      font-size: 9px;
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    (function () {
      var initialLat = ${latSafe};
      var initialLng = ${lngSafe};
      var markerLat = ${markerLat};
      var markerLng = ${markerLng};
      var initialZoom = ${zoomSafe};

      function postToRN(payload) {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(JSON.stringify(payload));
        }
      }

      try {
        var map = L.map("map", {
          center: [initialLat, initialLng],
          zoom: initialZoom,
          zoomControl: true
        });

        L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
          maxZoom: 19,
          attribution: "&copy; OpenStreetMap &copy; CARTO"
        }).addTo(map);

        var marker = L.marker([markerLat, markerLng], { draggable: true }).addTo(map);
        marker.bindPopup(${tituloEscapado});

        marker.on("dragend", function (e) {
          var pos = e.target.getLatLng();
          postToRN({
            tipo: "seleccion",
            latitude: Number(pos.lat.toFixed(6)),
            longitude: Number(pos.lng.toFixed(6))
          });
        });

        map.on("click", function (e) {
          marker.setLatLng(e.latlng);
          postToRN({
            tipo: "seleccion",
            latitude: Number(e.latlng.lat.toFixed(6)),
            longitude: Number(e.latlng.lng.toFixed(6))
          });
        });

        window.__mover = function (lat, lng, newZoom) {
          if (typeof lat === "number" && typeof lng === "number") {
            map.setView([lat, lng], typeof newZoom === "number" ? newZoom : map.getZoom());
            marker.setLatLng([lat, lng]);
          }
        };

        window.__capa = function (tipo) {
          if (tipo === "satelite") {
            postToRN({ tipo: "capa_cambiada", capa: "satelite" });
          } else {
            postToRN({ tipo: "capa_cambiada", capa: "calle" });
          }
        };

        window.__usuario = function (lat, lng) {
          if (typeof lat === "number" && typeof lng === "number") {
            L.circleMarker([lat, lng], {
              radius: 7,
              color: "#ffffff",
              weight: 2,
              fillColor: "#2563eb",
              fillOpacity: 1
            }).addTo(map);
          }
        };

        postToRN({ tipo: "listo" });
      } catch (err) {
        postToRN({ tipo: "error", mensaje: String(err && err.message ? err.message : err) });
      }
    })();
  </script>
</body>
</html>`;
}
