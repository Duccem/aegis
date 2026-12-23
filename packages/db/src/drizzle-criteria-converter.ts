import {
  Criteria,
  Operators,
  Projection,
  type AttributeToColumnMap,
  type Filter,
} from "@aegis/domain/criteria";
interface TransformerFunction<T, K> {
  (value: T): K;
}
export abstract class DrizzleCriteriaConverter {
  private filterOperators: Map<Operators, TransformerFunction<Filter, any>>;

  constructor() {
    this.filterOperators = new Map<Operators, TransformerFunction<Filter, any>>([
      [Operators.eq, this.equal],
      [Operators.ne, this.noEqual],
      [Operators.gt, this.greaterThan],
      [Operators.gte, this.greaterThanOrEqual],
      [Operators.lt, this.lessThan],
      [Operators.lte, this.lessThanOrEqual],
      [Operators.like, this.like],
      [Operators.nlike, this.notLike],
      [Operators.in, this.in],
      [Operators.nin, this.notIn],
    ]);
  }

  public toWhere(criteria: Criteria) {
    const filters = criteria.filters.map((filter) => {
      const transformer = this.filterOperators.get(filter.operator);

      if (transformer) {
        return transformer(filter);
      }

      throw new Error(`Unexpected operator value ${filter.operator}`);
    });
    if (criteria.group === "or") return { OR: filters };
    if (criteria.group === "not") return { NOT: filters };
    const returnWhere = {};

    for (const filter of filters) {
      Object.assign(returnWhere, filter);
    }

    return returnWhere;
  }

  public toOrder(criteria: Criteria) {
    const order = criteria.order;
    if (!order) {
      return { id: "asc" };
    }

    return {
      [order.orderBy]: order.order,
    };
  }

  public toPagination(criteria: Criteria) {
    const pagination = criteria.pagination;

    if (!pagination) {
      return { limit: 50, offset: 0 };
    }

    return pagination.toObject();
  }

  abstract getColumn(attribute: string): string | undefined;
  abstract getColumns(): string[];

  protected toColumn(attribute: string): { [x: string]: boolean } {
    const column = this.getColumn(attribute);

    if (!column) throw new Error("Not know attribute of this entity");

    return { [column]: true };
  }

  public toSelectColumns<T>(projection: Projection<T>) {
    const columns = {};
    if (projection.isEmpty()) {
      this.getColumns().forEach((field) => {
        Object.assign(columns, this.toColumn(field));
      });
    } else {
      projection.fields.forEach((field) => {
        Object.assign(columns, this.toColumn(field));
      });
    }
    return columns;
  }

  private equal(filter: Filter) {
    return {
      [filter.attribute]: filter.value,
    };
  }

  private noEqual(filter: Filter) {
    return {
      [filter.attribute]: {
        ne: filter.value,
      },
    };
  }

  private greaterThan(filter: Filter) {
    return {
      [filter.attribute]: {
        gt: filter.value,
      },
    };
  }

  private greaterThanOrEqual(filter: Filter) {
    return {
      [filter.attribute]: {
        gte: filter.value,
      },
    };
  }

  private lessThan(filter: Filter) {
    return {
      [filter.attribute]: {
        lt: filter.value,
      },
    };
  }

  private lessThanOrEqual(filter: Filter) {
    return {
      [filter.attribute]: {
        lte: filter.value,
      },
    };
  }

  private like(filter: Filter) {
    return {
      [filter.attribute]: {
        like: filter.value,
      },
    };
  }

  private notLike(filter: Filter) {
    return {
      [filter.attribute]: {
        notLike: filter.value,
      },
    };
  }

  private in(filter: Filter) {
    return {
      [filter.attribute]: {
        in: filter.value,
      },
    };
  }

  private notIn(filter: Filter) {
    return {
      [filter.attribute]: {
        notIn: filter.value,
      },
    };
  }
}

