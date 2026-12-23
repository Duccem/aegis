# Criteria

The criteria pattern allow us to define our queries for the data using ubiquitous language, and stablish before hand the way that are use cases for the data.

## Filter

We have the filters that a array of elements that have a field, an operator and a value, that could be mapped to be use in the language thats needed for any implementation of data retrieving like a database, orm or external API

## Order

The order its compound for two elements, the order by attribute and the order itself (asc, desc) to indicate the way the elements should be presented

## Pagination

The pagination indicate the cursor or batch size for the elements group, these components have two elements, the limit that indicate the size of the list and the offset that indicate the cursor start to list.

## Group filter

The group filter its a flag that indicate the way that were gonna use to join the filters (and, or, not).

## Example

```typescript
export class UserAdminsCriteria extends Criteria {
  static build() {
    return new UserAdminsCriteria(
      [
        new Filter("role", "eq", "admin"),
        new Filter("is_admin", "eq", true),
        new Filter("is_premium", "eq", true),
      ],
      new Order("createdAt", "desc"),
      new Pagination(50, 0),
      "or",
    );
  }
}
```

