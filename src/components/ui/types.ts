import type { Ionicons } from "@expo/vector-icons";

export type IconName = keyof typeof Ionicons.glyphMap;

export interface AppTheme {
  primary: string;
  bgPrimary: string;
  bgSecondary: string;
  bgSurface?: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  [key: string]: any;
}
