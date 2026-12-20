# syntax=docker/dockerfile:1
# Фронт: сборка на Node, раздача через nginx без root.

# --- 1. сборка: зависимости, тесты, готовый HTML ---
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY index.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src
# в этой сборке фронт после загрузки берёт данные из живого API
ENV VITE_DATA_SOURCE=api
RUN npm test && npm run build

# --- 2. раздача: только статика и конфиг nginx, без Node и исходников ---
FROM nginxinc/nginx-unprivileged:1.31-alpine AS runtime
LABEL org.opencontainers.image.source="https://github.com/vladislav-devops/buyer-cabinet"
# Пакеты базового образа обновляем при каждой сборке: исправления безопасности Alpine
# выходят раньше, чем пересобирается сам образ nginx (так закрыта CVE в brotli-libs).
USER root
RUN apk upgrade --no-cache
USER nginx
COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
