export abstract class Repository {
  abstract transacting(client: unknown): void;
}

export type Transaction = unknown;

export abstract class UnitOfWork<
  Repositories extends Record<string, Repository>,
> {
  abstract transaction: <T = unknown>(
    callback: (repositories: Repositories) => Promise<T>,
  ) => Promise<T>;
}

export type Collection<T> = {
  data: T[];
  total: number;
};
