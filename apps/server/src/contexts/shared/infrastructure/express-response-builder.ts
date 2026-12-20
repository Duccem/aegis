import { type Response } from "express";
import type { DomainError } from "@aegis/domain/error";
export class ExpressResponseBuilder {
  static domainError(res: Response, error: DomainError, code: number) {
    return res
      .status(code)
      .json({ error: error.toPrimitives(), message: error.message });
  }

  static internalServerError(res: Response) {
    return res.status(500).json({ message: "Internal Error" });
  }

  static json<JsonBody>(res: Response, data: JsonBody) {
    return res.status(200).json(data);
  }

  static created(res: Response) {
    return res.status(201).json({});
  }

  static ok(res: Response) {
    return res.status(200).json({});
  }
}

