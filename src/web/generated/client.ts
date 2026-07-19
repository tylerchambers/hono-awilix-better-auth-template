import { makeApi, Zodios, type ZodiosOptions } from "@zodios/core";
import { z } from "zod";

const HealthResponse = z.object({ status: z.string() }).strict().readonly();
const RegisterUserRequest = z
  .object({
    email: z.string().max(320).email(),
    name: z.string().min(1).max(100),
    password: z.string().min(12).max(128),
  })
  .strict()
  .readonly();
const RegisterUserResponse = z
  .object({ userId: z.string() })
  .strict()
  .readonly();
const Problem = z
  .object({
    type: z.string(),
    title: z.string(),
    status: z.number().int().gte(400).lte(599),
    detail: z.string().optional(),
  })
  .strict()
  .readonly();

export const schemas = {
  HealthResponse,
  RegisterUserRequest,
  RegisterUserResponse,
  Problem,
};

const endpoints = makeApi([
  {
    method: "get",
    path: "/health",
    alias: "getHealth",
    requestFormat: "json",
    response: z.object({ status: z.string() }).strict().readonly(),
  },
  {
    method: "post",
    path: "/v1/registrations",
    alias: "registerUser",
    requestFormat: "json",
    parameters: [
      {
        name: "body",
        type: "Body",
        schema: RegisterUserRequest,
      },
    ],
    response: z.object({ userId: z.string() }).strict().readonly(),
    errors: [
      {
        status: 409,
        description: `Email already registered`,
        schema: z.void(),
      },
      {
        status: 422,
        description: `Invalid request`,
        schema: z.void(),
      },
    ],
  },
]);

export const api = new Zodios(endpoints);

export function createApiClient(baseUrl: string, options?: ZodiosOptions) {
  return new Zodios(baseUrl, endpoints, options);
}
