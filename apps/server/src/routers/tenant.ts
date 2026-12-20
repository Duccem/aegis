import { ExpressResponseBuilder } from "@/utils/express-response-builder";
import {
  authMiddleware,
  permissionsMiddleware,
} from "@/middlewares/auth-middleware";
import { validateSchema, withSchema } from "@/middlewares/schema-middleware";
import { Router } from "express";
import z from "zod";
import { container } from "@/config/container";
import { RegisterTenant } from "@aegis/aegis/tenant/application/use-cases/register-tenant";

const registerTenant = container.get(RegisterTenant);

export const tenantRouter = Router();

const createTenantSchema = z.object({
  body: z.object({
    tenantId: z.string(),
    displayName: z.string(),
    primaryDomain: z.string(),
    verifiedDomains: z.array(z.string()),
  }),
});

tenantRouter.post(
  "/tenant",
  authMiddleware,
  permissionsMiddleware({ tenant: ["create"] }),
  validateSchema(createTenantSchema),
  withSchema(createTenantSchema, async (req, res) => {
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
  }),
);

