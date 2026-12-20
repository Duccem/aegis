import type {
  NextFunction,
  Request,
  Response,
  ErrorRequestHandler,
} from "express";

export const errorHandlerMiddleware: ErrorRequestHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  console.error("Error on request execution", err);

  return res.json({ message: "Internal Server Error" }).status(500);
};

