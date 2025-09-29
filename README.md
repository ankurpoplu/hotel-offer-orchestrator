# Hotel Offer Orchestrator

Stack: Node.js (TypeScript), Express, Temporal, Redis, Docker Compose

## What it does
- Calls two mock suppliers (`/supplierA/hotels`, `/supplierB/hotels`) for a requested `city`
- Deduplicates hotels by name, picks the cheapest offer per hotel
- Uses Temporal to orchestrate supplier calls
- Saves deduplicated results to Redis
- Supports price filtering on cached results via `minPrice` and `maxPrice`
- Health check at `/health` (reports Redis health + suppliers' presence)

## Endpoints
- `GET /api/hotels?city=delhi`
- `GET /api/hotels?city=delhi&minPrice=<min>&maxPrice=<max>`
- `GET /supplierA/hotels`
- `GET /supplierB/hotels`
- `GET /health`

## Run locally
1. npm install
2. npm run build
3. npm run dev
4. http://localhost:3000

## Running with Docker
1. docker-compose up --build
2. docker-compose down -v (stop container)


