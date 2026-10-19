import type { Ionicons } from "@expo/vector-icons";

export interface RoleBadgeConfig {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  bg: string;
  text: string;
  border: string;
}

const ROLE_BADGES: Record<string, RoleBadgeConfig> = {
  admin: {
    label: "ADMINISTRADOR",
    icon: "shield-checkmark",
    bg: "#FEF2F2",
    text: "#DC2626",
    border: "#FECACA",
  },
  propietario: {
    label: "PROPIETARIO",
    icon: "ribbon",
    bg: "#FFFBEB",
    text: "#B45309",
    border: "#FDE68A",
  },
  empleado: {
    label: "EMPLEADO / OPERADOR",
    icon: "briefcase",
    bg: "#EFF6FF",
    text: "#2563EB",
    border: "#BFDBFE",
  },
  cliente: {
    label: "CLIENTE",
    icon: "person",
    bg: "#F0FDF4",
    text: "#16A34A",
    border: "#BBF7D0",
  },
};

export function getRoleBadgeConfig(rol?: string | null): RoleBadgeConfig {
  return (rol && ROLE_BADGES[rol]) || ROLE_BADGES.cliente;
}
