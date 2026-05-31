# NexoData

**Plataforma de inteligencia de datos para consultar, consolidar y analizar información de personas desde múltiples fuentes.**

NexoData centraliza registros dispersos en distintas fuentes (archivos XLSX, CSV, TXT) en un repositorio unificado, identificable por RUT chileno. Ofrece búsqueda full-text, trazabilidad de auditoría y exportación de reportes, con control de acceso por roles.

---

## Índice

- [Características](#características)
- [Tech Stack](#tech-stack)
- [Arquitectura](#arquitectura)
- [Esquema de Base de Datos](#esquema-de-base-de-datos)
- [API REST](#api-rest)
- [Módulos Principales](#módulos-principales)
- [Variables de Entorno](#variables-de-entorno)
- [Instalación y Desarrollo](#instalación-y-desarrollo)
- [Scripts Disponibles](#scripts-disponibles)
- [Roles y Permisos](#roles-y-permisos)
- [Flujo de Ingesta de Datos](#flujo-de-ingesta-de-datos)
- [Auditoría y Trazabilidad](#auditoría-y-trazabilidad)
- [Estructura de Archivos](#estructura-de-archivos)

---

## Características

### Búsqueda de Personas
- **Búsqueda por RUT**: Normalización automática y matching exacto.
- **Búsqueda por nombre**: Full-text search en español con soporte de similitud trigrama (PostgreSQL).
- Resultados paginados (hasta 50 por página).
- Vista consolidada de todas las fuentes asociadas a una persona.

### Ingesta y Procesamiento de Archivos
- Soporte de formatos: **XLSX**, **CSV**, **TXT**.
- Previsualización de columnas y filas de muestra antes de procesar.
- Mapeo dinámico de columnas a campos del sistema.
- Validación de RUT con algoritmo de dígito verificador.
- Procesamiento en lotes de 100 filas.
- Historial de versiones por fuente de datos.
- Log de errores por fila con detalle de fallo.

### Gestión de Fuentes de Datos (Admin)
- Crear, editar y deshabilitar fuentes.
- Versionado automático de uploads.
- Metadatos de archivo: nombre, tipo, tamaño, cantidad de filas.

### Reportes
- Descarga de perfil completo en formato JSON.
- Incluye todos los registros y metadatos de fuente.

### Administración de Usuarios
- Flujo de **aprobación/rechazo** de nuevos usuarios.
- Listado de usuarios activos con roles.
- Gestión de perfiles.

### Auditoría y Cumplimiento
- Log inmutable de todas las acciones (búsqueda, descarga, login, upload, etc.).
- Captura: `user_id`, `email`, `acción`, IP, user-agent.
- Panel de actividad reciente en el dashboard.

---

## Tech Stack

| Capa | Tecnología | Versión |
|---|---|---|
| Framework | Next.js (App Router) | 15.3.1 |
| UI | React + TypeScript | 19.0.0 / 5.x |
| Estilos | Tailwind CSS | 3.4.1 |
| Base de datos | Supabase (PostgreSQL) | 2.49.4 |
| Auth | Supabase Auth (SSR) | 0.6.1 |
| Parsing Excel | XLSX | 0.18.5 |
| Parsing CSV | PapaParse | 5.4.1 |
| Exportar PDF | jsPDF + autotable | 2.5.2 |
| Búsqueda cliente | Fuse.js | 7.1.0 |
| Fechas | date-fns | 4.1.0 |
| Clases condicionales | clsx + tailwind-merge | — |

---

## Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                      Next.js App Router                      │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐ │
│  │  (dashboard) │  │   (admin)    │  │    auth/           │ │
│  │  /dashboard  │  │  /admin/*    │  │    /login          │ │
│  │  /search     │  │  /users      │  │    /signout        │ │
│  │  /persons    │  │  /audit      │  └────────────────────┘ │
│  │  /profile    │  │  /sources    │                         │
│  └──────────────┘  └──────────────┘                         │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                    API Routes (/api)                   │  │
│  │  /search  /upload  /reports  /persons  /sources       │  │
│  └───────────────────────────────────────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐ │
│  │  services/   │  │    lib/      │  │    types/          │ │
│  │  search.ts   │  │  supabase/   │  │    index.ts        │ │
│  │  persons.ts  │  │  audit.ts    │  └────────────────────┘ │
│  │  ingestion.ts│  │  utils.ts    │                         │
│  └──────────────┘  └──────────────┘                         │
└─────────────────────────────────────────────────────────────┘
                            │
                   ┌────────▼────────┐
                   │    Supabase     │
                   │  (PostgreSQL)   │
                   │  Auth / Storage │
                   └─────────────────┘
```

**Flujo de autenticación:** El middleware de Next.js intercepta cada request, verifica la sesión en cookies Supabase y redirige a `/auth/login` si no hay sesión activa. Las rutas admin verifican el rol del usuario en la tabla `profiles`.

---

## Esquema de Base de Datos

### Tablas principales

#### `profiles`
Extiende `auth.users` de Supabase con datos de aplicación.

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | uuid (PK) | Referencia a `auth.users.id` |
| `email` | text | Correo del usuario |
| `full_name` | text | Nombre completo |
| `role` | text | `'admin'` o `'analyst'` |
| `is_active` | boolean | Aprobado por admin |
| `created_at` | timestamptz | Fecha de registro |

#### `data_sources`
Fuentes lógicas de datos (ej: "Padrón Electoral 2024").

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | uuid (PK) | Identificador |
| `name` | text | Nombre de la fuente |
| `description` | text | Descripción opcional |
| `status` | text | `active` / `inactive` / `deleted` |
| `created_by` | uuid | Usuario que la creó |

#### `source_versions`
Historial de archivos subidos por fuente.

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | uuid (PK) | Identificador |
| `source_id` | uuid (FK) | Fuente asociada |
| `version_number` | int | Auto-incremental |
| `file_name` | text | Nombre del archivo original |
| `file_type` | text | `xlsx` / `csv` / `txt` |
| `file_size` | bigint | Tamaño en bytes |
| `row_count` | int | Filas procesadas |
| `uploaded_by` | uuid | Admin que realizó el upload |

#### `persons`
Registro maestro de personas deduplicadas por RUT.

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | uuid (PK) | Identificador interno |
| `rut_normalized` | text (UNIQUE) | RUT sin formato (12345678K) |
| `rut_formatted` | text | RUT con formato (12.345.678-K) |
| `first_name` | text | Primer nombre |
| `last_name` | text | Apellido |
| `full_name` | text | Nombre completo |
| `is_active` | boolean | Persona activa en el sistema |
| `search_vector` | tsvector | Vector FTS (español) |

#### `person_records`
Registros individuales por fuente (pueden haber múltiples por persona).

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | uuid (PK) | Identificador |
| `person_id` | uuid (FK) | Persona asociada |
| `source_id` | uuid (FK) | Fuente de origen |
| `version_id` | uuid (FK) | Versión del archivo |
| `email` | text | Correo electrónico |
| `phone` | text | Teléfono |
| `address` | text | Dirección |
| `municipality` | text | Municipio/comuna |
| `region` | text | Región |
| `birth_date` | date | Fecha de nacimiento |
| `gender` | text | Género |
| `nationality` | text | Nacionalidad |
| `occupation` | text | Ocupación |
| `raw_data` | jsonb | Datos originales completos |

#### `audit_logs`
Log inmutable de todas las acciones en el sistema.

| Columna | Tipo | Descripción |
|---|---|---|
| `id` | uuid (PK) | Identificador |
| `user_id` | uuid | Usuario que realizó la acción |
| `user_email` | text | Email (desnormalizado) |
| `action` | text | Tipo de acción |
| `entity_type` | text | Tipo de entidad afectada |
| `entity_id` | text | ID de la entidad |
| `details` | jsonb | Metadatos adicionales |
| `ip_address` | text | IP del cliente |
| `user_agent` | text | Navegador/cliente |
| `created_at` | timestamptz | Timestamp de la acción |

### Funciones SQL importantes

```sql
-- Normaliza un RUT removiendo puntos y espacios
SELECT normalize_rut('12.345.678-K'); -- → '12345678K'

-- Formatea un RUT normalizado para display
SELECT format_rut('12345678K'); -- → '12.345.678-K'

-- Obtiene el siguiente número de versión para una fuente
SELECT next_source_version(source_id);
```

### Índices de búsqueda

```sql
-- Full-text search en español sobre persons
CREATE INDEX idx_persons_search_vector ON persons USING GIN(search_vector);

-- Similitud trigrama para búsqueda parcial de nombres
CREATE INDEX idx_persons_full_name_trgm ON persons USING GIN(full_name gin_trgm_ops);
```

---

## API REST

Todas las rutas requieren sesión activa (cookie Supabase). Las marcadas con `[Admin]` requieren `role = 'admin'`.

### Búsqueda

```http
GET /api/search?q={termino}&page=1&pageSize=20
```

**Parámetros:**
- `q`: Nombre o RUT a buscar (detectado automáticamente)
- `page`: Página (default: 1)
- `pageSize`: Resultados por página (max: 50, default: 20)

**Respuesta:**
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "id": "uuid",
        "rut_formatted": "12.345.678-K",
        "full_name": "Juan Pérez García",
        "source_count": 3,
        "last_seen": "2024-01-15T10:30:00Z"
      }
    ],
    "total": 42,
    "page": 1,
    "pageSize": 20
  }
}
```

### Persona por ID

```http
GET /api/persons/{id}
```

Retorna el perfil completo con todos los registros de fuentes asociadas.

### Upload de Archivos `[Admin]`

```http
POST /api/upload
Content-Type: multipart/form-data
```

**Previsualización:**
```
action=preview
file={archivo}
```

**Procesamiento:**
```
action=process
file={archivo}
sourceId={uuid}
mapping={JSON con mapeo de columnas}
```

### Reportes

```http
GET /api/reports/{id}
```

Descarga el perfil completo de la persona en formato JSON.

### Fuentes de Datos

```http
GET  /api/sources          # Listar fuentes
POST /api/sources          # Crear fuente [Admin]
GET  /api/sources/{id}     # Obtener fuente
PUT  /api/sources/{id}     # Actualizar fuente [Admin]
```

### Registro de Usuarios

```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "usuario@empresa.cl",
  "password": "contraseña",
  "full_name": "Nombre Completo"
}
```

Los nuevos usuarios quedan en estado `is_active = false` hasta ser aprobados por un admin.

---

## Módulos Principales

### `services/search.ts`
Lógica de búsqueda centralizada:
- Detecta si el input es un RUT (`looksLikeRut()`) o un nombre.
- RUT: query exacta con RUT normalizado.
- Nombre: `to_tsvector('spanish', ...)` + similitud trigrama con threshold configurable.

### `services/persons.ts`
Recuperación de perfil de persona:
- Join entre `persons`, `person_records`, `data_sources` y `source_versions`.
- Ordenado por fecha de creación del registro (más reciente primero).

### `services/ingestion.ts`
Pipeline de ingesta de archivos:
1. Parsea el archivo según su extensión (XLSX/CSV/TXT).
2. Modo **preview**: retorna columnas detectadas + 5 filas de muestra.
3. Modo **process**:
   - Itera en lotes de 100 filas.
   - Valida RUT con checksum.
   - Normaliza campos del sistema con el mapeo recibido.
   - Upsert en `persons` por `rut_normalized`.
   - Insert en `person_records` con `raw_data` completo.
   - Registra errores por fila sin detener el proceso.

### `lib/utils.ts`
Utilidades críticas del sistema:

```typescript
// Manejo de RUT chileno
normalizeRut('12.345.678-K')   // → '12345678K'
formatRut('12345678K')          // → '12.345.678-K'
isValidRut('12345678-K')        // → true/false (valida dígito verificador)
looksLikeRut('12345678-9')      // → true (detección heurística)

// Wrappers de API
ok<T>(data: T): ApiSuccess<T>
err(message: string, status?: number): ApiError

// UI
cn(...classes)                  // tailwind-merge + clsx
formatDate(date)                // '15 enero 2024'
formatDateTime(date)            // '15 enero 2024, 10:30'
formatFileSize(bytes)           // '1.2 MB'
```

---

## Variables de Entorno

Copia `.env.example` a `.env.local` y completa los valores:

```env
# URL del proyecto Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co

# Clave pública (anon) de Supabase
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Clave de Service Role (solo servidor — NUNCA exponer en cliente)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# URL de la aplicación (para callbacks de auth)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Importante:** `SUPABASE_SERVICE_ROLE_KEY` tiene permisos de superusuario en la base de datos. Jamás debe exponerse al navegador ni incluirse en variables `NEXT_PUBLIC_*`.

---

## Instalación y Desarrollo

### Requisitos previos
- Node.js 20+
- npm 10+
- Cuenta en [Supabase](https://supabase.com) con un proyecto creado

### 1. Clonar y configurar

```bash
git clone https://github.com/Rzulantay/NexoData.git
cd NexoData
npm install
cp .env.example .env.local
# Editar .env.local con tus credenciales de Supabase
```

### 2. Configurar la base de datos

Ejecuta el schema SQL en el editor de Supabase:

```bash
# Desde el dashboard de Supabase → SQL Editor
# Carga y ejecuta: supabase/schema.sql
```

### 3. Iniciar en desarrollo

```bash
npm run dev
# → http://localhost:3000
```

### 4. Crear el primer usuario admin

1. Regístrate en `/auth/login` con tu email.
2. En Supabase → Table Editor → `profiles`, actualiza manualmente:
   - `role = 'admin'`
   - `is_active = true`
3. Ahora puedes aprobar otros usuarios desde el panel admin.

---

## Scripts Disponibles

```bash
npm run dev      # Servidor de desarrollo con hot-reload
npm run build    # Build de producción optimizado
npm start        # Servidor de producción (requiere build previo)
npm run lint     # Linter ESLint
```

---

## Roles y Permisos

| Acción | Analyst | Admin |
|---|:---:|:---:|
| Buscar personas | ✅ | ✅ |
| Ver perfil de persona | ✅ | ✅ |
| Descargar reporte | ✅ | ✅ |
| Editar perfil propio | ✅ | ✅ |
| Crear fuentes de datos | ❌ | ✅ |
| Subir archivos | ❌ | ✅ |
| Aprobar/rechazar usuarios | ❌ | ✅ |
| Ver logs de auditoría | ❌ | ✅ |
| Ver estadísticas del sistema | ❌ | ✅ |

---

## Flujo de Ingesta de Datos

```
┌─────────────┐     ┌───────────────┐     ┌──────────────────┐
│  Admin sube │────▶│  POST /upload │────▶│  Previsualización│
│  un archivo │     │ action=preview│     │  columnas + muestra│
└─────────────┘     └───────────────┘     └────────┬─────────┘
                                                    │
                                          Admin mapea columnas
                                                    │
                                          ┌─────────▼─────────┐
                                          │  POST /upload      │
                                          │  action=process    │
                                          │  + mapping JSON    │
                                          └─────────┬──────────┘
                                                    │
                              ┌─────────────────────▼──────────────────────┐
                              │            ingestion.ts pipeline            │
                              │  1. Parse archivo (XLSX/CSV/TXT)           │
                              │  2. Iterar filas en lotes de 100           │
                              │  3. Validar RUT (checksum)                 │
                              │  4. Normalizar campos                       │
                              │  5. UPSERT en persons (por rut_normalized) │
                              │  6. INSERT en person_records               │
                              │  7. Log de errores por fila                │
                              └────────────────────────────────────────────┘
```

---

## Auditoría y Trazabilidad

Cada acción significativa genera un registro inmutable en `audit_logs`:

| Acción | Trigger |
|---|---|
| `login` | Inicio de sesión exitoso |
| `logout` | Cierre de sesión |
| `search` | Búsqueda de persona |
| `view_profile` | Acceso al perfil de persona |
| `download_report` | Descarga de reporte |
| `upload_file` | Inicio de upload |
| `upload_complete` | Upload procesado exitosamente |
| `upload_error` | Error durante procesamiento |
| `create_source` | Nueva fuente de datos creada |
| `update_source` | Fuente de datos modificada |
| `approve_user` | Usuario aprobado por admin |
| `reject_user` | Usuario rechazado por admin |

Los logs incluyen IP del cliente y user-agent del navegador. La función `logAudit()` es fail-safe: nunca lanza excepciones para no interrumpir el flujo principal.

---

## Estructura de Archivos

```
NexoData/
├── app/
│   ├── (dashboard)/            # Rutas protegidas para usuarios
│   │   ├── dashboard/          # Panel principal con estadísticas
│   │   ├── search/             # Búsqueda de personas
│   │   ├── profile/            # Perfil del usuario
│   │   ├── persons/[id]/       # Detalle de persona
│   │   └── layout.tsx          # Layout con sidebar y topbar
│   ├── (admin)/                # Rutas protegidas para admins
│   │   └── admin/
│   │       ├── users/          # Gestión de usuarios
│   │       ├── audit/          # Logs de auditoría
│   │       ├── sources/        # Fuentes de datos
│   │       ├── stats/          # Estadísticas del sistema
│   │       └── [id]/upload/    # Wizard de carga de archivos
│   ├── auth/
│   │   ├── login/              # Login y registro
│   │   └── signout/            # Handler de logout
│   ├── api/                    # Endpoints REST
│   └── layout.tsx              # Layout raíz
├── components/
│   ├── admin/                  # Componentes de administración
│   ├── auth/                   # Formularios de autenticación
│   ├── layout/                 # Sidebar, TopBar, UserMenu
│   ├── persons/                # Lista y tarjetas de personas
│   ├── profile/                # Formulario de perfil
│   ├── reports/                # Botón de descarga
│   ├── search/                 # SearchBar
│   ├── sources/                # Gestión de fuentes
│   ├── ui/                     # Componentes genéricos
│   └── audit/                  # Actividad reciente
├── services/
│   ├── search.ts               # Lógica de búsqueda
│   ├── persons.ts              # Recuperación de perfiles
│   └── ingestion.ts            # Pipeline de ingesta
├── lib/
│   ├── utils.ts                # RUT, fechas, helpers
│   ├── audit.ts                # Logger de auditoría
│   └── supabase/               # Clientes Supabase (server/client/admin)
├── types/
│   └── index.ts                # Todas las interfaces TypeScript
├── supabase/
│   └── schema.sql              # DDL completo de la base de datos
├── .env.example                # Template de variables de entorno
├── middleware.ts               # Middleware de autenticación
├── tailwind.config.ts          # Tema y colores personalizados
├── next.config.ts              # Configuración de Next.js
└── package.json                # Dependencias y scripts
```

---

## Versión

**v0.1.4** — Desarrollo activo.

---

*NexoData — Plataforma de inteligencia de datos · Chile*
