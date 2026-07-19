import { createAppContainer } from "./container.ts";
import { loadConfig } from "../infrastructure/config.ts";

const config = loadConfig();
const container = createAppContainer(config);
const { app, logger } = container.cradle;

const server = Bun.serve({
  port: config.port,
  fetch: app.fetch,
});

logger.info({ port: server.port }, "HTTP server listening");

async function shutdown(signal: string) {
  logger.info({ signal }, "Shutting down");
  await server.stop();
  await container.dispose();
  process.exit(0);
}

process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
