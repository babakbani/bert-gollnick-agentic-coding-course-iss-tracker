# ISS tracker web: Vite + TypeScript + three.js, served by nginx.
# Tests and typecheck run during the build, so a red test fails `docker compose up --build`.

FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS test
COPY . .
RUN npm run typecheck && npm test && touch /tmp/tests-passed

FROM deps AS build
COPY --from=test /tmp/tests-passed /tmp/tests-passed
COPY . .
RUN npx vite build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
