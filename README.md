# ProyectoNube — TechStore

Proyecto de la materia Computación en la Nube (UCAB). Consiste en un e-commerce básico desplegado con Docker Swarm.

## ¿Qué hace?

TechStore es una tienda online de productos tecnológicos. Tiene:

- Catálogo de productos con búsqueda y filtros por categoría
- Carrito de compras (persistido en Redis)
- Checkout con formulario de datos de envío
- Confirmación de pedido con número de orden
- Stock que se descuenta automáticamente al confirmar la compra

## Servicios

| Servicio | Descripción |
|---|---|
| `nginx` | Reverse proxy, enruta `/api/*` al backend y `/` al frontend |
| `frontend` | Archivos estáticos servidos por Nginx |
| `api` | REST API en Node.js + Express |
| `db` | PostgreSQL 16 |
| `redis` | Cache para el carrito de compras |

## Estructura

```
ProyectoNube/
├── backend/          # API Node.js
├── frontend/         # HTML/CSS/JS + Nginx
├── nginx/            # Reverse proxy config
├── database/         # Schema SQL y datos iniciales
├── docker-compose.yml   # Para desarrollo local
└── docker-stack.yml     # Para Docker Swarm
```

## Correr en local

Requiere Docker Desktop instalado.

```bash
docker compose up --build
```

Abrir en: http://localhost

## Despliegue con Docker Swarm

### 1. Inicializar el cluster

```bash
docker swarm init
```

Si hay varios nodos, en cada worker ejecutar el comando `docker swarm join` que imprime el paso anterior.

### 2. Construir las imágenes

```bash
docker compose build
```

### 3. Desplegar

```bash
docker stack deploy -c docker-stack.yml ecommerce
```

### 4. Verificar

```bash
# Ver el estado de los servicios
docker stack services ecommerce

# Ver en qué nodo corre cada contenedor
docker service ps ecommerce_api
```

### Comandos útiles

```bash
# Escalar la API a 5 réplicas
docker service scale ecommerce_api=5

# Ver logs
docker service logs ecommerce_api -f

# Actualizar imagen sin downtime
docker service update --image ecommerce-api:v2 ecommerce_api

# Rollback si algo salió mal
docker service rollback ecommerce_api

# Bajar todo
docker stack rm ecommerce
```

## API

| Método | Endpoint | Descripción |
|---|---|---|
| GET | `/api/products` | Listar productos (acepta `?search=` y `?category=`) |
| GET | `/api/products/:id` | Detalle de un producto |
| GET | `/api/cart/:sessionId` | Ver carrito |
| POST | `/api/cart/:sessionId/items` | Agregar producto |
| PUT | `/api/cart/:sessionId/items/:productId` | Cambiar cantidad |
| DELETE | `/api/cart/:sessionId/items/:productId` | Quitar producto |
| POST | `/api/orders` | Crear pedido |
| GET | `/api/orders/:id` | Ver pedido |
| GET | `/api/health` | Estado de la API |

## Variables de entorno

Las variables están definidas en `docker-compose.yml` y `docker-stack.yml`. Para producción se recomienda usar Docker Secrets en vez de variables de entorno en texto plano.

| Variable | Default |
|---|---|
| `DB_HOST` | `db` |
| `DB_NAME` | `ecommerce` |
| `DB_USER` | `postgres` |
| `DB_PASSWORD` | `postgres123` |
| `REDIS_HOST` | `redis` |
