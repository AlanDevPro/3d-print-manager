# Cotizador 3D

Aplicación móvil multiplataforma para la gestión operativa, cálculo de costos y cotización de servicios de impresión 3D. Permite a talleres y emprendimientos de manufactura aditiva calcular presupuestos precisos, controlar su inventario de filamentos, administrar impresoras y tarifas eléctricas, y gestionar comprobantes de pago desde un solo lugar.

---

## Características principales

- **Cálculo avanzado de cotizaciones 3D:** Estimación de costos basada en peso y tipo de filamento, tiempo de impresión, consumo eléctrico, amortización de maquinaria, costos indirectos del taller y márgenes de ganancia configurables.
- **Gestión de materiales, impresoras e inventario:** Administración de filamentos, perfiles de impresoras, tarifas energéticas y control de stock e insumos con seguimiento de movimientos.
- **Catálogo de productos:** Registro y reutilización de piezas o impresiones predefinidas para agilizar cotizaciones recurrentes.
- **Comprobantes y almacenamiento en la nube:** Carga, organización y respaldo de comprobantes de pago asociados a cotizaciones mediante Supabase Storage.
- **Perfil de empresa y parámetros operativos:** Configuración centralizada de datos del taller, ubicación y variables financieras globales.
- **Autenticación y experiencia adaptativa:** Inicio de sesión con Google y Supabase Auth, navegación por pestañas con rutas tipadas y soporte para tema claro/oscuro.

---

## Stack tecnológico

| Capa                    | Tecnologías                                                                             |
| :---------------------- | :-------------------------------------------------------------------------------------- |
| **Framework móvil**     | React Native, Expo (SDK 58), Expo Router (rutas tipadas)                                |
| **Lenguaje**            | TypeScript                                                                              |
| **Backend & BaaS**      | Supabase (PostgreSQL, Auth, Storage)                                                    |
| **Estado y contexto**   | React Context API & Custom Hooks modulares                                              |
| **Capacidades nativas** | `expo-location`, `expo-notifications`, `expo-image`, `expo-sharing`, `expo-web-browser` |
| **Calidad de código**   | ESLint, TypeScript (`strict` / type-checking)                                           |

---

## Arquitectura

El proyecto sigue una **arquitectura modular orientada a dominios (_Feature-Based Architecture_)** con separación clara entre enrutamiento, lógica de negocio y acceso a datos:

- **Capa de navegación (`app/`):** Gestiona exclusivamente rutas, layouts, grupos de autenticación y protección de sesiones mediante Expo Router.
- **Módulos de dominio (`src/features/`):** Cada área funcional (`cotizacion`, `materiales`, `inventario`, `comprobantes`, `catalogo`, `empresa`, `parametros`, `auth`) encapsula sus propios componentes, hooks, tipos, servicios y _mappers_ (transformación limpia entre el esquema de base de datos y los modelos de interfaz).
- **Capa de infraestructura (`src/services/`):** Clientes centralizados para autenticación, consultas a PostgreSQL y gestión de _buckets_ en Supabase Storage.

---

## Requisitos previos

- **Node.js** 18 o superior
- **npm** o **yarn**
- **Expo Go** instalado en Android/iOS (o entorno configurado para compilaciones con **EAS CLI**)
- Un proyecto activo en **Supabase** (con Auth, Database y Storage configurados)

---
