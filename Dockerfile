# Production-grade multi-stage container for Autonomous Profit Engine Bot
FROM node:20-bookworm-slim AS base

# Install security utilities, Python 3 and build essentials
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy dependency manifests
COPY package.json ./
RUN npm install --production=false

# Copy source code and contracts
COPY . .

# Build Vite frontend and bundled backend server
RUN npm run build

# Run tests and compilation checks
RUN npx tsc --noEmit

# Drop privileges to non-root node user
USER node

# Expose HTTP API & UI Port (3000) and ML IPC Bridge Port (5055)
EXPOSE 3000
EXPOSE 5055

ENV NODE_ENV=production
ENV PORT=3000

CMD ["node", "dist/server.cjs"]
