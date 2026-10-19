import { CardGroup } from "@/components/ui/CardGroup";
import { ItemDato } from "@/components/ui/ItemDato";
import { Seccion } from "@/components/ui/Seccion";
import { useTheme } from "@/hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { ErroresPerfil } from "../types";

interface Props {
  nombre: string;
  telefono: string;
  email: string;
  editing: boolean;
  guardando: boolean;
  errores: ErroresPerfil;
  onChangeNombre: (t: string) => void;
  onChangeTelefono: (t: string) => void;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}

export function DatosPersonalesSection({
  nombre,
  telefono,
  email,
  editing,
  guardando,
  errores,
  onChangeNombre,
  onChangeTelefono,
  onEdit,
  onSave,
  onCancel,
}: Props) {
  const { theme } = useTheme();

  const handleAction = () => {
    if (guardando) return;
    if (editing) onSave();
    else onEdit();
  };

  const divider = (
    <View style={[styles.divider, { backgroundColor: theme.borderLight }]} />
  );

  return (
    <Seccion
      titulo="Datos Personales"
      actionText={guardando ? "Guardando..." : editing ? "Guardar" : "Editar"}
      onActionPress={handleAction}
    >
      <CardGroup>
        <ItemDato
          icono="person-outline"
          label="Nombre Completo"
          valor={nombre}
          editable={editing}
          onChangeText={onChangeNombre}
        />
        {!!errores.nombre && (
          <Text style={[styles.error, { color: theme.danger }]}>
            {errores.nombre}
          </Text>
        )}

        {divider}

        <ItemDato
          icono="mail-outline"
          label="Correo Electrónico"
          valor={email}
          editable={false}
        />

        {divider}

        <ItemDato
          icono="call-outline"
          label="Teléfono / WhatsApp"
          valor={telefono}
          editable={editing}
          onChangeText={onChangeTelefono}
          keyboardType="phone-pad"
        />
        {!!errores.telefono && (
          <Text style={[styles.error, { color: theme.danger }]}>
            {errores.telefono}
          </Text>
        )}

        {editing && (
          <>
            {divider}
            <TouchableOpacity
              onPress={onCancel}
              disabled={guardando}
              style={styles.cancelRow}
              accessibilityRole="button"
            >
              <Ionicons
                name="close-circle-outline"
                size={18}
                color={theme.textSecondary}
              />
              <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                Cancelar edición
              </Text>
            </TouchableOpacity>
          </>
        )}
      </CardGroup>
    </Seccion>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, marginLeft: 44 },
  error: { fontSize: 12, marginLeft: 44, marginBottom: 8, marginTop: -4 },
  cancelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
  },
  cancelText: { fontSize: 13, fontWeight: "600" },
});
