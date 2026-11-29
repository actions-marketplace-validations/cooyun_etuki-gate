FROM node:22-alpine
WORKDIR /app
COPY package.json *.mjs glama.json server.json ./
COPY data ./data
COPY etuki-finops-mcp ./etuki-finops-mcp
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund && chown -R node:node /app
USER node
ENTRYPOINT ["node", "index.mjs"]
