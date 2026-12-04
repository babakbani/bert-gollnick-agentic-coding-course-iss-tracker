# ISS tracker API: Node 22 + Express + TypeScript (run directly by Node's type stripping).
# Tests and typecheck run during the build, so a red test fails `docker compose up --build`.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS test
COPY . .
RUN npm run typecheck && npm test && touch /tmp/tests-passed

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8000
COPY --from=test /tmp/tests-passed /tmp/tests-passed
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src/ src/
RUN mkdir -p /data && chown node:node /data
EXPOSE 8000
USER node
CMD ["node", "src/index.ts"]
