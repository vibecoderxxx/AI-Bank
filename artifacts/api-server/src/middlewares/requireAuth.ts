import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { db, sessions, users, type User } from "@workspace/db";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
      sessionToken?: string;
    }
  }
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.header("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) {
    res.status(401).json({ error: "Authentication required" });
    return;
  }
  const token = match[1].trim();
  try {
    const rows = await db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(eq(sessions.token, token))
      .limit(1);
    const row = rows[0];
    if (!row) {
      res.status(401).json({ error: "Invalid or expired session" });
      return;
    }
    req.user = row.user;
    req.sessionToken = token;
    next();
  } catch (err) {
    req.log.error({ err }, "auth middleware failed");
    res.status(500).json({ error: "Internal error" });
  }
}
