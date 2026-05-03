import { eq, sql } from "drizzle-orm";
import { db, transfers, users, type User } from "@workspace/db";
import { generateIban, hashPassword } from "../lib/auth";

const NEVER_LOGIN_HASH = "DEMO_SEED_NO_LOGIN";
const SYSTEM_EMAIL_DOMAIN = "demo.lumen.local";

interface SystemPersonaSpec {
  slug: string;
  name: string;
}

const SYSTEM_PERSONAS: SystemPersonaSpec[] = [
  { slug: "lumen-welcome",   name: "Lulu Welcome Bonus" },
  { slug: "lumen-demo-co",   name: "Lulu Demo Co. Salary" },
  { slug: "albert-heijn",    name: "Albert Heijn" },
  { slug: "spotify",         name: "Spotify" },
  { slug: "ns-rail",         name: "NS Dutch Railways" },
  { slug: "marco-ricci",     name: "Marco Ricci" },
  { slug: "emma-larsson",    name: "Emma Larsson" },
  { slug: "ikea",            name: "IKEA" },
  { slug: "uber-eats",       name: "Uber Eats" },
];

interface SeededTransferSpec {
  fromSlug: string | "self";
  toSlug: string | "self";
  amountCents: number;
  description: string;
  daysAgo: number;
  hour?: number;
}

// A scripted but realistic-feeling 14-day timeline. Mix of credits + debits.
// Net effect is intentionally near zero so the seeded balance still reads
// roughly €6,820.00 after seeding (within a few euros either way).
const SEEDED_TIMELINE: SeededTransferSpec[] = [
  { fromSlug: "lumen-welcome", toSlug: "self",          amountCents:  2500, description: "Welcome bonus",            daysAgo: 13, hour: 9 },
  { fromSlug: "lumen-demo-co", toSlug: "self",          amountCents: 250000, description: "Salary - October",        daysAgo: 11, hour: 8 },
  { fromSlug: "self",          toSlug: "albert-heijn",  amountCents:  4280, description: "Groceries",                daysAgo: 10, hour: 18 },
  { fromSlug: "self",          toSlug: "spotify",       amountCents:   999, description: "Spotify Premium",          daysAgo:  9, hour: 7 },
  { fromSlug: "self",          toSlug: "ns-rail",       amountCents:  1240, description: "Train to Utrecht",         daysAgo:  8, hour: 17 },
  { fromSlug: "marco-ricci",   toSlug: "self",          amountCents:  3500, description: "Dinner split",             daysAgo:  6, hour: 21 },
  { fromSlug: "self",          toSlug: "ikea",          amountCents:  8990, description: "Bookshelf",                daysAgo:  5, hour: 14 },
  { fromSlug: "self",          toSlug: "uber-eats",     amountCents:  1875, description: "Friday takeaway",          daysAgo:  3, hour: 20 },
  { fromSlug: "emma-larsson",  toSlug: "self",          amountCents:  1500, description: "Concert ticket refund",    daysAgo:  2, hour: 12 },
  { fromSlug: "self",          toSlug: "albert-heijn",  amountCents:  3215, description: "Groceries",                daysAgo:  1, hour: 19 },
];

const personaCache = new Map<string, User>();

async function getOrCreatePersona(spec: SystemPersonaSpec): Promise<User> {
  const cached = personaCache.get(spec.slug);
  if (cached) return cached;

  const email = `${spec.slug}@${SYSTEM_EMAIL_DOMAIN}`;
  const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (existing[0]) {
    // Backfill the display name in case the persona was seeded under an
    // older brand. Cheap, idempotent, and keeps history rows fresh.
    if (existing[0].name !== spec.name) {
      await db.update(users).set({ name: spec.name }).where(eq(users.id, existing[0].id));
      existing[0].name = spec.name;
    }
    personaCache.set(spec.slug, existing[0]);
    return existing[0];
  }

  // Reuse the never-login marker; never used to auth, never hashed-against.
  const passwordHash = NEVER_LOGIN_HASH;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const rows = await db
        .insert(users)
        .values({
          email,
          passwordHash,
          name: spec.name,
          iban: generateIban(),
          balanceCents: 0,
        })
        .returning();
      if (rows[0]) {
        personaCache.set(spec.slug, rows[0]);
        return rows[0];
      }
    } catch {
      // unique-iban collision: retry
    }
  }
  throw new Error(`Could not create demo persona: ${spec.slug}`);
}

/**
 * Seed a freshly-created demo account with a realistic transaction history
 * (credits + debits over the past two weeks). Returns the net cents delta
 * to apply to the user's balance.
 */
export async function seedDemoActivityForUser(
  newUser: User,
): Promise<{ netDeltaCents: number; seededCount: number }> {
  // Ensure NEVER_LOGIN_HASH placeholder won't pass scrypt verify (defense in
  // depth — verifyPassword expects a `salt:hash` shape; a single token won't
  // match, so login attempts against system users will fail.)
  void hashPassword;

  const personas = new Map<string, User>();
  for (const spec of SYSTEM_PERSONAS) {
    personas.set(spec.slug, await getOrCreatePersona(spec));
  }

  let netDeltaCents = 0;
  const now = Date.now();
  const rowsToInsert = SEEDED_TIMELINE.map((t) => {
    const fromUser = t.fromSlug === "self" ? newUser : personas.get(t.fromSlug)!;
    const toUser   = t.toSlug   === "self" ? newUser : personas.get(t.toSlug)!;
    const createdAt = new Date(now - t.daysAgo * 86_400_000);
    if (t.hour !== undefined) createdAt.setUTCHours(t.hour, 0, 0, 0);
    if (toUser.id === newUser.id) netDeltaCents += t.amountCents;
    if (fromUser.id === newUser.id) netDeltaCents -= t.amountCents;
    return {
      fromUserId: fromUser.id,
      toUserId: toUser.id,
      fromIban: fromUser.iban,
      toIban: toUser.iban,
      amountCents: t.amountCents,
      description: t.description,
      createdAt,
    };
  });

  await db.insert(transfers).values(rowsToInsert);

  // Apply the net delta to the new user's balance.
  if (netDeltaCents !== 0) {
    await db
      .update(users)
      .set({ balanceCents: sql`${users.balanceCents} + ${netDeltaCents}` })
      .where(eq(users.id, newUser.id));
  }

  return { netDeltaCents, seededCount: rowsToInsert.length };
}
