# Criteria

The criteria pattern allow us to define our queries for the data using ubiquitous language, and stablish before hand the way that are use cases for the data.

## Filter

We have the filters that a array of elements that have a field, an operator and a value, that could be mapped to be use in the language thats needed for any implementation of data retrieving like a database, orm or external API

## Order

The order its compound for two elements, the order by attribute and the order itself (asc, desc) to indicate the way the elements should be presented

## Pagination

The pagination indicate the cursor or batch size for the elements group, these components have two elements, the limit that indicate the size of the list and the offset that indicate the cursor start to list.

## Projection

The projection (`Projection<TEntity>`) lets you specify which fields of the entity should be returned by a query instead of always loading every column. It is optional and defaults to `Projection.all<TEntity>()` (an empty field list, which selects all columns).

| Member | Description |
| --- | --- |
| `readonly fields: ReadonlyArray<keyof TEntity & string>` | Fields to include in the query result (defaults to `[]`). |
| `isEmpty(): boolean` | Returns `true` when no specific fields are set (select all). |
| `static all<TEntity>(): Projection<TEntity>` | Creates a projection representing all fields (`[]`). |
| `static from<TEntity>(fields): Projection<TEntity>` | Creates a projection limited to the specified entity fields. |

In the Drizzle layer (`packages/db/src/drizzle-criteria-converter.ts`), `toSelectColumns(projection)` converts the projection into a column selection object (`{ [column]: true }`). When `projection.isEmpty()` is `true`, it includes every column returned by `getColumns()`; otherwise it maps each field in `projection.fields` through `toColumn(field)` and throws if an attribute is unknown.

> **Note:** `Criteria.fromValues(filters, order, pag, projection, group)` accepts `projection?: string[]` as its 4th parameter (defaulting to `Projection.all()`). `Criteria.toObject()` currently omits `projection`.

## Group filter

The group filter its a flag that indicate the way that were gonna use to join the filters (and, or, not).

## Example

```typescript
import {
  Criteria,
  Filter,
  Operators,
  Order,
  Pagination,
  Projection,
} from "@aegis/domain/criteria";

export class UserAdminsCriteria extends Criteria {
  static build() {
    return new UserAdminsCriteria(
      [
        new Filter("role", Operators.eq, "admin"),
        new Filter("is_admin", Operators.eq, true),
        new Filter("is_premium", Operators.eq, true),
      ],
      new Order("createdAt", "desc"),
      new Pagination(50, 0),
      Projection.from(["id", "email", "displayName"]),
      "or",
    );
  }
}
```

Use `Projection.all()` when you want all fields, or pass a typed entity parameter (for example, `Projection.from<Tenant>(["id", "displayName"])`) to restrict field names to keys of that entity.

