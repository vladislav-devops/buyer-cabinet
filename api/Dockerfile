# syntax=docker/dockerfile:1
# Контекст сборки: корень репозитория (нужны учебный order.json и PDF счёта).

# --- 1. зависимости: только production, без typescript и типов ---
FROM node:24-alpine AS deps
WORKDIR /app
COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# --- 2. проверка типов: dev-зависимости живут только в этом слое ---
FROM node:24-alpine AS typecheck
WORKDIR /app
COPY api/package.json api/package-lock.json ./
RUN npm ci --ignore-scripts
COPY api/tsconfig.json ./
COPY api/src ./src
COPY api/test ./test
RUN npx tsc --noEmit && touch /typecheck.ok

# --- 3. итоговый образ: Node запускает .ts сам (type stripping), сборки нет ---
FROM node:24-alpine AS runtime
LABEL org.opencontainers.image.source="https://github.com/vladislav-devops/buyer-cabinet"
ENV NODE_ENV=production
# исправления безопасности Alpine раньше, чем выйдет новый базовый образ;
# npm, npx, corepack и yarn в работающем сервисе не нужны, а их зависимости (tar, glob)
# дают HIGH-уязвимости в отчёте Trivy, поэтому убираем их из итогового образа
RUN apk upgrade --no-cache \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
           /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
           /opt/yarn-* /usr/local/bin/yarn /usr/local/bin/yarnpkg
WORKDIR /app
# зависимость от этапа typecheck: образ не соберётся, если типы не сошлись
COPY --from=typecheck /typecheck.ok /tmp/typecheck.ok
COPY --from=deps --chown=root:root /app/node_modules ./node_modules
COPY --chown=root:root api/package.json ./
COPY --chown=root:root api/src ./src
COPY --chown=root:root api/migrations ./migrations
COPY --chown=root:root src/data/order.json ./seed/order.json
COPY --chown=root:root public/invoice-demo.pdf ./invoices/invoice-demo.pdf
# код принадлежит root и только читается; процесс работает от пользователя node
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "src/server.ts"]
