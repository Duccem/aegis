# Database

This project connects to a PostgresQL database using the drizzle orm, making the configuration and set up for the schema, client and implementation of adapters in its own package.

## Package

The configuration and code related with the database connection its located on the package @aegis/db on the folder `/packages/db` where is stored the schema, the migrations and the implementation for the ddd adapters.

## Schema

We are using the folder schema approach of drizzle on the folder `/packages/db/src/schema`. Each domain have his own schema file where its the definition for the tables and the relations for that domain or aggregate, the enums for the whole schema have its own file and helpers like the common columns have its own file too.

### Table example

```typescript
export const user = pgTable("user", {
  id: uuid("id").primaryKey().$defaultFn(v7),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});
```

### Enum Example

```typescript
export const mailProvider = pgEnum("mail_provider", ["microsoft", "google"]);
```

### Relation example

```typescript
export const authRelations = defineRelationsPart({ user, session, account, verification }, (r) => ({
  user: {
    sessions: r.many.session({
      from: r.user.id,
      to: r.session.userId,
    }),
    accounts: r.many.account({
      from: r.user.id,
      to: r.account.userId,
    }),
  },
  session: {
    user: r.one.user({
      from: r.session.userId,
      to: r.user.id,
    }),
  },
  account: {
    user: r.one.user({
      from: r.account.userId,
      to: r.user.id,
    }),
  },
}));
```

## Migrations

On the folder `/packages/db/src/migrations` are stored all the migrations of the schema that could be applied over the target database.

## Connection

The `/packages/db/src/index.ts` have the connection set up code for initialize the pool to the database and the `/packages/db/drizzle.config.ts` have the drizzle configuration for the cli and the migrations and other actions.

## Implementations

The implementations of the domain contracts like repository or event store are implementations that follow the structure of the Domain Driven Development framework of the project.

