FROM node:26-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY --chown=node:node . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build && mkdir -p .local && chown -R node:node .next .local
USER node
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh","deploy/start.sh"]