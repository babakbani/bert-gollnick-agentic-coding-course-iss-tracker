# ISS tracker: Vite + three.js frontend, served by a small Node/Express server.
# Unit tests run during the build, so a red test fails `docker compose up --build`.

# ---- deps ----
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---- test (red/green gate) ----
FROM deps AS test
COPY . .
RUN npm test && touch /tmp/tests-passed

# ---- build ----
FROM deps AS build
# Depend on the test stage so BuildKit cannot skip it.
COPY --from=test /tmp/tests-passed /tmp/tests-passed
COPY . .
RUN npm run build

# ---- run ----
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server/ server/
COPY --from=build /app/dist ./dist
EXPOSE 3000
USER node
CMD ["node", "server/index.js"]
