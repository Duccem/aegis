export abstract class Result<R = void, E = Error> {
  protected constructor() {}

  abstract isSuccess(): this is Success<R>;

  abstract isFailure(): this is Failure<E>;

  static success(): Success<void>;
  static success<R>(value: R): Success<R>;
  static success<R>(value?: R): Success<R | void> {
    return new Success(value as R);
  }

  static failure<E>(error: E): Failure<E> {
    return new Failure<E>(error);
  }

  match<U, B>(onSuccess: (value: R) => U, onFail: (error: E) => B): U | B {
    if (this.isSuccess()) {
      return onSuccess(this.value);
    }
    if (this.isFailure()) {
      return onFail(this.error);
    }
    return undefined as never;
  }

  map<U>(fn: (value: R) => U): Result<U, E> {
    return this.match(
      (value) => Result.success(fn(value)),
      (error) => Result.failure(error),
    );
  }

  orElse(defaultValue: R): R {
    return this.match(
      (value) => value,
      () => defaultValue,
    );
  }

  orThrow(e: E): R {
    return this.match(
      (value) => value,
      (error) => {
        if (e) throw e;
        throw error;
      },
    );
  }

  static run<R, E>(closure: () => R): Result<R | void, E> {
    try {
      const result = closure();
      return Result.success(result);
    } catch (error) {
      return Result.failure(error as E);
    }
  }

  static async runPromise<R, E>(
    closure: () => Promise<R>,
  ): Promise<Result<R | void, E>> {
    try {
      const result = await closure();
      return Result.success(result);
    } catch (error) {
      return Result.failure(error as E);
    }
  }
}

export class Success<R = void> extends Result<R, never> {
  constructor(public readonly value: R) {
    super();
  }

  isSuccess(): this is Success<R> {
    return true;
  }

  isFailure(): this is Failure<never> {
    return false;
  }
}

export class Failure<E = Error> extends Result<never, E> {
  constructor(public readonly error: E) {
    super();
  }

  isSuccess(): this is Success<never> {
    return false;
  }

  isFailure(): this is Failure<E> {
    return true;
  }
}

export function ok<R>(value: R): Result<R | void, never> {
  return Result.success(value);
}

export function failure<E>(error: E): Result<never, E> {
  return Result.failure(error);
}

