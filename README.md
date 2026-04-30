# 🔐 VaultFlow — Plataforma Empresarial de Gestión de Archivos

[![License: CC BY-NC 4.0](https://img.shields.io/badge/License-CC%20BY--NC%204.0-lightgrey.svg)](./LICENSE)

Una plataforma distribuida de gestión de archivos diseñada como un **Drive interno organizacional**. Incluye **organización por carpetas**, **uso compartido de archivos**, **perfiles de usuario**, **papelera de reciclaje/restauración**, **escaneo antivirus**, **procesamiento por lotes (batch)** y **almacenamiento de objetos compatible con S3**. Construida con arquitectura de microservicios y completamente dockerizada.

## Arquitectura del Sistema (C4 — Contenedores)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                                                                                 │
│                              👤 Usuario                                         │
│                              [Persona]                                          │
│                         Gestiona archivos en la nube                            │
│                                  │                                              │
│                                  │ HTTPS :4200                                  │
│                                  ▼                                              │
│  ┌───────────────────────────────────────────────────────────────────────────┐   │
│  │                        VaultFlow System                                   │   │
│  │                                                                           │   │
│  │   ┌─────────────────────────────────────────────────────────────────┐     │   │
│  │   │                    FRONTEND                                     │     │   │
│  │   │                                                                 │     │   │
│  │   │   ┌─────────────┐         ┌─────────────────────────────┐      │     │   │
│  │   │   │   Nginx     │ static  │  Angular 21 SPA             │      │     │   │
│  │   │   │   Reverse   │────────►│  Tailwind 4 · i18n          │      │     │   │
│  │   │   │   Proxy     │         │  SSE · Responsive           │      │     │   │
│  │   │   └──────┬──────┘         └─────────────────────────────┘      │     │   │
│  │   │          │ /api/*                                               │     │   │
│  │   └──────────┼──────────────────────────────────────────────────────┘     │   │
│  │              ▼                                                            │   │
│  │   ┌──────────────────────────────────────────────────────────────────┐    │   │
│  │   │                 MICROSERVICIOS  [Spring Boot 3.4 · Java 21]      │    │   │
│  │   │                                                                  │    │   │
│  │   │  ┌────────────────┐  SSE proxy  ┌────────────────────┐          │    │   │
│  │   │  │ 🔐 API Gateway │────────────►│ 🔔 Notification    │          │    │   │
│  │   │  │ :8080          │             │    Service :8084    │          │    │   │
│  │   │  │ JWT · BCrypt   │             │ Server-Sent Events │          │    │   │
│  │   │  │ RBAC ROOT/USER │             └─────────┬──────────┘          │    │   │
│  │   │  └───┬────────┬───┘                       │ consume             │    │   │
│  │   │      │REST    │REST                       │                     │    │   │
│  │   │      ▼        ▼                           │                     │    │   │
│  │   │  ┌────────┐ ┌───────────┐                 │                     │    │   │
│  │   │  │📁 File │ │📊 Batch   │                 │                     │    │   │
│  │   │  │Service │ │Service    │                 │                     │    │   │
│  │   │  │:8081   │ │:8082      │   ┌─────────────┤                     │    │   │
│  │   │  │Upload  │ │Reportes   │   │ 🛡️ Antivirus│                     │    │   │
│  │   │  │Share   │ │PDF iText  │   │ Service     │                     │    │   │
│  │   │  │Trash   │ │           │   │ :8083       │                     │    │   │
│  │   │  │Folders │ │           │   │ ClamAV scan │                     │    │   │
│  │   │  │Quarant.│ │           │   │ ZIP cifrado │                     │    │   │
│  │   │  └┬──┬──┬─┘ └─┬─────┬──┘   └──┬──┬───────┘                     │    │   │
│  │   │   │  │  │      │     │         │  │                             │    │   │
│  │   └───┼──┼──┼──────┼─────┼─────────┼──┼─────────────────────────────┘    │   │
│  │       │  │  │      │     │         │  │                                  │   │
│  │   ┌───┼──┼──┼──────┼─────┼─────────┼──┼─────────────────────────────┐    │   │
│  │   │   │  │  │  INFRAESTRUCTURA     │  │                             │    │   │
│  │   │   │  │  │      │     │         │  │                             │    │   │
│  │   │   ▼  │  ▼      ▼     ▼         ▼  ▼                             │    │   │
│  │   │ ┌────┴────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐         │    │   │
│  │   │ │🐘 PG 16 │ │💾 MinIO    │ │📨 Kafka    │ │🦠 ClamAV │         │    │   │
│  │   │ │ :5432   │ │  :9000     │ │  :9092     │ │  :3310   │         │    │   │
│  │   │ │         │ │            │ │  KRaft     │ │          │         │    │   │
│  │   │ │ gateway │ │ files      │ │            │ │ Escaneo  │         │    │   │
│  │   │ │file_svc │ │ quarantine │ │file.upload.│ │ malware  │         │    │   │
│  │   │ │ batch   │ │ reports    │ │file.clean  │ │          │         │    │   │
│  │   │ │         │ │ thumbnails │ │file.infect.│ │          │         │    │   │
│  │   │ └─────────┘ └────────────┘ └────────────┘ └──────────┘         │    │   │
│  │   │              [Contenedor]   [Contenedor]   [Contenedor]         │    │   │
│  │   └─────────────────────────────────────────────────────────────────┘    │   │
│  │                                                                          │   │
│  └──────────────────────────────────────────────────────────────────────────┘   │
│                              🐳 Docker Compose                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

Flujo de subida:
  Usuario → Nginx → API Gateway (JWT) → File Service → MinIO [quarantine/]
    → Kafka [file.uploaded] → Antivirus Service → ClamAV
      ├─ CLEAN    → MinIO [files/]              → Kafka [file.clean]    → SSE ✅
      └─ INFECTED → ZIP cifrado [quarantine/]   → Kafka [file.infected] → SSE 🚨
```

## Tecnologías Utilizadas

 Capa  Tecnología 
------
 Frontend  **Angular 21** + Tailwind CSS 4 + Signals 
 API Gateway  Spring Boot 3.4 + JWT + RBAC 
 File Service  Spring Boot + MinIO Java SDK + **Hilos Virtuales** 
 Batch Service  **Spring Batch** + **Hilos Virtuales** + **iText** 
 Antivirus  Spring Boot + **ClamAV** (clamd INSTREAM) 
 Notificaciones  **Server-Sent Events** (SSE) 
 Mensajería  **Apache Kafka** (modo KRaft) 
 Almacenamiento  **MinIO** (almacenamiento de objetos compatible con S3) 
 Base de Datos  PostgreSQL 16 
 Contenedorización  Docker Compose 

## Inicio Rápido

```bash
# Clonar e iniciar todo con un solo comando
docker compose up --build

# Acceder a la aplicación
open http://localhost:4200
```

### Credenciales por Defecto
- **Usuario:** `root` / **Contraseña:** `password` (rol ROOT)

### Puertos de Servicio

| Servicio | Puerto |
|---|---|
| Frontend (Angular) | [http://localhost:4200](http://localhost:4200) |
| API Gateway | [http://localhost:8080](http://localhost:8080) |
| File Service | [http://localhost:8081](http://localhost:8081) |
| Batch Service | [http://localhost:8082](http://localhost:8082) |
| Antivirus Service | [http://localhost:8083](http://localhost:8083) |
| Notification Service | [http://localhost:8084](http://localhost:8084) |
| MinIO Console | [http://localhost:9001](http://localhost:9001) |
| PostgreSQL | `localhost:5432` |
| Kafka | `localhost:9092` |

## Estructura del Proyecto

```
VaultFlow/
├── docker-compose.yml           # Un solo comando para iniciar todo
├── infrastructure/
│   └── postgres/init.sql        # Esquema de base de datos (gateway + file_service)
├── api-gateway/                 # Autenticación JWT + proxy inverso + perfiles de usuario
├── file-service/                # Subidas/descargas + carpetas + compartir + papelera
├── batch-service/               # Spring Batch + iText (reportes)
├── antivirus-service/           # Integración con ClamAV
├── notification-service/        # Eventos en tiempo real con SSE
└── frontend/                    # Angular 21 + Tailwind 4
    └── src/app/
        ├── auth/                # Iniciar Sesión / Registro
        ├── layout/              # Shell, Barra lateral, Barra de navegación
        ├── shared/              # Servicios, Guards, Modelos, Componentes
        └── features/
            ├── files/           # Explorador de Archivos (carpetas, menú contextual, compartir, vista previa)
            ├── batch/           # Trabajos por lotes & Reportes
            ├── dashboard/       # Panel de control & Analíticas
            ├── trash/           # Papelera (restaurar / eliminar permanentemente)
            ├── shared/          # Compartidos conmigo
            └── profile/         # Perfil de usuario & Perfiles públicos
```

## Características Principales

### 📂 Organización por Carpetas
- Crear jerarquías de carpetas anidadas
- Arrastrar y soltar archivos en carpetas
- Navegación mediante rutas (breadcrumbs) entre carpetas
- Menú contextual con clic derecho: Abrir, Renombrar, Eliminar
- Mover archivos entre carpetas

### 🔗 Usos Compartidos de Archivos
- Compartir archivos con otros usuarios en la organización
- Buscador de usuarios con diferentes niveles de permisos (Ver / Descargar)
- Página de "Compartido conmigo" que muestra quién compartió cada archivo
- Perfiles de usuario en los que se puede hacer clic desde archivos compartidos
- Revocar acceso en cualquier momento

### 🗑️ Papelera y Restauración
- El borrado lógico envía los archivos a la papelera (soft delete)
- Restaurar archivos desde la papelera de vuelta a su ubicación original
- Borrado permanente para una limpieza definitiva
- Acción masiva "Vaciar Papelera"

### 👤 Perfiles de Usuario
- Editar tu perfil: cambiar correo, actualizar contraseña
- Ver perfiles públicos de otros usuarios
- Iniciales del avatar con estilo degradado
- Insignias de roles (USER / ADMIN)
- Fechas de antigüedad de miembro

### 📄 Vista Previa de Archivos
- Vista previa en la aplicación para imágenes, videos, audios y PDFs
- Vista previa en el panel de detalles del archivo y en el diálogo para compartir
- Soporte para todos los tipos de medios más comunes

### 🖱️ Menú Contextual y Acciones
- Clic derecho en archivos: Descargar, Compartir, Mover a la Papelera
- Clic derecho en carpetas: Abrir, Renombrar, Eliminar
- Barra de selección: Descargar, Compartir o Eliminar de forma masiva
- Modales de confirmación con estilo personalizado (sin alertas nativas del navegador)

### 🔒 Seguridad
- Autenticación JWT con RBAC (roles USER/ROOT)
- Escaneo antivirus con ClamAV en cada subida
- Archivos en cuarentena hasta que finaliza el escaneo
- Control de acceso por archivo para elementos compartidos

### ⚡ Hilos Virtuales (Java 21)
- Cada subida/descarga se ejecuta en un hilo virtual (Virtual Thread)
- Trabajos de Spring Batch configurados con `VirtualThreadTaskExecutor`
- Escaneos concurrentes en ClamAV sin bloquear los hilos principales de la plataforma

### 📊 Procesamiento por Lotes
- **Trabajo de Limpieza**: elimina automáticamente los archivos en cuarentena después de 24h
- **Trabajo de Reporte de Almacenamiento**: agrega métricas y genera un reporte en PDF mediante iText
- Trabajos ejecutados mediante una API REST, progreso rastreado a través de SSE

### 📡 Actualizaciones en Tiempo Real
- Sever-Sent Events (SSE) envía los resultados del escaneo al navegador
- Flujo de actividad en vivo en el Panel de Control
- Indicador de estado de conexión en la barra lateral
- Notificaciones persistentes en localStorage (sobreviven recarga de página)

### 🔐 Bloqueo por Estado de Escaneo
- Los archivos con escaneo pendiente o en progreso no pueden descargarse, eliminarse ni compartirse
- Polling automático cada 5 segundos para archivos en estado PENDING/SCANNING
- Transición visual clara del estado del escaneo en la UI

### 💾 Persistencia de Preferencias
- Vista de archivos (cuadrícula/lista) y orden guardados en localStorage
- Notificaciones guardadas en el navegador hasta que el usuario las borra manualmente

### 📱 Diseño Responsivo
- Barra lateral colapsable con menú hamburguesa en móvil
- Tablas con scroll horizontal en pantallas pequeñas
- Layout adaptativo para todos los tamaños de pantalla

### 📁 Almacenamiento de Objetos
- MinIO con buckets independientes: `quarantine/`, `files/`, `reports/`
- Sumas de verificación (checksum) SHA-256 integradas en subidas
- Descargas directas con sus correspondientes cabeceras Content-Type

## Desarrollo

### Backend (cualquier servicio)
```bash
cd file-service
mvn spring-boot:run
```

### Frontend
```bash
cd frontend
npm install
npm start
# → http://localhost:4200 (proxies /api to localhost:8080)
```

### Solo infraestructura
```bash
docker compose up postgres kafka minio clamav minio-init
```

## Endpoints de la API

### Autenticación
```
POST /api/auth/login      → { username, password }
POST /api/auth/register   → { username, email, password }
```

### Perfiles de Usuario
```
GET  /api/users/me              → propio perfil
PUT  /api/users/me              → actualizar correo
PUT  /api/users/me/password     → cambiar contraseña
GET  /api/users/:username       → perfil público
GET  /api/users/search?q=       → buscar usuarios
```

### Archivos
```
POST   /api/files/upload          → multipart (con folderId opcional)
POST   /api/files/upload/batch    → múltiples archivos
GET    /api/files                 → listar archivos (opcional ?folderId=)
GET    /api/files/:id             → información del archivo
GET    /api/files/:id/download    → descargar archivo
DELETE /api/files/:id             → borrado lógico (mover a papelera)
PUT    /api/files/:id/move        → mover a carpeta (?folderId=)
GET    /api/files/stats           → { totalFiles, totalBytes }
```

### Carpetas
```
POST   /api/files/folders         → crear carpeta { name, parentId }
GET    /api/files/folders         → listar carpetas (opcional ?parentId=)
GET    /api/files/folders/:id     → información de la carpeta
PUT    /api/files/folders/:id     → renombrar carpeta { name }
DELETE /api/files/folders/:id     → eliminar carpeta
```

### Papelera
```
GET    /api/files/trash              → listar archivos en la papelera
POST   /api/files/trash/:id/restore  → restaurar desde la papelera
DELETE /api/files/trash/:id          → eliminación permanente
```

### Compartición de Archivos
```
POST   /api/files/:id/share         → compartir { username, permission }
GET    /api/files/:id/shares         → listar comparticiones de archivo
GET    /api/files/shared-with-me     → archivos compartidos con el usuario actual
DELETE /api/files/:id/share/:shareId → revocar compartición
```

### Trabajos por Lotes
```
POST /api/batch/jobs/cleanup         → ejecutar trabajo de limpieza
POST /api/batch/jobs/storage-report  → generar reporte
GET  /api/batch/reports              → listar reportes
GET  /api/batch/reports/:id/download → descargar PDF
```

### Notificaciones
```
GET /api/notifications/stream → SSE stream
GET /api/notifications/status → connection stats
```
