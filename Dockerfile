FROM node:22-alpine AS build
WORKDIR /app/apps/banco-proyectos
COPY apps/banco-proyectos/package*.json ./
RUN npm ci
COPY apps/banco-proyectos/ ./
RUN npm run build

# The private ideas API (apps/ideas-api): production dependencies only. It runs inside the same container as Nginx.
FROM node:22-alpine AS api
WORKDIR /app/apps/ideas-api
COPY apps/ideas-api/package*.json ./
RUN npm ci --omit=dev
COPY apps/ideas-api/src ./src

FROM nginx:alpine
RUN apk add --no-cache nodejs
COPY --from=api /app/apps/ideas-api /opt/ideas-api
COPY deploy/start-ideas-api.sh /docker-entrypoint.d/40-ideas-api.sh
RUN chmod +x /docker-entrypoint.d/40-ideas-api.sh
COPY deploy/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/apps/banco-proyectos/dist/ /usr/share/nginx/html/
ENV PORT=8080
EXPOSE 8080
