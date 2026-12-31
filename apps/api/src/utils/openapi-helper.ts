import type { MiddlewareHandler, ValidationTargets } from "hono"
import type z from "zod"
import { resolver, uniqueSymbol } from "hono-openapi"
import { MAX_JSON_BODY_BYTES, MAX_MULTIPART_BODY_BYTES } from "./body-limits"
import { apiErrorEnvelope } from "./schemas"

const megabytes = (bytes: number) => `${bytes / 1024 / 1024} MB`

export const API_TITLE = "Taiyō API"

export const API_DESCRIPTION = [
  "Welcome to the Taiyō API, the API behind the Taiyō website. Everything the site does goes through these endpoints, so you can build your own app on top of them. Taiyō is open source: https://github.com/taiyomoe/taiyo.",
  "## Responses",
  "Every response is JSON wrapped in an envelope. A success has `success: true` and the payload in `data`; a failure has `success: false`, a stable error `code` and a human-readable `message`, plus `details` for validation errors. Both carry a `timestamp` and a `requestId` to quote when you report a problem.",
  "## Authentication",
  "Endpoints authenticate with the session cookie set when you sign in. Each endpoint ends its description with who can call it: **Authentication** says whether a session is needed, **Required roles** lists the roles allowed, and **Required access** names the resource-level access needed, such as being the owner of a list.",
  "## Pagination",
  "Paginated lists take `page` (from 1) and `perPage` query parameters and return `meta.page`, `meta.perPage` and `meta.total` next to `data`.",
  "## Limits",
  `A JSON request body larger than ${megabytes(MAX_JSON_BODY_BYTES)} fails with a 413 \`PAYLOAD_TOO_LARGE\`, whatever the endpoint. A multipart upload larger than ${megabytes(MAX_MULTIPART_BODY_BYTES)} fails the same way. Endpoints that are rate limited list their 429 \`RATE_LIMITED\` response.`,
].join("\n\n")

const GENERIC_RESPONSES: Record<number, string> = {
  401: "You are not signed in.",
  403: "You do not have permission to perform this action.",
  500: "An internal server error occurred.",
}

/**
 * Error responses of a route. `500` is always listed. Pass `true` for a status
 * to use its generic description, or a string to describe the route's own cases.
 */
export const getOpenApiResponses = (custom: Record<number, string | true> = {}) =>
  Object.fromEntries(
    Object.entries({ ...custom, 500: true }).map(([status, description]) => [
      status,
      {
        description:
          typeof description === "string" ? description : GENERIC_RESPONSES[Number(status)],
        content: { "application/json": { schema: resolver(apiErrorEnvelope) } },
      },
    ]),
  )

export const withRequestSpec = <TMiddleware extends MiddlewareHandler>(
  middleware: TMiddleware,
  target: keyof ValidationTargets,
  schema: z.ZodType,
) =>
  Object.assign(middleware, {
    [uniqueSymbol]: {
      target,
      ...resolver(schema),
      options: target === "form" ? { media: "multipart/form-data" } : {},
    },
  })
