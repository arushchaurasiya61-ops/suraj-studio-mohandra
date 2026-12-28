import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/supabase";
import {
  CUSTOMER_ACCOUNT_PREFIX,
  CUSTOMER_SESSION_COOKIE,
  CUSTOMER_SESSION_MAX_AGE,
  normalizeIndianPhone,
  signCustomerToken,
  verifyCustomerToken,
  type CustomerAccountRecord,
} from "@/lib/customer-session";
import {
  hashCustomerPassword,
  verifyCustomerPassword,
} from "@/lib/customer-password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const registerSchema = z.object({
  action: z.literal("register"),
  name: z.string().trim().min(2, "Kripya apna poora naam daalein.").max(100),
  phone: z.string().trim().min(10, "10-digit mobile number daalein.").max(20),
  city: z.string().trim().max(100).optional().default(""),
  password: z
    .string()
    .min(4, "Password kam se kam 4 akshar ya digits ka rakhein.")
    .max(64),
});

const loginSchema = z.object({
  action: z.literal("login"),
  phone: z.string().trim().min(10, "10-digit mobile number daalein.").max(20),
  password: z.string().min(1, "Password daalein.").max(64),
});

function attachSessionCookie(res: NextResponse, token: string) {
  res.cookies.set({
    name: CUSTOMER_SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CUSTOMER_SESSION_MAX_AGE,
  });
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
    const session = await verifyCustomerToken(token);
    if (!session) {
      return NextResponse.json({ authenticated: false, customer: null });
    }
    return NextResponse.json({
      authenticated: true,
      customer: {
        id: session.id,
        name: session.name,
        phone: session.phone,
      },
    });
  } catch {
    return NextResponse.json({ authenticated: false, customer: null });
  }
}

export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => ({}));

    if (raw?.action === "logout") {
      const res = NextResponse.json({ ok: true });
      res.cookies.set({
        name: CUSTOMER_SESSION_COOKIE,
        value: "",
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
      });
      return res;
    }

    if (raw?.action === "register") {
      const parsed = registerSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid registration details." },
          { status: 400 }
        );
      }

      const phone = normalizeIndianPhone(parsed.data.phone);
      if (phone.length !== 10) {
        return NextResponse.json(
          { error: "Kripya sahi 10-digit mobile number daalein." },
          { status: 400 }
        );
      }

      const key = `${CUSTOMER_ACCOUNT_PREFIX}${phone}`;
      const { data: existing } = await db()
        .from("settings")
        .select("value")
        .eq("key", key)
        .maybeSingle();

      if (existing?.value) {
        return NextResponse.json(
          {
            error:
              "Is mobile number se account pehle se bana hai. Kripya Customer Login tab se login karein.",
          },
          { status: 409 }
        );
      }

      const now = new Date().toISOString();
      const record: CustomerAccountRecord = {
        id: randomUUID(),
        name: parsed.data.name,
        phone,
        city: parsed.data.city || "",
        passwordHash: hashCustomerPassword(parsed.data.password),
        blocked: false,
        createdAt: now,
        lastLoginAt: now,
        loginCount: 1,
      };

      const { error } = await db().from("settings").upsert(
        { key, value: record, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);

      const token = await signCustomerToken({
        id: record.id,
        name: record.name,
        phone: record.phone,
      });

      const res = NextResponse.json(
        {
          ok: true,
          customer: {
            id: record.id,
            name: record.name,
            phone: record.phone,
          },
        },
        { status: 201 }
      );
      attachSessionCookie(res, token);
      return res;
    }

    // Login flow
    const parsed = loginSchema.safeParse({ ...raw, action: "login" });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login details." },
        { status: 400 }
      );
    }

    const phone = normalizeIndianPhone(parsed.data.phone);
    if (phone.length !== 10) {
      return NextResponse.json(
        { error: "Kripya sahi 10-digit mobile number daalein." },
        { status: 400 }
      );
    }

    const key = `${CUSTOMER_ACCOUNT_PREFIX}${phone}`;
    const { data: row, error: fetchErr } = await db()
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);

    const account = row?.value as CustomerAccountRecord | undefined;
    if (!account || !account.passwordHash) {
      return NextResponse.json(
        {
          error:
            "Is mobile number par koi account nahi mila. Pehle 'New Account' tab par register karein.",
        },
        { status: 401 }
      );
    }

    if (account.blocked) {
      return NextResponse.json(
        {
          error:
            "Aapka account temporarily blocked hai. Kripya Suraj Studio se sampark karein.",
        },
        { status: 403 }
      );
    }

    const okPw = verifyCustomerPassword(parsed.data.password, account.passwordHash);
    if (!okPw) {
      return NextResponse.json(
        { error: "Galat password! Dobara check karein ya Studio se reset karwayein." },
        { status: 401 }
      );
    }

    const now = new Date().toISOString();
    const updated: CustomerAccountRecord = {
      ...account,
      lastLoginAt: now,
      loginCount: Number(account.loginCount || 0) + 1,
    };
    await db().from("settings").upsert(
      { key, value: updated, updated_at: now },
      { onConflict: "key" }
    );

    const token = await signCustomerToken({
      id: updated.id,
      name: updated.name,
      phone: updated.phone,
    });

    const res = NextResponse.json({
      ok: true,
      customer: {
        id: updated.id,
        name: updated.name,
        phone: updated.phone,
      },
    });
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed." },
      { status: 500 }
    );
  }
}