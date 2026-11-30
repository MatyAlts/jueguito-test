FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server.js game.js client.js index.html three.min.js THREE-LICENSE.txt ./
USER node
EXPOSE 4173
CMD ["node", "server.js"]
