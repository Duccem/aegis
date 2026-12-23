import type { PrimitiveTypes, Properties } from "./types";

export type CriteriaGroupFilter = "not" | "and" | "or";

export class Criteria<TEntity = Record<string, unknown>> {
  constructor(
    public readonly filters: Filter[],
    public readonly order?: Order,
    public readonly pagination?: Pagination,
    public readonly projection: Projection<TEntity> = Projection.all<TEntity>(),
    public readonly group: CriteriaGroupFilter = "and",
  ) {}

  toObject() {
    return {
      filters: this.filters.map((filter) => filter.toObject()),
      order: this.order?.toObject(),
      pagination: this.pagination?.toObject(),
      group: this.group,
    };
  }

  static fromValues(
    filters?: { attribute?: string; operator?: string; value?: any }[],
    order?: { order?: string; orderBy?: string },
    pag?: { limit?: number; offset?: number },
    projection?: string[],
    group?: string,
  ): Criteria {
    return new Criteria(
      filters
        ? filters.map((filter) =>
            Filter.fromValues(filter.attribute, filter.operator, filter.value),
          )
        : [],
      order ? Order.fromValues(order.orderBy, order.order) : Order.default(),
      pag ? Pagination.fromValues(pag.limit, pag.offset) : Pagination.default(),
      projection ? Projection.from(projection) : Projection.all(),
      group ? (group as CriteriaGroupFilter) : "and",
    );
  }
}

export enum Operators {
  eq = "eq",
  ne = "ne",
  lt = "lt",
  gt = "gt",
  lte = "lte",
  gte = "gte",
  in = "in",
  nin = "nin",
  like = "like",
  nlike = "nlike",
}

export class Filter {
  constructor(
    public readonly attribute: string,
    public readonly operator: Operators,
    public readonly value: PrimitiveTypes,
  ) {
    this.validate();
  }

  toObject() {
    return {
      attribute: this.attribute,
      operator: this.operator,
      value: this.value,
    };
  }

  private validate() {
    if (!this.attribute) {
      throw new AttributeInvalidError();
    }
  }

  static fromValues(attribute?: string, operator?: string, value?: any): Filter {
    return new Filter(
      attribute ?? "",
      (operator as Operators) ?? "eq",
      (value as PrimitiveTypes) ?? undefined,
    );
  }
}

export class Pagination {
  constructor(
    public readonly limit: number,
    public readonly offset: number,
  ) {}

  toObject() {
    return {
      limit: this.limit,
      offset: this.offset,
    };
  }

  static fromValues(limit?: number, offset?: number): Pagination {
    return new Pagination(limit ?? 10, offset ?? 0);
  }

  static default(): Pagination {
    return new Pagination(10, 0);
  }
}

export type OrderDirection = "desc" | "asc";
export class Order {
  constructor(
    public readonly orderBy: string,
    public readonly order: OrderDirection,
  ) {}

  toObject() {
    return {
      order: this.order,
      orderBy: this.orderBy,
    };
  }

  static fromValues(orderBy?: string, order?: string): Order {
    return new Order(orderBy ?? "id", (order as OrderDirection) ?? "asc");
  }

  static default(): Order {
    return new Order("id", "asc");
  }
}

export class Projection<TEntity = Record<string, unknown>> {
  constructor(public readonly fields: ReadonlyArray<keyof TEntity & string> = []) {}

  isEmpty(): boolean {
    return this.fields.length === 0;
  }

  static all<TEntity>(): Projection<TEntity> {
    return new Projection<TEntity>([]);
  }

  static from<TEntity>(fields: ReadonlyArray<keyof TEntity & string>): Projection<TEntity> {
    return new Projection<TEntity>(fields);
  }
}

export type AttributeToColumnMap<TEntity> = Partial<
  Record<keyof Properties<TEntity> | "id", string>
>;

export class AttributeInvalidError extends Error {
  constructor() {
    super("The attribute name must be a string and be defined");
  }
}

