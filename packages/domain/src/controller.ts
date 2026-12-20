import type { DomainError } from "./error";

export type ControllerMethods = "post" | "put" | "get" | "patch" | "delete";
export type ControllerPath = `/${string}`;

export interface ControllerContext<
  B = unknown,
  P = Record<string, string>,
  Q = Record<string, string | string[] | undefined>,
  H = Record<string, string | string[] | undefined>,
> {
  requestId: string;
  body: B;
  params: P;
  query: Q;
  headers: H;
  signal: AbortSignal;
}
export interface AuthenticatedControllerContext<
  TUser = unknown,
  B = unknown,
  P = Record<string, string>,
  Q = Record<string, string | string[] | undefined>,
  H = Record<string, string | string[] | undefined>,
> extends ControllerContext<B, P, Q, H> {
  user: TUser;
}

export type JsonResponse<T = unknown> = {
  code: number;
  message?: string;
  body?: T;
};

export type AuthUser = {
  userId: string;
  organizationId: string;
};

export abstract class ControllerResponse<T = unknown> {
  abstract toJSON(): JsonResponse<T>;
}

export abstract class Middleware {
  abstract run(ctx: ControllerContext): Promise<ControllerContext>;
}

export abstract class Controller<
  B = unknown,
  P = Record<string, string>,
  Q = Record<string, string | string[] | undefined>,
  R = unknown,
> {
  protected middlewares: Middleware[] = [];

  abstract get name(): string;
  abstract get method(): ControllerMethods;
  abstract get path(): ControllerPath;

  abstract handle(
    context: ControllerContext<B, P, Q>,
  ): Promise<ControllerResponse<R>>;
}

export abstract class AuthenticatedController<
  TUser extends AuthUser = AuthUser,
  B = unknown,
  P = Record<string, string>,
  Q = Record<string, string | string[] | undefined>,
  R = unknown,
> {
  abstract name(): string;
  abstract method(): ControllerMethods;
  abstract path(): ControllerPath;
  abstract handle(
    context: AuthenticatedControllerContext<TUser, B, P, Q>,
  ): Promise<ControllerResponse<R>>;
}

export class JsonControllerResponse<T> extends ControllerResponse<T> {
  constructor(private readonly value: T) {
    super();
  }
  toJSON(): JsonResponse<T> {
    return {
      code: 200,
      body: this.value,
    };
  }
}

export class OkControllerResponse extends ControllerResponse {
  toJSON(): JsonResponse {
    return {
      code: 200,
      message: "Ok",
    };
  }
}

export class DomainErrorControllerResponse extends ControllerResponse {
  constructor(
    private readonly error: DomainError,
    private readonly code: number,
  ) {
    super();
  }

  toJSON(): JsonResponse {
    return {
      code: this.code,
      message: this.error.message,
    };
  }
}

