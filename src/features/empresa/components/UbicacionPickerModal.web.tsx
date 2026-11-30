import React, { useEffect, useMemo, useState } from "react";
import {
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

interface Props {
  visible: boolean;
  ubicacionActual?: string | null;
  guardando?: boolean;
  onConfirmar: (nuevaUbicacionUrl: string) => void | Promise<void>;
  onCerrar: () => void;
}

export function UbicacionPickerModal({
  visible,
  ubicacionActual,
  guardando = false,
  onConfirmar,
  onCerrar,
}: Props) {
  const [urlTexto, setUrlTexto] = useState(ubicacionActual ?? "");
  const [latTexto, setLatTexto] = useState("-19.0333");
  const [lngTexto, setLngTexto] = useState("-65.2627");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setUrlTexto(ubicacionActual ?? "");
      setErrorMsg(null);
    }
  }, [visible, ubicacionActual]);

  const latNum = Number(latTexto);
  const lngNum = Number(lngTexto);
  const coordsValidas =
    !Number.isNaN(latNum) &&
    !Number.isNaN(lngNum) &&
    latNum >= -90 &&
    latNum <= 90 &&
    lngNum >= -180 &&
    lngNum <= 180;

  const embedUrl = useMemo(() => {
    if (!coordsValidas) return null;
    return `https://maps.google.com/maps?q=${latNum},${lngNum}&z=16&output=embed`;
  }, [coordsValidas, latNum, lngNum]);

  const aplicarCoordenadasAUrl = () => {
    if (!coordsValidas) {
      setErrorMsg("Ingresa latitud y longitud válidas.");
      return;
    }
    setErrorMsg(null);
    setUrlTexto(`https://www.google.com/maps?q=${latNum},${lngNum}`);
  };

  const handleConfirmar = async () => {
    const finalUrl = urlTexto.trim();
    if (!finalUrl) {
      setErrorMsg("Ingresa o genera una URL de ubicación válida.");
      return;
    }
    setErrorMsg(null);
    await onConfirmar(finalUrl);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Ubicación del taller (Web)</Text>
            <TouchableOpacity onPress={onCerrar} disabled={guardando}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body}>
            <Text style={styles.label}>Enlace de Google Maps o ubicación</Text>
            <TextInput
              style={styles.input}
              value={urlTexto}
              onChangeText={setUrlTexto}
              placeholder="https://www.google.com/maps?q=-19.0333,-65.2627"
              placeholderTextColor="#9ca3af"
              autoCapitalize="none"
            />

            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.label}>Latitud</Text>
                <TextInput
                  style={styles.input}
                  value={latTexto}
                  onChangeText={setLatTexto}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Longitud</Text>
                <TextInput
                  style={styles.input}
                  value={lngTexto}
                  onChangeText={setLngTexto}
                  keyboardType="numeric"
                />
              </View>
            </View>

            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={aplicarCoordenadasAUrl}
            >
              <Text style={styles.secondaryBtnText}>
                Generar enlace desde coordenadas
              </Text>
            </TouchableOpacity>

            {embedUrl ? (
              <View style={styles.mapBox}>
                <iframe
                  src={embedUrl}
                  width="100%"
                  height="220"
                  style={{ border: 0, borderRadius: 8 }}
                  loading="lazy"
                  title="Mapa del taller"
                />
              </View>
            ) : null}

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onCerrar}
              disabled={guardando}
            >
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.confirmBtn, guardando && { opacity: 0.6 }]}
              onPress={handleConfirmar}
              disabled={guardando}
            >
              <Text style={styles.confirmText}>
                {guardando ? "Guardando..." : "Confirmar"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 600,
    maxHeight: "90%",
    backgroundColor: "#ffffff",
    borderRadius: 14,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  title: { fontSize: 16, fontWeight: "700", color: "#111827" },
  closeText: { fontSize: 16, color: "#6b7280", fontWeight: "700" },
  body: { padding: 18, gap: 12 },
  label: { fontSize: 13, fontWeight: "600", color: "#374151" },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: "#111827",
    backgroundColor: "#ffffff",
  },
  row: { flexDirection: "row", gap: 12 },
  col: { flex: 1, gap: 6 },
  secondaryBtn: {
    backgroundColor: "#f3f4f6",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: "center",
  },
  secondaryBtnText: { fontSize: 13, fontWeight: "600", color: "#1f2937" },
  mapBox: { width: "100%", height: 220, borderRadius: 8, overflow: "hidden" },
  errorText: { fontSize: 13, color: "#dc2626" },
  footer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d1d5db",
    backgroundColor: "#ffffff",
  },
  cancelText: { fontSize: 14, fontWeight: "600", color: "#374151" },
  confirmBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: "#2563eb",
  },
  confirmText: { fontSize: 14, fontWeight: "600", color: "#ffffff" },
});
