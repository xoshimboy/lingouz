FROM node:22-alpine AS base
WORKDIR /app
COPY package.json bun.lock* ./
RUN npm install --omit=dev
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "start"]
