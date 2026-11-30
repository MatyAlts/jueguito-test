FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY apps/client/package.json apps/client/
COPY apps/server/package.json apps/server/
COPY packages/shared/package.json packages/shared/
RUN npm ci
COPY . .
RUN npm run typecheck && npm run build && npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app /app
RUN mkdir -p /app/data/gallery && chown node:node /app/data/gallery
USER node
EXPOSE 5173
CMD ["node", "scripts/production.mjs"]
