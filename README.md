cotizador-3d/
├── app/ # SOLO rutas (Expo Router) - Presentación/Navegación
│ ├── (auth)/ # Grupo de rutas de autenticación
│ │ ├── login.tsx
│ │ └── \_layout.tsx
│ ├── (tabs)/ # Tab Navigation principal
│ │ ├── index.tsx # Dashboard / Home
│ │ ├── cotizar.tsx # Cotización de impresiones 3D
│ │ ├── comprobantes.tsx # Subida y gestión de comprobantes
│ │ ├── materiales.tsx # Configuración de materiales e impresoras
│ │ └── \_layout.tsx
│ └── \_layout.tsx # Layout raíz (Providers globales, Auth Guard, Theme)
│
├── src/ # TODA la lógica de negocio, dominio y presentación
│ ├── assets/ # Imágenes, fuentes, íconos locales
│ ├── components/ # Componentes UI reutilizables de UI genérica
│ │ ├── ui/ # Botones, inputs, cards, modales genéricos
│ │ └── forms/ # Form Controls compartidos entre características
│ │
│ ├── config/ # Configuración global de la app
│ │ ├── env.ts # Variables de entorno tipadas
│ │ └── constants.ts
│ │
│ ├── constants/ # Constantes estáticas (colores, dimensiones, roles)
│ │
│ ├── context/ # Contextos globales de la aplicación
│ │ ├── AppDataProvider.tsx # Provider principal que envuelve la app post-login
│ │ ├── AuthContext.tsx # Manejo de sesión de usuario y Supabase Auth
│ │ ├── ThemeContext.tsx # Manejo de modo claro/oscuro
│ │ ├── ConfiguracionTallerContext.tsx # Contexto para parámetros globales de taller
│ │ └── EmpresaContext.tsx # Contexto de la información/perfil de la empresa
│ │
│ ├── features/ # Lógica de negocio modularizada por dominio
│ │ ├── auth/
│ │ │ ├── hooks/
│ │ │ ├── services/ # googleAuth.ts, session.ts
│ │ │ └── types.ts
│ │ │
│ │ ├── cotizacion/
│ │ │ ├── components/ # UI específica de cotizaciones (Calculadora, Resumen)
│ │ │ ├── hooks/
│ │ │ ├── services/
│ │ │ ├── utils/ # Fórmulas matemáticas de cálculo de costos/tiempos
│ │ │ └── types.ts
│ │ │
│ │ ├── materiales/ # Filamentos, impresoras, tarifas energéticas
│ │ │ ├── components/
│ │ │ ├── hooks/
│ │ │ ├── services/
│ │ │ └── types.ts
│ │ │
│ │ ├── comprobantes/
│ │ │ ├── components/
│ │ │ ├── hooks/
│ │ │ ├── services/ # Gestor de buckets/Storage en Supabase
│ │ │ └── types.ts
│ │ │
│ │ ├── empresa/ # Módulo de información y datos de la Empresa/Taller
│ │ │ ├── components/
│ │ │ ├── hooks/
│ │ │ ├── mappers/ # Mapeo entre modelo Supabase DB y modelo UI
│ │ │ │ └── empresaMapper.ts
│ │ │ ├── services/ # Operaciones SELECT / UPSERT en Supabase
│ │ │ │ └── empresaService.ts
│ │ │ └── types.ts # EmpresaInfo (contrato de interfaz para UI)
│ │ │
│ │ ├── parametros/ # Parámetros operativos y costos indirectos de taller
│ │ │ ├── components/
│ │ │ ├── hooks/
│ │ │ ├── mappers/
│ │ │ ├── services/
│ │ │ └── types.ts
│ │ │
│ │ ├── catalogo/ # Catálogo de productos/impresiones predefinidas
│ │ │ ├── components/
│ │ │ ├── hooks/
│ │ │ ├── mappers/ # Mapeador de DB <-> UI para productos del catálogo
│ │ │ ├── services/ # Consultas y mutaciones de catálogo
│ │ │ └── types.ts
│ │ │
│ │ └── inventario/ # Gestión y control de stock de filamentos/insumos
│ │ ├── components/
│ │ ├── hooks/
│ │ ├── mappers/ # Mapeador de DB <-> UI para stock e insumos
│ │ ├── services/ # Gestión de stock y movimientos
│ │ └── types.ts
│ │
│ ├── hooks/ # Hooks personalizados globales utilitarios (e.g. useAuth)
│ │
│ ├── services/ # Clientes base de servicios externos
│ │ └── supabase/
│ │ ├── client.ts # Inicialización y configuración del cliente Supabase
│ │ ├── auth.ts # Métodos transversales de auth
│ │ ├── storage.ts # Helper genérico de buckets/archivos
│ │ └── database.ts # Cliente base o helpers genéricos de BD
│ │
│ ├── theme/ # Design tokens, paleta de colores, tipografía global
│ ├── types/ # Tipos TypeScript compartidos o globales
│ │ └── database.ts # Tipos crudos autogenerados de Supabase (Schema DB)
│ │
│ └── utils/ # Helpers globales (formato de moneda, fechas, sanitizadores)
│
├── scripts/ # Scripts de automatización / generación de tipos
├── app.json
├── eslint.config.js
├── package.json
├── tsconfig.json
├── AGENTS.md
├── CLAUDE.md
└── README.md
