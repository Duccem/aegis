import type { Database } from "@aegis/db";
import * as schema from "@aegis/db/schema/auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import {
  bearer,
  lastLoginMethod,
  openAPI,
  organization,
} from "better-auth/plugins";
import { ac, roles } from "./roles";
import type Redis from "ioredis";
import { redisStorage } from "@better-auth/redis-storage";

export type AuthConfig = {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
  CORS_ORIGIN: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  MICROSOFT_CLIENT_ID: string;
  MICROSOFT_CLIENT_SECRET: string;
};

export function createAuth(
  env: AuthConfig,
  database: Database,
  redis: Redis,
  desktopOrigins: readonly string[] = [],
) {
  return betterAuth({
    database: drizzleAdapter(database, {
      provider: "pg",
      schema,
    }),
    secondaryStorage: redisStorage({
      client: redis,
      keyPrefix: "aegis-auth:",
    }),
    rateLimit: {
      enabled: true,
      storage: "secondary-storage",
      window: 15,
      max: 120,
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    trustedOrigins: [env.CORS_ORIGIN, ...desktopOrigins],
    emailAndPassword: {
      enabled: true,
      onPasswordReset: async ({ user }) => {
        console.log(`User: ${user.name} changed his password`);
      },
    },
    socialProviders: {
      google: {
        enabled: true,
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
      microsoft: {
        enabled: true,
        clientId: env.MICROSOFT_CLIENT_ID,
        clientSecret: env.MICROSOFT_CLIENT_SECRET,
        tenantId: "organizations",
        prompt: "select_account",
      },
    },
    hooks: {
      after: createAuthMiddleware(async (ctx) => {
        if (ctx.path.startsWith("/sign-up")) {
          console.log("Welcome email sent");
        }
      }),
    },
    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
        httpOnly: true,
      },
      database: {
        generateId: false,
      },
    },
    plugins: [
      organization({
        ac,
        roles,
        creatorRole: "admin",
        sendInvitationEmail: async ({ email }) => {
          console.log(`Invitation sent to this user ${email}`);
        },
        organizationHooks: {
          afterAcceptInvitation: async () => {
            console.log("User accepted invitation");
          },
          afterCreateOrganization: async () => {
            console.log("Organization created");
          },
          afterDeleteOrganization: async () => {
            console.log("Organization deleted");
          },
          afterRemoveMember: async () => {
            console.log("Member removed from organization");
          },
        },
      }),
      bearer(),
      lastLoginMethod(),
      openAPI(),
    ],
  });
}

export type BetterSession = ReturnType<typeof createAuth>["$Infer"]["Session"];
export type BetterUser = ReturnType<
  typeof createAuth
>["$Infer"]["Session"]["user"];
export type BetterOrganization = ReturnType<
  typeof createAuth
>["$Infer"]["ActiveOrganization"];

