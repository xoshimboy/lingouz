FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN npm run build
EXPOSE 8081
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "8081"]
