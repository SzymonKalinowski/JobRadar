# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Caddyfile montowany z compose do /etc/caddy/Caddyfile
FROM caddy:2-alpine
COPY --from=build /app/dist /srv
