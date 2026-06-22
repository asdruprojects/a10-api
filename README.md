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

**IDs fijos para filtros** (`owner_id`):

- María García: `a1000001-0000-4000-8000-000000000001`
- Carlos Ruiz: `a1000001-0000-4000-8000-000000000002`
- Ana López: `a1000001-0000-4000-8000-000000000003`

## Desarrollo

```bash
npm run dev
```

## Generar token de prueba

No hay endpoint de login para este caso y el alcance de la prueba técnica; el middleware solo **verifica** JWT. Para probar en Postman o Thunder Client, genera un token con el mismo `JWT_SECRET` del `.env`:

```bash
node -e "require('dotenv').config({ quiet: true }); const jwt=require('jsonwebtoken'); console.log(jwt.sign({ id:'a1000001-0000-4000-8000-000000000001', email:'maria@anagram.com', name:'María García' }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRATION || '8h' }));"
```

Copia el string impreso y úsalo en el header:

```
Authorization: Bearer <token>
```

Usa `quiet: true` en dotenv para que no se mezcle salida extra con el token (sobre todo en PowerShell).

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
