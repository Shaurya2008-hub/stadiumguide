# Stage 1: Build Frontend
FROM node:20-alpine AS build-client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Build Backend
FROM node:20-alpine AS build-server
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --production
COPY server/ ./

# Stage 3: Final Image (Node + Nginx)
FROM node:20-alpine
RUN apk add --no-cache nginx bash

WORKDIR /app

# Copy built frontend
COPY --from=build-client /app/client/dist /usr/share/nginx/html

# Copy backend
COPY --from=build-server /app/server ./server

# Copy Nginx config and start script
COPY nginx.conf /etc/nginx/nginx.conf
COPY start.sh ./
RUN chmod +x start.sh

# Expose port for Cloud Run
EXPOSE 8080

# Start script handles both Node and Nginx
CMD ["./start.sh"]
