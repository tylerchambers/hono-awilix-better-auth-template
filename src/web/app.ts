import { Hono } from "hono";
import { cors } from "hono/cors";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import type { AppEnvironment, WebDependencies } from "./context.ts";
import { createRegistrationRoutes } from "./routes/registrations.ts";

export function createApp(dependencies: WebDependencies) {
  const app = new Hono<AppEnvironment>();
  app.use("*", requestId());
  app.use("*", secureHeaders());
  app.use(
    "/api/auth/*",
    cors({
      origin: (origin) =>
        dependencies.auth.options.trustedOrigins?.includes(origin) ? origin : "",
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "OPTIONS"],
      credentials: true,
    }),
  );
  app.get("/health", (context) => context.json({ status: "ok" as const }));
  app.on(["GET", "POST"], "/api/auth/*", (context) => dependencies.auth.handler(context.req.raw));
  app.route("/v1/registrations", createRegistrationRoutes(dependencies));
  app.notFound((context) =>
    context.json({ type: "about:blank", title: "Not Found", status: 404 }, 404),
  );
  app.onError((error, context) => {
    dependencies.logger.error(
      { error, requestId: context.get("requestId") },
      "Unhandled request error",
    );
    return context.json({ type: "about:blank", title: "Internal Server Error", status: 500 }, 500);
  });
  return app;
}

export type App = ReturnType<typeof createApp>;
