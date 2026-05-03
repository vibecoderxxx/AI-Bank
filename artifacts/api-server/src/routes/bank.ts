import { Router, type IRouter } from "express";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { db, transfers, users } from "@workspace/db";
import { CreateTransferBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";
import { centsToEuros, eurosToCents, toAccount } from "./bank-helpers";

const router: IRouter = Router();

router.get("/me", requireAuth, async (req, res) => {
  // Re-read user to get the freshest balance.
  const rows = await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1);
  const user = rows[0];
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json(toAccount(user));
});

router.get("/transactions", requireAuth, async (req, res) => {
  const me = req.user!;
  const rows = await db
    .select({
      transfer: transfers,
      fromName: sql<string>`from_user.name`,
      toName: sql<string>`to_user.name`,
    })
    .from(transfers)
    .innerJoin(sql`${users} AS from_user`, sql`from_user.id = ${transfers.fromUserId}`)
    .innerJoin(sql`${users} AS to_user`, sql`to_user.id = ${transfers.toUserId}`)
    .where(or(eq(transfers.fromUserId, me.id), eq(transfers.toUserId, me.id)))
    .orderBy(desc(transfers.createdAt))
    .limit(200);

  const result = rows.map(({ transfer, fromName, toName }) => {
    const isCredit = transfer.toUserId === me.id;
    return {
      id: transfer.id,
      type: isCredit ? "credit" : "debit",
      amount: isCredit
        ? centsToEuros(transfer.amountCents)
        : -centsToEuros(transfer.amountCents),
      description: transfer.description,
      counterpartyName: isCredit ? fromName : toName,
      counterpartyIban: isCredit ? transfer.fromIban : transfer.toIban,
      createdAt: transfer.createdAt.toISOString(),
    };
  });
  res.json(result);
});

router.post("/transfers", requireAuth, async (req, res) => {
  const parsed = CreateTransferBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid input" });
    return;
  }
  const me = req.user!;
  const toIban = parsed.data.toIban.replace(/\s+/g, "").toUpperCase();
  const description = parsed.data.description?.trim() ?? "";
  const amountCents = eurosToCents(parsed.data.amount);

  if (!Number.isFinite(amountCents) || amountCents <= 0) {
    res.status(400).json({ error: "Amount must be greater than zero" });
    return;
  }
  if (toIban === me.iban.replace(/\s+/g, "").toUpperCase()) {
    res.status(422).json({ error: "You cannot send money to your own account" });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const recipientRows = await tx
        .select()
        .from(users)
        .where(eq(users.iban, toIban))
        .limit(1);
      const recipient = recipientRows[0];
      if (!recipient) {
        return { error: "not_found" as const };
      }

      const senderRows = await tx
        .select()
        .from(users)
        .where(eq(users.id, me.id))
        .limit(1);
      const sender = senderRows[0];
      if (!sender) {
        return { error: "sender_missing" as const };
      }

      if (sender.balanceCents < amountCents) {
        return { error: "insufficient" as const };
      }

      await tx
        .update(users)
        .set({ balanceCents: sender.balanceCents - amountCents })
        .where(eq(users.id, sender.id));
      await tx
        .update(users)
        .set({ balanceCents: recipient.balanceCents + amountCents })
        .where(eq(users.id, recipient.id));

      const inserted = await tx
        .insert(transfers)
        .values({
          fromUserId: sender.id,
          toUserId: recipient.id,
          fromIban: sender.iban,
          toIban: recipient.iban,
          amountCents,
          description,
        })
        .returning();

      return {
        transfer: inserted[0],
        recipient,
        newSenderBalance: sender.balanceCents - amountCents,
      };
    });

    if ("error" in result) {
      if (result.error === "not_found") {
        res.status(404).json({ error: "No account found for that IBAN" });
        return;
      }
      if (result.error === "insufficient") {
        res.status(422).json({ error: "Insufficient funds" });
        return;
      }
      res.status(500).json({ error: "Transfer failed" });
      return;
    }

    res.status(201).json({
      transaction: {
        id: result.transfer.id,
        type: "debit",
        amount: -centsToEuros(result.transfer.amountCents),
        description: result.transfer.description,
        counterpartyName: result.recipient.name,
        counterpartyIban: result.recipient.iban,
        createdAt: result.transfer.createdAt.toISOString(),
      },
      balance: centsToEuros(result.newSenderBalance),
    });
  } catch (err) {
    req.log.error({ err }, "transfer failed");
    res.status(500).json({ error: "Transfer failed" });
  }
});

export default router;
