FROM node:22-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY server/data ./data
COPY --from=client /app/client/dist /app/client/dist
RUN chown -R node:node /app/server
USER node
EXPOSE 8000
CMD ["node", "src/index.js"]
