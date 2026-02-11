# GoPack Platform
Monorepo con frontend (Next.js) y backend (NestJS) para ventas, reservas y operaciones.

## Apps
- `apps/web`: Frontend operativo (dashboard)
- `apps/api`: Backend API
- `apps/sales`: Frontend publico (canal de ventas)

## Puertos
- API: `http://localhost:3001`
- Dashboard: `http://localhost:3002`
- Sales: `http://localhost:3000`

## Mapa del sistema
- Sales (web publico) crea reservas sin bloquear por stock.
- API recibe reservas, valida ventana horaria y guarda estado `PENDING`.
- Scheduler confirma reservas automaticamente al inicio si hay stock.
- Dashboard consume API para reservas, stock, tenencias y forecast.

## Reglas de negocio clave
- Ventana horaria fija: 09:00 a 20:00 Europe/Madrid.
- Sales siempre acepta reservas (no bloquea por stock).
- Confirmacion automatica al inicio del rango si hay stock.
- Devoluciones suman stock al confirmar movimiento.

## Comandos
> Requisitos: Docker Desktop, Node.js 20+
>
> 1) Levantar DB (raiz):
> - `docker-compose up -d`
>
> 2) API:
> - `cd apps/api && npm install`
> - `cp .env.example .env`
> - `npm run dev`
>
> 3) Dashboard:
> - `cd apps/web && npm install`
> - `cp .env.example .env`
> - `npm run dev`
>
> 4) Sales:
> - `cd apps/sales && npm install`
> - `cp .env.example .env`
> - `npm run dev`
>
> Scripts en raiz:
> - `npm run dev:api`
> - `npm run dev:web`
> - `npm run dev:sales`
> - `npm run build:api`
> - `npm run lint:api`
> - `npm run format:api`

## Env (API)
Archivo: `apps/api/.env`

Variables relevantes:
- `DATABASE_URL`: conexion Postgres.
- `ALLOWED_ORIGINS`: CORS.
- `AUTH_ENABLED`: `true` o `false`.
- `AUTH_TOKEN`: token si auth activa.
- `RATE_LIMIT_WINDOW_MS`: ventana rate limit.
- `RATE_LIMIT_MAX`: max requests por ventana.
- `RESPONSE_WRAP`: respuesta envuelta por interceptor.

## Seed inicial
Ver `apps/api/prisma/seed.ts` para:
- Ubicaciones base (Deposito + GoFurgo Van01..Van06)
- Items base
- Config de reservas (09:00 a 20:00, Europe/Madrid)

## API (resumen)
Base URL: `http://localhost:3001/v1`

### Items
- `GET /items`
- `POST /items`
- `PATCH /items/:id`

### Locations
- `GET /locations`
- `POST /locations`
- `PATCH /locations/:id`

### Stock
- `GET /stock`
- `GET /stock/availability?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&includePending=true`
- `GET /stock/forecast?days=14&includePending=true&useStock=false`
- `POST /stock`

### Reservations
- `GET /reservations`
- `POST /reservations`
- `POST /reservations/confirm-due`
- `PATCH /reservations/:id`
- `GET /reservations/stream` (SSE)

### Auth (opcional)
Por defecto esta desactivada (`AUTH_ENABLED=false`).
Si se activa, todas las rutas requieren `Authorization: Bearer <AUTH_TOKEN>`.
Para SSE se permite token por query:
- `/reservations/stream?token=<AUTH_TOKEN>`

### Movements
- `GET /movements`
- `POST /movements`

### Reconciliation
- `GET /reconciliation`
- `POST /reconciliation`

## Tests
- API: `cd apps/api && npm test -- --runInBand`

## Flujo de prueba end-to-end
1. Crear una reserva en `Reservas` con fechas y pack de items.
2. Si queda `PENDING`, confirmar o cancelar en `Reservas registradas`.
3. Ir a `Tenencias` y seleccionar destino `Reserva`, elegir la reserva confirmada.
4. Confirmar movimiento (Salida). La reserva pasa a cliente con tenencia activa.
5. Verificar en `Dashboard` la tabla de disponible y tenencias activas.
6. Para devolucion: en `Tenencias` seleccionar destino `Cliente`, elegir cliente con tenencia activa.
7. Ajustar cantidades (devolucion) y confirmar movimiento (Entrada).
8. Verificar que vuelve el stock y se refleja en el resumen.

## Operacion y monitoreo
- Logs: Nest imprime rutas y errores en consola.
- SSE: `GET /reservations/stream` emite `created` y `updated`.
- Forecast: `GET /stock/forecast` calcula plan escalonado con reservas.

## Troubleshooting
- Error Prisma P1001: la DB no esta levantada. Ejecuta `docker-compose up -d`.
- CORS bloquea frontend: revisa `ALLOWED_ORIGINS` en `apps/api/.env`.
- SSE no conecta: si auth activa, agrega `token` en query.
- Warning de types: instala `@types/express` en `apps/api`.

## Seguridad y performance basica
- Headers de seguridad incluidos en la API.
- Rate limit en memoria por IP (configurable por env).
- Validacion estricta de DTOs con `class-validator`.
