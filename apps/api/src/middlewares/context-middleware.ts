import type { Session, User } from "@taiyomoe/auth/server"
import type { Actor, Permissions } from "@taiyomoe/permissions"
import type { EvlogVariables } from "evlog/hono"
import type { TypedResponse } from "hono"
import type { ContentfulStatusCode } from "hono/utils/http-status"
import type { JSONParsed } from "hono/utils/types"
import type { z } from "zod"
import { createMiddleware } from "hono/factory"
import type { Services } from "../services"
import type { apiErrorEnvelope } from "../utils/schemas"
import {
  type ErrorCode,
  type ErrorCodeWithoutDetails,
  type ErrorDetails,
  errors,
} from "../utils/errors"

// The envelope is defined once, by the schemas the OpenAPI document shows.
type ApiErrorEnvelope = z.infer<typeof apiErrorEnvelope>

type SuccessEnvelope<T> = Pick<ApiErrorEnvelope, "timestamp" | "requestId"> & {
  success: true
  data: T
}

type PaginatedEnvelope<T, M> = SuccessEnvelope<T> & { meta: M }

type ErrorEnvelope<C extends ErrorCode = ErrorCode> = Omit<ApiErrorEnvelope, "code"> & { code: C }

type ErrorStatus<C extends ErrorCode> = Extract<(typeof errors)[C]["code"], ContentfulStatusCode>

type JsonResponse<T, S extends ContentfulStatusCode> = Response &
  TypedResponse<JSONParsed<T>, S, "json">

type AppContext = {
  ok: {
    <T>(data: T): JsonResponse<SuccessEnvelope<T>, 200 | 201>
    <T, M extends Record<string, unknown>>(
      data: T,
      meta: M,
    ): JsonResponse<PaginatedEnvelope<T, M>, 200 | 201>
  }
  fail: {
    <C extends keyof ErrorDetails>(
      errorCode: C,
      details: ErrorDetails[C],
    ): JsonResponse<ErrorEnvelope<C>, ErrorStatus<C>>
    <C extends ErrorCodeWithoutDetails>(
      errorCode: C,
      details?: unknown,
    ): JsonResponse<ErrorEnvelope<C>, ErrorStatus<C>>
  }
}

/** What the middlewares learn about the request on its way to the handler. */
type RequestState = {
  user?: User
  session?: Session["session"]
  actor?: Actor
  can?: Permissions
  errorCode?: ErrorCode
}

type AppContextVariables = EvlogVariables["Variables"] & Services & RequestState

declare module "hono" {
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface Context extends AppContext {}
  // oxlint-disable-next-line typescript/consistent-type-definitions
  interface ContextVariableMap extends AppContextVariables {}
}

/** Hands the services to every request and gives it `c.ok` and `c.fail`, the two envelopes. */
export const contextMiddleware = (services: Services) =>
  createMiddleware(async (c, next) => {
    const timestamp = new Date().toISOString()
    const logRequestId = c.get("log").getContext().requestId
    const requestId =
      typeof logRequestId === "string" && logRequestId !== "" ? logRequestId : crypto.randomUUID()

    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    for (const name of Object.keys(services) as Array<keyof Services>) {
      c.set(name, services[name])
    }

    function ok<T>(data: T): JsonResponse<SuccessEnvelope<T>, 200 | 201>
    function ok<T, M extends Record<string, unknown>>(
      data: T,
      meta: M,
    ): JsonResponse<PaginatedEnvelope<T, M>, 200 | 201>
    function ok(data: unknown, meta?: Record<string, unknown>) {
      c.status(c.req.method === "POST" ? 201 : 200)

      return c.json({
        success: true,
        data,
        ...(meta !== undefined ? { meta } : {}),
        timestamp,
        requestId,
      })
    }

    c.ok = ok

    c.fail = (errorCode: ErrorCode, details?: unknown) => {
      const error = errors[errorCode]

      c.set("errorCode", errorCode)
      c.status(error.code)

      const response: ErrorEnvelope = {
        success: false,
        code: errorCode,
        message: error.message,
        timestamp,
        requestId,
      }

      if (details !== undefined) {
        response.details = details
      }

      return c.json(response)
    }

    await next()
  })
