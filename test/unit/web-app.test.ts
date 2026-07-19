import { describe, expect, test } from "bun:test";
import { RegisterUser } from "../../src/application/register-user.ts";
import { createApp } from "../../src/web/app.ts";
import { FakeAuthenticator } from "../fakes/fake-authenticator.ts";
import { FakeUserRepository } from "../fakes/fake-user-repository.ts";

function app() {
  const registerUser = new RegisterUser({
    authenticator: new FakeAuthenticator(),
    userRepository: new FakeUserRepository(),
  });
  return createApp({
    registerUser,
    auth: { handler: () => new Response(), options: { trustedOrigins: [] } } as never,
    logger: { error() {} } as never,
  });
}

describe("HTTP API", () => {
  test("reports health", async () => {
    const response = await app().request("/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });
  test("registers a user", async () => {
    const response = await app().request("/v1/registrations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "user@example.com",
        name: "Tyler",
        password: "very-secure-password",
      }),
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ userId: "generated-user-id" });
  });
  test.each([
    { email: "invalid", name: "Tyler", password: "very-secure-password" },
    { email: "user@example.com", name: "", password: "very-secure-password" },
    { email: "user@example.com", name: "Tyler", password: "short" },
    {
      email: "user@example.com",
      name: "Tyler",
      password: "very-secure-password",
      unexpected: true,
    },
  ])("rejects invalid registration payloads", async (body) => {
    const response = await app().request("/v1/registrations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    expect(response.status).toBe(422);
  });
  test("returns RFC 9457-style not found response", async () => {
    const response = await app().request("/missing");
    expect(response.status).toBe(404);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });
  test("forwards auth requests and permits trusted CORS origins", async () => {
    const authRequests: Request[] = [];
    const registerUser = new RegisterUser({
      authenticator: new FakeAuthenticator(),
      userRepository: new FakeUserRepository(),
    });
    const webApp = createApp({
      registerUser,
      auth: {
        handler: (authRequest: Request) => {
          authRequests.push(authRequest);
          return new Response("auth");
        },
        options: { trustedOrigins: ["https://trusted.test"] },
      } as never,
      logger: { error() {} } as never,
    });
    const response = await webApp.request("/api/auth/session", {
      headers: { origin: "https://trusted.test" },
    });
    expect(await response.text()).toBe("auth");
    expect(authRequests).toHaveLength(1);

    const preflight = await webApp.request("/api/auth/session", {
      method: "OPTIONS",
      headers: {
        origin: "https://untrusted.test",
        "access-control-request-method": "POST",
      },
    });
    expect(preflight.headers.get("access-control-allow-origin")).toBeNull();
  });

  test("maps duplicate registration and logs unexpected failures", async () => {
    const repository = new FakeUserRepository();
    repository.users.push(
      new (await import("../../src/domain/user.ts")).User({
        id: "existing" as never,
        email: "user@example.com",
        name: "User",
        emailVerified: false,
        image: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    const duplicateApp = createApp({
      registerUser: new RegisterUser({
        authenticator: new FakeAuthenticator(),
        userRepository: repository,
      }),
      auth: { handler: () => new Response(), options: {} } as never,
      logger: { error() {} } as never,
    });
    expect(
      (
        await duplicateApp.request("/v1/registrations", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "user@example.com",
            name: "User",
            password: "very-secure-password",
          }),
        })
      ).status,
    ).toBe(409);

    const errors: unknown[] = [];
    const failingApp = createApp({
      registerUser: { execute: async () => Promise.reject(new Error("boom")) } as never,
      auth: { handler: () => new Response(), options: {} } as never,
      logger: { error: (...args: unknown[]) => errors.push(args) } as never,
    });
    const failed = await failingApp.request("/v1/registrations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "user@example.com",
        name: "User",
        password: "very-secure-password",
      }),
    });
    expect(failed.status).toBe(500);
    expect(errors).toHaveLength(1);
  });
});
