import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import rateLimit from "express-rate-limit";
import { db, sessions, users, newSessionExpiry } from "@workspace/db";
import { SignupBody, LoginBody } from "@workspace/api-zod";
import { generateIban, generateSessionToken, hashPassword, verifyPassword } from "../lib/auth";
import { requireAuth } from "../middlewares/requireAuth";
import { toAccount, SEED_BALANCE_CENTS } from "./bank-helpers";
import { seedDemoActivityForUser } from "./demo-seed";

const router: IRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many attempts, please try again later" },
});

// Lightweight existence check used by the mobile signup flow so we can
// route returning users straight to the login step instead of waiting
// for the final signUp() call to fail with "Email already in use".
router.post("/check-phone", authLimiter, async (req, res) => {
  const body = req.body as { email?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) {
    res.status(400).json({ error: "Email is required" });
    return;
  }
  try {
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    res.json({ exists: rows.length > 0 });
  } catch (err) {
    req.log.error({ err }, "check-phone failed");
    res.status(500).json({ error: "Could not check phone" });
  }
});

router.post("/signup", authLimiter, async (req, res) => {
  const parsed = SignupBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const { email, password, name } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Email already in use" });
      return;
    }

    const passwordHash = await hashPassword(password);

    // Try a few times in case of unique IBAN collision.
    let inserted: typeof users.$inferSelect | undefined;
    for (let attempt = 0; attempt < 5 && !inserted; attempt++) {
      const iban = generateIban();
      try {
        const rows = await db
          .insert(users)
          .values({
            email: normalizedEmail,
            passwordHash,
            name: name.trim(),
            iban,
            balanceCents: SEED_BALANCE_CENTS,
          })
          .returning();
        inserted = rows[0];
      } catch (err) {
        req.log.warn({ err, attempt }, "insert user failed, retrying");
      }
    }
    if (!inserted) {
      res.status(500).json({ error: "Could not create account, please try again" });
      return;
    }

    // Seed demo activity (transactions over the past two weeks). Re-read the
    // user afterwards so the returned balance reflects the seeded delta.
    let finalUser = inserted;
    try {
      await seedDemoActivityForUser(inserted);
      const refreshed = await db
        .select()
        .from(users)
        .where(eq(users.id, inserted.id))
        .limit(1);
      if (refreshed[0]) finalUser = refreshed[0];
    } catch (err) {
      req.log.warn({ err, userId: inserted.id }, "demo activity seeding failed");
    }

    const token = generateSessionToken();
    await db.insert(sessions).values({ token, userId: inserted.id, expiresAt: newSessionExpiry() });

    res.status(201).json({ token, user: toAccount(finalUser) });
  } catch (err) {
    req.log.error({ err }, "signup failed");
    res.status(500).json({ error: "Could not create account" });
  }
});

router.post("/login", authLimiter, async (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { email, password } = parsed.data;
  const normalizedEmail = email.trim().toLowerCase();

  try {
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);
    const user = rows[0];
    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }
    const token = generateSessionToken();
    await db.insert(sessions).values({ token, userId: user.id, expiresAt: newSessionExpiry() });
    res.json({ token, user: toAccount(user) });
  } catch (err) {
    req.log.error({ err }, "login failed");
    res.status(500).json({ error: "Could not log in" });
  }
});

router.post("/logout", requireAuth, async (req, res) => {
  try {
    if (req.sessionToken) {
      await db.delete(sessions).where(eq(sessions.token, req.sessionToken));
    }
    res.status(204).end();
  } catch (err) {
    req.log.error({ err }, "logout failed");
    res.status(500).json({ error: "Could not log out" });
  }
});

export default router;
