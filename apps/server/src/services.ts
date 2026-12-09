import { createAuth } from "@aegis/auth";
import { createDb } from "@aegis/db";

import { ENV } from "./env.server";

export const db = createDb(ENV);
export const auth = createAuth(ENV, db);
