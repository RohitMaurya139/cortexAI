# Pinned to a major version. `FROM node` tracked :latest, so an unrelated
# rebuild could silently land on a new Node major. -slim keeps the Debian/glibc
# base that the prebuilt native dependency (@napi-rs/canvas, pulled in via
# pdf-parse) ships binaries for; Alpine/musl is a riskier swap.
FROM node:22-slim

# Read by the app (the session cookie flags key off it) and it also makes the
# npm ci calls below skip devDependencies.
ENV NODE_ENV=production

WORKDIR /app

# The image previously ran everything as root. `node` is an unprivileged user
# that already exists in the official image; giving it /app before installing
# means node_modules is owned by it too, with no recursive chown layer.
RUN chown node:node /app
USER node

# Root workspace dependencies (shared/ uses ioredis).
# npm ci installs exactly what the lockfile pins, and fails if the lockfile and
# package.json disagree - npm install would silently resolve new versions.
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev

COPY --chown=node:node ./services/billing/package*.json ./services/billing/
RUN cd services/billing && npm ci --omit=dev

COPY --chown=node:node services/billing ./services/billing
COPY --chown=node:node shared ./shared

WORKDIR /app/services/billing

EXPOSE 8004

# Every service exposes an unauthenticated GET / that returns JSON. Uses node's
# global fetch because curl and wget are not in the slim image, and reads PORT
# inside node so it follows the runtime configuration rather than the EXPOSE.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8004)+'/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD [ "npm","start" ]
