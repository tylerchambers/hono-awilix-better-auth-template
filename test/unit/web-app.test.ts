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
});
