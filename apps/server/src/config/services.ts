import { createAuth } from "@aegis/auth";
import { createDb } from "@aegis/db";
import { Redis } from "ioredis";

import { ENV } from "../env.server";
import { ServiceContainer } from "@aegis/di/container";

export const redis = new Redis({ host: ENV.REDIS_HOST, port: ENV.REDIS_PORT });
export const db = createDb(ENV);
export const auth = createAuth(ENV, db, redis);
export const container = new ServiceContainer();
