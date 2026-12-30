# One image for the whole app: the API also serves the built web app.
# Build from the repository root:
#   docker build --build-arg VITE_GOOGLE_CLIENT_ID=<client id> -t eventhub .

# Stage 1: build the React app.
FROM node:24-alpine AS client
WORKDIR /app
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
# Vite writes this into the JavaScript at build time. It is public, not a secret.
# VITE_API_URL stays unset, so the app calls /api on the same address.
ARG VITE_GOOGLE_CLIENT_ID=""
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
RUN npm run build

# Stage 2: install only what the running server needs (no test tools).
FROM node:24-alpine AS deps
WORKDIR /app
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

# Stage 3: the image that runs.
FROM node:24-alpine
ENV NODE_ENV=production
ENV CLIENT_DIST=/app/public
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY server/package.json ./
COPY server/src ./src
COPY --from=client /app/dist ./public
USER node
EXPOSE 5000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 5000) + '/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# Run node directly (not through npm) so it receives shutdown signals.
CMD ["node", "src/server.js"]
