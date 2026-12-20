import type { Application } from "express";
import { tenantRouter } from "./tenant";

export const registerRoutes = (app: Application) => {
  app.use("/tenant", tenantRouter);
};
