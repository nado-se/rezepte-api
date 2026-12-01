FROM node:22-alpine
WORKDIR /app

# erst nur package.json kopieren -> der install-Layer wird gecached
COPY package*.json ./
RUN npm install

# dann der restliche Code
COPY . .

EXPOSE 3000
CMD ["npm", "run", "start"]