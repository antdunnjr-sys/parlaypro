FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
COPY site/ ./site/
USER node
EXPOSE 3000
CMD ["node", "site/server.mjs"]
