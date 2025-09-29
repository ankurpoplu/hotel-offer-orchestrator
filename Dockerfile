# Stage 1: builder
FROM node:20 AS builder
WORKDIR /app

COPY package.json package-lock.json* tsconfig.json ./

# Install all dependencies
RUN npm ci

COPY . .

# Optional: compile TS
RUN npm run build

# Stage 2: runtime/dev
FROM node:20-slim
WORKDIR /app

# Install ts-node-dev globally
RUN npm install -g ts-node-dev

# Copy package files and install dependencies separately
COPY package.json package-lock.json* ./
RUN npm ci --only=production

# Copy built application
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src ./src
COPY --from=builder /app/tsconfig.json ./tsconfig.json

EXPOSE 3000

CMD ["ts-node-dev", "--transpile-only", "--respawn", "--project", "tsconfig.json", "src/server.ts"]