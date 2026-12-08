# Root Dockerfile for cp-livive-net backend (see also server/Dockerfile)
FROM node:22-alpine

WORKDIR /app

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev

COPY server/src ./src

ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/data/app.db

EXPOSE 3000

CMD ["node", "src/index.js"]
