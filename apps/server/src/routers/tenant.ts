import {
  authMiddleware,
  permissionsMiddleware,
} from "@/contexts/shared/infrastructure/auth-middleware";
import {
  validateSchema,
  withSchema,
} from "@/contexts/shared/infrastructure/schema-middleware";
import { container } from "@/config/services";
import { Router } from "express";
import z from "zod";
import { RegisterTenant } from "../contexts/tenant/application/use-cases/register-tenant";
import { ExpressResponseBuilder } from "@/contexts/shared/infrastructure/express-response-builder";

export const tenantRouter = Router();

const registerTenant = container.get(RegisterTenant);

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
    const organization = req.organization!;
    const response = await registerTenant.register(
      body.tenantId,
      organization.id,
      user.id,
      body.displayName,
      body.primaryDomain,
      body.verifiedDomains,
    );

    return response.match(
      (data) => ExpressResponseBuilder.json(res, { url: data }),
      (error) => ExpressResponseBuilder.domainError(res, error, 400),
    );
  }),
);

