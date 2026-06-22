# A10 API

API REST de **A10**, plataforma interna de gestión de reuniones de liderazgo de Anagram.

## Stack

- **Node.js** + **Express** + **TypeScript**
- **Prisma** (PostgreSQL)
- **JWT** para autenticación

## Decisiones de diseño

- **SQL crudo con `prisma.$queryRaw`** para `GET /api/issues`: la consulta combina JOINs (responsable, reunión), agregados (conteo de to-do's) y un campo calculado (`days_delayed`). Es más claro y eficiente que encadenar el query builder de Prisma para este caso.
- **Filtros dinámicos** armados con `Prisma.sql` y `Prisma.join`, de modo que los parámetros se escapan de forma segura y los filtros son combinables.
- **Orden**: issues no resueltos primero (`status != RESOLVED`), luego por `created_at` ascendente (más antiguos arriba).
- **`days_delayed`**: `(hoy - due_date)` solo si `due_date` ya pasó y el issue no está resuelto; en cualquier otro caso devuelve `0`.
- **Sin rate limiting en el endpoint**: para ~16 usuarios internos no aplica aquí; en producción iría a nivel global o en Nginx.
- **Estructura plana**: `routes/` → `controllers/` → `services/`, middleware en `middleware/`.
- **Prisma 7**: la URL de conexión vive en `prisma.config.ts`; el cliente usa `@prisma/adapter-pg` con un `Pool` de `pg`.

## Variables de entorno

Copia `.env.example` a `.env` y completa los valores:

| Variable         | Descripción                                      |
|------------------|--------------------------------------------------|
| `PORT`           | Puerto del servidor (default: `3000`)            |
| `DATABASE_URL`   | URL de conexión PostgreSQL                       |
| `JWT_SECRET`     | Secreto para firmar y verificar tokens JWT       |
| `JWT_EXPIRATION` | Duración del token (ej. `8h`, `20m`)             |

```bash
cp .env.example .env
```

## Instalación

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
```

### Datos de prueba (seed)

El seed carga escenarios concretos para validar el endpoint:

| Issue | Status | due_date | days_delayed | To-do's | Notas |
|-------|--------|----------|--------------|---------|-------|
| Retraso en reporte Q2 | PENDING | vencida | > 0 | 2/4 | filtro `week_number=22` |
| Actualizar OKRs | IN_PROGRESS | futura | 0 | 3/3 | todos completos |
| Definir agenda | PENDING | vencida | > 0 | 0/0 | `priority=CRITICAL` |
| Cerrar acción de cultura | RESOLVED | pasada | 0 | 1/1 | único resuelto |
| Seguimiento hiring | PENDING | futura | 0 | 0/2 | ningún to-do hecho |

**Orden esperado** (sin filtros): pendientes primero por `created_at` ascendente, resueltos al final.

**IDs fijos para filtros** (`owner_id`):

- María García: `a1000001-0000-4000-8000-000000000001`
- Carlos Ruiz: `a1000001-0000-4000-8000-000000000002`
- Ana López: `a1000001-0000-4000-8000-000000000003`

## Desarrollo

```bash
npm run dev
```

## Producción

```bash
npm run build
npm start
```

## Endpoints

### Health check

```
GET /ping
```

Respuesta: `{ "message": "pong" }`

### Listar issues

```
GET /api/issues
Authorization: Bearer <token>
```

**Query params opcionales** (combinables):

| Param          | Descripción                          |
|----------------|--------------------------------------|
| `status`       | `PENDING`, `IN_PROGRESS`, `RESOLVED` |
| `priority`     | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`  |
| `owner_id`     | UUID del responsable                 |
| `week_number`  | Número de semana de la reunión       |

**Respuesta exitosa** (`200`):

```json
{
  "success": true,
  "message": "Issues obtenidos correctamente",
  "data": [
    {
      "id": "...",
      "title": "...",
      "status": "PENDING",
      "priority": "HIGH",
      "owner_id": "...",
      "owner_name": "María García",
      "due_date": "2026-06-01",
      "resolution": null,
      "meeting_id": "...",
      "week_number": 25,
      "todos_total": 3,
      "todos_completed": 1,
      "days_delayed": 21,
      "created_at": "2026-05-10T10:00:00.000Z"
    }
  ]
}
```

**Errores de autenticación** (`401`):

```json
{
  "success": false,
  "message": "Token no proporcionado"
}
```
