import { auth } from "@/config/services";
import type { BetterOrganization, BetterSession } from "@aegis/auth";
import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

declare global {
  namespace Express {
    interface Request {
      session?: BetterSession;
      organization?: BetterOrganization;
      memberRole?: string;
    }
  }
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.json({ message: "Unauthenticated" }).status(400);
    }

    const organization = await auth.api.getFullOrganization({
      headers: fromNodeHeaders(req.headers),
      query: {
        membersLimit: 0,
      },
    });

    if (!organization) {
      return res.json({ message: "Unauthenticated" }).status(400);
    }

    req.session = session;
    req.organization = organization;

    return next();
  } catch (error) {
    console.log("Error al verificar la session");
    return res.json({ message: "Session error" }).status(500);
  }
};

export function rolesMiddleware(...allowedRoles: string[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Verifica que exista una organización activa en la sesión
      if (!req.session?.session.activeOrganizationId) {
        return res.status(400).json({
          error: "No hay una organización activa en la sesión",
        });
      }

      const member = await auth.api.getActiveMemberRole({
        headers: fromNodeHeaders(req.headers),
      });

      if (!member?.role) {
        return res.status(403).json({
          error: "No perteneces a la organización activa",
        });
      }

      // En Better Auth un miembro puede tener múltiples roles separados por coma (ej. "admin,member")
      const userRoles = member.role.split(",").map((r) => r.trim());
      const hasRole = userRoles.some((r) => allowedRoles.includes(r));

      if (!hasRole) {
        return res.status(403).json({
          error: "No tienes el rol requerido en esta organización",
        });
      }

      req.memberRole = member.role;
      return next();
    } catch {
      return res.status(403).json({
        error: "No se pudo validar el rol en la organización",
      });
    }
  };
}

export function permissionsMiddleware(permissions: Record<string, string[]>) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await auth.api.hasPermission({
        headers: fromNodeHeaders(req.headers),
        body: { permissions },
      });

      if (!result?.success) {
        return res.status(403).json({ error: "Permisos insuficientes" });
      }

      return next();
    } catch {
      return res.status(403).json({ error: "Error al verificar permisos" });
    }
  };
}

