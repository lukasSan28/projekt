# Používame oficiálny Node.js image
FROM node:18

# Pracovný priečinok v kontajneri
WORKDIR /app

# Skopíruj package.json a nainštaluj závislosti
COPY package*.json ./
RUN npm install

# Skopíruj zvyšok projektu
COPY . .

# Spusti server
CMD ["node", "server.js"]
