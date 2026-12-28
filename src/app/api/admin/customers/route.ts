import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/supabase";
import {
  CUSTOMER_ACCOUNT_PREFIX,
  normalizeIndianPhone,
  type CustomerAccountRecord,
  type PublicCustomerAccount,
} from "@/lib/customer-session";
import { hashCustomerPassword } from "@/lib/customer-password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function toPublic(acc: CustomerAccountRecord): PublicCustomerAccount {
  return {
    id: acc.id,
    name: acc.name,
    phone: acc.phone,
    city: acc.city || "",
    blocked: Boolean(acc.blocked),
    createdAt: acc.createdAt,
    lastLoginAt: acc.lastLoginAt,
    loginCount: Number(acc.loginCount || 0),
  };
}

const createSchema = z.object({
  action: z.literal("create"),
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10).max(20),
  city: z.string().trim().max(100).optional().default(""),
  password: z.string().min(4).max(64),
});

export async function GET() {
  try {
    await requireAdmin();
    const { data, error } = await db()
      .from("settings")
      .select("value,updated_at")
      .like("key", `${CUSTOMER_ACCOUNT_PREFIX}%`)
      .order("updated_at", { ascending: false });

    if (error) throw new Error(error.message);

    const customers: PublicCustomerAccount[] = (
      (data || []) as { value?: CustomerAccountRecord }[]
    )
      .map((r) => r.value)
      .filter((v): v is CustomerAccountRecord => Boolean(v && v.phone))
      .map(toPublic)
      .sort((a, b) => (b.lastLoginAt || b.createdAt).localeCompare(a.lastLoginAt || a.createdAt));

    return NextResponse.json({ ok: true, customers });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load customers." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const raw = await req.json();
    const now = new Date().toISOString();

    if (raw?.action === "create") {
      const parsed = createSchema.safeParse(raw);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || "Invalid customer details." },
          { status: 400 }
        );
      }
      const phone = normalizeIndianPhone(parsed.data.phone);
      if (phone.length !== 10) {
        return NextResponse.json({ error: "Valid 10-digit mobile required." }, { status: 400 });
      }
      const key = `${CUSTOMER_ACCOUNT_PREFIX}${phone}`;
      const record: CustomerAccountRecord = {
        id: randomUUID(),
        name: parsed.data.name,
        phone,
        city: parsed.data.city || "",
        passwordHash: hashCustomerPassword(parsed.data.password),
        blocked: false,
        createdAt: now,
        lastLoginAt: "",
        loginCount: 0,
      };
      const { error } = await db().from("settings").upsert(
        { key, value: record, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, customer: toPublic(record) }, { status: 201 });
    }

    const phone = normalizeIndianPhone(String(raw?.phone || ""));
    if (phone.length !== 10) {
      return NextResponse.json({ error: "Valid phone required." }, { status: 400 });
    }
    const key = `${CUSTOMER_ACCOUNT_PREFIX}${phone}`;

    if (raw?.action === "delete") {
      const { error } = await db().from("settings").delete().eq("key", key);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true });
    }

    const { data: row } = await db()
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    const current = row?.value as CustomerAccountRecord | undefined;
    if (!current) {
      return NextResponse.json({ error: "Customer not found." }, { status: 404 });
    }

    if (raw?.action === "toggle_block") {
      const updated: CustomerAccountRecord = {
        ...current,
        blocked: !current.blocked,
      };
      const { error } = await db().from("settings").upsert(
        { key, value: updated, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, customer: toPublic(updated) });
    }

    if (raw?.action === "reset_password") {
      const newPw = String(raw?.password || "");
      if (newPw.length < 4) {
        return NextResponse.json(
          { error: "New password must be at least 4 characters." },
          { status: 400 }
        );
      }
      const updated: CustomerAccountRecord = {
        ...current,
        passwordHash: hashCustomerPassword(newPw),
      };
      const { error } = await db().from("settings").upsert(
        { key, value: updated, updated_at: now },
        { onConflict: "key" }
      );
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, customer: toPublic(updated) });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Customer update failed." },
      { status: 500 }
    );
  }
}