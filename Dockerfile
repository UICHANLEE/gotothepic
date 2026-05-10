# 업로드 API 전용 (Fly.io / Docker). 프론트 빌드는 포함하지 않습니다.
FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server ./server

ENV NODE_ENV=production
ENV UPLOAD_PORT=3001
ENV UPLOAD_DIR=/data/uploads

EXPOSE 3001

CMD ["node", "server/upload.mjs"]
