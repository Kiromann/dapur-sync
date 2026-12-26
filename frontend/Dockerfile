# ============================================
# Stage 1: Install dependencies
# ============================================
FROM node:22-slim AS dependencies

WORKDIR /app

COPY package.json ./

RUN npm install --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000

# ============================================
# Stage 2: Build the Vite application
# ============================================
FROM node:22-slim AS builder

WORKDIR /app

COPY --from=dependencies /app/node_modules ./node_modules
COPY . .

ARG VITE_PB_URL=http://localhost:8090
ARG VITE_WS_URL=ws://localhost:8080/ws

ENV VITE_PB_URL=$VITE_PB_URL
ENV VITE_WS_URL=$VITE_WS_URL

RUN npm run build

# ============================================
# Stage 3: Serve static build with nginx
# ============================================
FROM nginx:alpine AS runner

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
