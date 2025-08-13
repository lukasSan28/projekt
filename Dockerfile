# Použitie Node.js ako základného obrazu
FROM node:18

# Nastavenie pracovného adresára v kontajneri
WORKDIR /app

# Skopírovanie package.json a inštalácia závislostí
COPY package*.json ./
RUN npm install

# Skopírovanie zvyšku aplikácie
COPY backend .

# Exponovanie portu 5000
EXPOSE 5000

# Spustenie servera
CMD ["node", "server.js"]
