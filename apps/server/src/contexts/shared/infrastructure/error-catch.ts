import type { NextFunction, Request, Response } from "express";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  console.error("Error on request execution", err);

  return res.json({ message: "Internal Server Error" }).status(500);
}

