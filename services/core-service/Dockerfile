FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run prisma:generate || true
RUN npx nest build
EXPOSE 3001
CMD ["node", "dist/src/main.js"]
