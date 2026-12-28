export const CUSTOMER_SESSION_COOKIE = "ssm_customer_session";
export const ADMIN_SESSION_COOKIE = "ssm_admin_session";
export const CUSTOMER_ACCOUNT_PREFIX = "customer_account:";
export const CUSTOMER_SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export interface CustomerSessionPayload {
  id: string;
  name: string;
  phone: string;
  exp: number; // unix timestamp in seconds
}

export interface CustomerAccountRecord {
  id: string;
  name: string;
  phone: string; // normalized 10-digit Indian mobile
  city: string;
  passwordHash: string;
  blocked: boolean;
  createdAt: string;
  lastLoginAt: string;
  loginCount: number;
}

export type PublicCustomerAccount = Omit<CustomerAccountRecord, "passwordHash">;

export function normalizeIndianPhone(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return digits;
}

export function sanitizeNextPath(nextPath?: string | null): string {
  const v = (nextPath || "").trim();
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/login")) {
    return "/";
  }
  return v;
}

function getCustomerSecret(): string {
  return (
    process.env.CUSTOMER_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "suraj-studio-mohandra-customer-auth-2026"
  );
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const ab = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(ab).set(bytes);
  return ab;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(secretValue: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyBytes = enc.encode(secretValue);
  return crypto.subtle.importKey(
    "raw",
    toArrayBuffer(keyBytes),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signCustomerToken(
  payload: Omit<CustomerSessionPayload, "exp">,
  ttlSeconds = CUSTOMER_SESSION_MAX_AGE
): Promise<string> {
  const fullPayload: CustomerSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const enc = new TextEncoder();
  const payloadB64 = bytesToBase64Url(enc.encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey(getCustomerSecret());
  const sigBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    toArrayBuffer(enc.encode(payloadB64))
  );
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifyCustomerToken(
  token?: string | null
): Promise<CustomerSessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const enc = new TextEncoder();
    const key = await importHmacKey(getCustomerSecret());
    const sigBytes = base64UrlToBytes(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      toArrayBuffer(sigBytes),
      toArrayBuffer(enc.encode(payloadB64))
    );
    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(jsonStr) as Partial<CustomerSessionPayload>;
    if (
      !parsed ||
      typeof parsed.id !== "string" ||
      typeof parsed.phone !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;

    return {
      id: parsed.id,
      name: String(parsed.name || "Customer"),
      phone: parsed.phone,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export async function hasValidAdminSessionEdge(token?: string | null): Promise<boolean> {
  const adminSecret = process.env.ADMIN_SESSION_SECRET;
  if (!adminSecret || !token || !token.includes(".")) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  try {
    const enc = new TextEncoder();
    const key = await importHmacKey(adminSecret);
    const sigBytes = base64UrlToBytes(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      toArrayBuffer(sigBytes),
      toArrayBuffer(enc.encode(payloadB64))
    );
    if (!valid) return false;

    const jsonStr = new TextDecoder().decode(base64UrlToBytes(payloadB64));
    const parsed = JSON.parse(jsonStr) as { exp?: number };
    return typeof parsed?.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}