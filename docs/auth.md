# Authentication

On this project we use the better-auth framework to handle the authentication and authorization over the whole platform.

## Configuration

### Main

On the package `/packages/auth` we have the configuration for the whole authentication, the roles and permissions and the hooks on the auth process.

### Roles and permissions

The role system allow the application to handle permissions for each level of privileges under an organization.

#### Roles:

- **Admin**: Has the most of the permissions and powers.
- **Analyst**: Has the power to see the incidents and the data about the historical performance of the shield.
- **Manager**: Has the ability to see the details of each person that has involved on a breach and apply rules to assign trainings.

### Hooks

The hooks are functions that perform calls to the main server for actions that are related on the life cycle of the auth module.

## Implementation on backend

### Middlewares

There are 3 middlewares implemented to use with express js framework for the routes inside the server application `/apps/server/src/middlewares/auth-middleware.ts`, those middlewares allow to determine if the request origin its authenticated and if its authorized to perform that action.

#### Example:

```typescript
tenantRouter.post(
  "/tenant",
  authMiddleware,
  permissionsMiddleware({ tenant: ["create"] }),
  async (req, res) => {
    const registerTenant = container.getContainer().get(RegisterTenant);
    const body = req.body;
    const user = req.session?.user!;
    const orgId = req.organization?.id!;

    const response = await registerTenant.register(
      body.tenantId,
      orgId,
      user.id,
      body.displayName,
      body.primaryDomain,
      body.verifiedDomains,
    );

    return response.match(
      (url) => ExpressResponseBuilder.json(res, { url }),
      (error) => ExpressResponseBuilder.domainError(res, error, 400),
    );
  },
);
```

