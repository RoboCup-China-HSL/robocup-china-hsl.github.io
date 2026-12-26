FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node site/lib/ /app/site/lib/
COPY --chown=node:node site/public/ /app/site/public/
COPY --chown=node:node site/drizzle/ /app/site/drizzle/
COPY --chown=node:node snapshot/ /app/snapshot/
COPY --chown=node:node standalone/ /app/standalone/
RUN mkdir -p /data /backups && chown node:node /data /backups
USER node
ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/data BACKUP_DIR=/backups
EXPOSE 3000
CMD ["node", "standalone/server.mjs"]
