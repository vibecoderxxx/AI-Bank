import type { User } from "@workspace/db";

export const SEED_BALANCE_CENTS = 682_000; // €6,820.00 demo seed

export function centsToEuros(cents: number): number {
  return Math.round(cents) / 100;
}

export function eurosToCents(amount: number): number {
  return Math.round(amount * 100);
}

export function toAccount(user: User) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    iban: user.iban,
    balance: centsToEuros(user.balanceCents),
  };
}
