# The game on the home server: the Worker run by Node (scripts/serve.mjs)
# over the built page, with the board in SQLite. Built on the server for
# amd64 by scripts/deploy-server.sh; the page itself is built on the Mac
# first (out/build), since its scene and sound come from local inputs.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# Only what runs (three for the race's physics checks), audited as it is built.
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
 && npm audit --omit=dev --audit-level=high \
 && npm cache clean --force
COPY scripts/serve.mjs scripts/guard.mjs scripts/d1.mjs scripts/
COPY worker worker
COPY src src
COPY out/build out/build
USER node
# Listens inside its own network only; no port is published (compose.yaml).
ENV HOST=0.0.0.0 PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
# umask 077: the board, its journal and its copies are the server's alone.
CMD ["sh","-c","umask 077 && exec node scripts/serve.mjs --build build --db /data/play.sqlite --backup /backups"]
