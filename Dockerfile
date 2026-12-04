FROM node:22-alpine

WORKDIR /app

COPY package.json ./
COPY src ./src
COPY public ./public

ENV HOST=0.0.0.0
ENV PORT=3456
ENV CRM_DB_PATH=/app/data/startup-crm.db

RUN mkdir -p /app/data

EXPOSE 3456

CMD ["node", "src/server.js"]
