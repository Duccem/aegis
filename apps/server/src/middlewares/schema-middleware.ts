import type { Request, Response, NextFunction, RequestHandler } from "express";
import type { ParsedQs } from "qs";
import { z, type ZodObject, type ZodRawShape, type ZodType } from "zod";

export type RequestSchema = ZodObject<{
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}>;

type ExtractField<Shape extends ZodRawShape, Key extends string> =
  Shape extends Record<Key, infer Field extends ZodType>
    ? z.infer<Field>
    : never;

export type InferBody<T extends RequestSchema> =
  T extends ZodObject<infer Shape>
    ? [ExtractField<Shape, "body">] extends [never]
      ? unknown
      : ExtractField<Shape, "body">
    : unknown;

export type InferQuery<T extends RequestSchema> =
  T extends ZodObject<infer Shape>
    ? [ExtractField<Shape, "query">] extends [never]
      ? Record<string, unknown>
      : ExtractField<Shape, "query">
    : Record<string, unknown>;

export type InferParams<T extends RequestSchema> =
  T extends ZodObject<infer Shape>
    ? [ExtractField<Shape, "params">] extends [never]
      ? Record<string, string>
      : ExtractField<Shape, "params">
    : Record<string, string>;

// Para el handler tipado podemos exponer query ya transformado (ej. { complete: boolean })
export type ValidatedRequest<T extends RequestSchema> = Omit<
  Request<InferParams<T>, unknown, InferBody<T>, ParsedQs>,
  "query"
> & {
  query: InferQuery<T>;
};

// Para el middleware en Express, el 4.º genérico debe ser compatible con ParsedQs
export function validateSchema<T extends RequestSchema>(
  schema: T,
): RequestHandler<Record<string, string>, unknown, InferBody<T>, ParsedQs> {
  return (req, res, next) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      return res.status(400).json({
        error: "Datos de entrada inválidos",
        details: result.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      });
    }

    const parsed = result.data as {
      body?: InferBody<T>;
      query?: Record<string, unknown>;
      params?: Record<string, string>;
    };

    if (parsed.body !== undefined) {
      req.body = parsed.body as InferBody<T>;
    }
    if (parsed.query !== undefined) {
      Object.assign(req.query as Record<string, unknown>, parsed.query);
    }
    if (parsed.params !== undefined) {
      Object.assign(req.params as Record<string, string>, parsed.params);
    }

    return next();
  };
}

export function withSchema<T extends RequestSchema>(
  _schema: T,
  handler: (
    req: ValidatedRequest<T>,
    res: Response,
    next: NextFunction,
  ) => unknown | Promise<unknown>,
): RequestHandler<Record<string, string>, unknown, InferBody<T>, ParsedQs> {
  return (req, res, next) =>
    handler(req as unknown as ValidatedRequest<T>, res, next);
}

