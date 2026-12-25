FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev --omit=optional --ignore-scripts --no-audit --no-fund
COPY build.js ./
COPY src ./src
COPY assets ./assets
COPY demo/recipes.js ./demo/recipes.js
COPY demo/photos ./demo/photos
RUN node build.js

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=4173
RUN mkdir /data && chown node:node /data
COPY --from=build /app/dist ./dist
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY src/server/mail.js ./src/server/mail.js
COPY server.js ./
RUN chmod -R a+rX /app
USER node
EXPOSE 4173
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD wget -Y off -q -O - http://127.0.0.1:4173/healthz || exit 1
CMD ["node","server.js"]
