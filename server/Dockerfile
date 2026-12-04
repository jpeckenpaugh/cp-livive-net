FROM node:22-alpine

WORKDIR /app

# Native modules (better-sqlite3, bcrypt) need a compiler on musl/alpine.
# Install build deps, compile, then remove them to keep the image small.
RUN apk add --no-cache --virtual .build-deps python3 make g++

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

RUN apk del .build-deps

COPY src ./src

ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "src/index.js"]
