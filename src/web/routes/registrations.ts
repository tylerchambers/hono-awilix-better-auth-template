import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { EmailAlreadyRegistered } from "../../application/errors.ts";
import type { AppEnvironment, WebDependencies } from "../context.ts";
import { schemas } from "../generated/client.ts";

export function createRegistrationRoutes({ registerUser }: WebDependencies) {
  const app = new Hono<AppEnvironment>();
  app.post(
    "/",
    zValidator("json", schemas.RegisterUserRequest, (result, context) => {
      if (!result.success)
        return context.json({ type: "about:blank", title: "Invalid request", status: 422 }, 422);
    }),
    async (context) => {
      try {
        const result = await registerUser.execute(context.req.valid("json"));
        return context.json(result, 201);
      } catch (error) {
        if (error instanceof EmailAlreadyRegistered) {
          return context.json({ type: "about:blank", title: error.message, status: 409 }, 409);
        }
        throw error;
      }
    },
  );
  return app;
}
