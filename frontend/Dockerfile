# Frontend del sitio (React + Vite) + panel de administración (React + Vite), servidos por nginx.
# Es la ÚNICA puerta pública: el navegador ve un solo origen.

FROM node:20-alpine AS admin
WORKDIR /admin
COPY frontend-admin/package.json frontend-admin/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend-admin/ ./
RUN npm run build

FROM node:20-alpine AS web
WORKDIR /web
COPY frontend-web/package.json frontend-web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend-web/ ./
RUN npm run build

FROM nginx:1.27-alpine
RUN rm /etc/nginx/conf.d/default.conf
COPY frontend/nginx.conf /etc/nginx/conf.d/upmarket.conf
# Sitio público: build de Vite (index.html, assets, tema.js e imágenes de public/).
COPY --from=web /web/dist /usr/share/nginx/html
# Panel de administración en /admin/.
COPY --from=admin /admin/dist /usr/share/nginx/html/admin
# Fuentes que el panel carga desde /css/fuentes/… (su index.css las referencia ahí).
COPY frontend/css/fuentes /usr/share/nginx/html/css/fuentes
EXPOSE 80
