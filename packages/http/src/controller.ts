import type { Request, Response } from "express";
import type { DomainError } from "@aegis/domain/error";
export abstract class Controller {
  protected abstract handler(req: Request, res: Response): Promise<void | any>;

  public async run(req: Request, res: Response): Promise<void> {
    try {
      await this.handler(req, res);
    } catch (error) {
      console.log(`[BaseController]: Uncaught controller error`);
      console.log(error);
      this.internalServerError(res);
    }
  }

  protected domainError(res: Response, error: DomainError, code: number) {
    return res.status(code).json({ error: error.toPrimitives() });
  }

  protected internalServerError(res: Response) {
    return res.status(500).json({ message: "Internal Error" });
  }

  protected json<JsonBody>(res: Response, data: JsonBody) {
    return res.status(200).json(data);
  }

  protected created(res: Response) {
    return res.status(201).json({});
  }

  protected ok(res: Response) {
    return res.status(200).json({});
  }
}

