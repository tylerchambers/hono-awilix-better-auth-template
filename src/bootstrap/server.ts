import { loadConfig } from "../infrastructure/config.ts";
import { createAppContainer } from "./container.ts";

interface ServerDependencies {
  readonly loadConfiguration?: typeof loadConfig;
  readonly createContainer?: typeof createAppContainer;
  readonly serve?: typeof Bun.serve;
  readonly once?: typeof process.once;
  readonly exit?: typeof process.exit;
}

export function startServer({
  loadConfiguration = loadConfig,
  createContainer = createAppContainer,
  serve = Bun.serve,
  once = process.once.bind(process),
  exit = process.exit,
}: ServerDependencies = {}) {
  const config = loadConfiguration();
  const container = createContainer(config);
  const { app, logger } = container.cradle;

  const server = serve({
    port: config.port,
    fetch: app.fetch,
  });

  logger.info({ port: server.port }, "HTTP server listening");

  async function shutdown(signal: string) {
    logger.info({ signal }, "Shutting down");
    await server.stop();
    await container.dispose();
    exit(0);
  }

  once("SIGINT", () => void shutdown("SIGINT"));
  once("SIGTERM", () => void shutdown("SIGTERM"));

  return { container, server, shutdown };
}

if (import.meta.main) startServer();
