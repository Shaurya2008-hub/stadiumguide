#!/bin/bash

# Start Node backend in the background
echo "Starting Node backend on port 3001..."
export PORT=3001
cd /app/server && node index.js &

# Wait for backend to be ready (optional, but good practice)
sleep 2

# Start Nginx in the foreground
echo "Starting Nginx on port 8080..."
nginx -g "daemon off;"
