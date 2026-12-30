FROM node:24-bookworm-slim AS tooling
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci && npx prisma generate
COPY --chown=node:node src ./src
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 4000
CMD ["node","src/server.js"]

FROM tooling AS runtime
USER root
RUN npm prune --omit=dev --ignore-scripts --no-audit --no-fund
USER node
CMD ["node","src/server.js"]
