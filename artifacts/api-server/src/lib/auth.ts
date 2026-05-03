import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (
  password: string | Buffer,
  salt: string | Buffer,
  keylen: number,
) => Promise<Buffer>;

const KEY_LEN = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = await scrypt(password, salt, KEY_LEN);
  return `${salt}:${buf.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hex] = stored.split(":");
  if (!salt || !hex) return false;
  const expected = Buffer.from(hex, "hex");
  const got = await scrypt(password, salt, KEY_LEN);
  if (got.length !== expected.length) return false;
  return timingSafeEqual(got, expected);
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("hex");
}

// Generate a Dutch-style IBAN: NL{2 check digits}LUMN{10 digits}.
// Check digits use the IBAN mod-97 algorithm.
export function generateIban(): string {
  const account = Array.from({ length: 10 }, () => Math.floor(Math.random() * 10)).join("");
  const bban = `LUMN${account}`;
  // Move country + "00" to end, then convert letters to digits and compute mod 97.
  const rearranged = `${bban}NL00`;
  const numeric = rearranged
    .split("")
    .map((c) => {
      const code = c.charCodeAt(0);
      if (code >= 48 && code <= 57) return c;
      return String(code - 55); // A=10 ... Z=35
    })
    .join("");
  // mod 97 over a long numeric string
  let remainder = 0;
  for (const ch of numeric) {
    remainder = (remainder * 10 + Number(ch)) % 97;
  }
  const check = 98 - remainder;
  const checkStr = check.toString().padStart(2, "0");
  return `NL${checkStr}${bban}`;
}
