FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node docs/ /app/docs/
COPY --chown=node:node scripts/serve.mjs /app/scripts/serve.mjs
USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node", "scripts/serve.mjs"]
