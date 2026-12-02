FROM node:24-alpine

WORKDIR /app

COPY package.json ./
COPY web-platform ./web-platform
COPY Task-1-Calculator-Application ./Task-1-Calculator-Application
COPY Task-2-Temperature-Converter ./Task-2-Temperature-Converter
COPY Task-3-To-Do-List-Application ./Task-3-To-Do-List-Application
COPY Task-4-Number-Guessing-Game ./Task-4-Number-Guessing-Game
COPY Task-5-Text-File-Analyzer ./Task-5-Text-File-Analyzer
COPY Task-6-Basic-Banking-System ./Task-6-Basic-Banking-System

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

EXPOSE 3000

CMD ["node", "web-platform/server.js"]
