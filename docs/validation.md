# Validation

For schema validation the project is using `zod`, under several types of ways, primary validating the requests for integrity of the data.

## Implementation

There are two middlewares and helpers implemented to validate the request of each route separately, `/apps/server/src/middlewares/schema-middleware.ts` this middlewares validate and type the request body, query and params of the request.

### Example

```typescript
// src/routers/tenant.ts
const createTenantSchema = z.object({
  body: z.object({
    tenantId: z.string(),
    displayName: z.string(),
    primaryDomain: z.string(),
    verifiedDomains: z.array(z.string()),
    provider: z.string(),
  }),
});

tenantRouter.post(
  "/tenant",
  authMiddleware,
  permissionsMiddleware({ tenant: ["create"] }),
  validateSchema(createTenantSchema),
  withSchema(createTenantSchema, async (req, res) => {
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
      body.provider as MailProviders,
    );

    return response.match(
      (url) => ExpressResponseBuilder.json(res, { url }),
      (error) => ExpressResponseBuilder.domainError(res, error, 400),
    );
  }),
);
```
