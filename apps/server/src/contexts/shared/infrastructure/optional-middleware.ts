import type { NextFunction, Request, Response } from "express";

export const optional =
  (
    condition: (req: Request) => boolean,
    middleware: (
      req: Request,
      res: Response,
      next: NextFunction,
    ) => Promise<any>,
  ) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!condition(req)) return next();
    return middleware(req, res, next);
  };

