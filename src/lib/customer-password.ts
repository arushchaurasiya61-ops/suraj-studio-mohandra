import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashCustomerPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyCustomerPassword(password: string, stored: string): boolean {
  const parts = (stored || "").split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hexHash] = parts;
  if (!salt || !hexHash) return false;
  try {
    const derived = scryptSync(password, salt, 64);
    const target = Buffer.from(hexHash, "hex");
    if (derived.length !== target.length) return false;
    return timingSafeEqual(derived, target);
  } catch {
    return false;
  }
}