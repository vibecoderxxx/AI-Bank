import type { Request, Response, NextFunction } from "express";
import { and, eq, gt, lt } from "drizzle-orm";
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
    const now = new Date();
    const rows = await db
      .select({ user: users, expiresAt: sessions.expiresAt })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.token, token), gt(sessions.expiresAt, now)))
      .limit(1);
    const row = rows[0];
    if (!row) {
      // Lazy cleanup: delete the row if it exists but is expired.
      await db
        .delete(sessions)
        .where(and(eq(sessions.token, token), lt(sessions.expiresAt, now)));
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
