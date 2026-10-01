# =========================
# Frontend build stage
# =========================
FROM node:26-alpine AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./

RUN npm ci

COPY frontend/ ./

RUN npm run build

# =========================
# production build stage
# =========================

FROM node:26-alpine AS production

WORKDIR /app/backend

COPY backend/package*.json ./

RUN npm ci 

COPY backend/ ./

COPY --from=frontend-builder /app/frontend/dist /app/backend/public

CMD ["node", "server.js"]
