import { Repository, UnitOfWork } from "@aegis/domain/repository";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Database } from ".";

export class DrizzleClient {
  constructor(private readonly client: NodePgDatabase) {}

  get connection(): NodePgDatabase {
    return this.client;
  }

  transacting() {}
}

export class DrizzleRepository extends Repository {
  constructor(protected client: NodePgDatabase | null = null) {
    super();
  }

  transacting(transaction: NodePgDatabase | null): void {
    this.client = transaction;
  }

  protected get database(): Database {
    if (!this.client) {
      throw new Error("No transaction client available");
    }
    return this.client as Database;
  }
}

export class DrizzleUnitOfWork<
  Repositories extends Record<string, Repository>,
> extends UnitOfWork<Repositories> {
  private readonly repositories: Repositories;
  private readonly client: DrizzleClient;

  constructor(repositories: Repositories, client: DrizzleClient) {
    super();
    this.repositories = repositories;
    this.client = client;
  }

  transaction = async <T = unknown>(
    callback: (repositories: Repositories) => Promise<T>,
  ): Promise<T> => {
    return await this.client.connection.transaction(async (transaction) => {
      for (const repository of Object.values(this.repositories)) {
        repository.transacting(transaction);
      }

      return await callback(this.repositories);
    });
  };
}
