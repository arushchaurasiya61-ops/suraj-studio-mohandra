"use client";

import { useMemo, useState } from "react";
import {
  Ban,
  Check,
  Download,
  KeyRound,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import type { PublicCustomerAccount } from "@/lib/customer-session";

function formatShortDate(iso?: string): string {
  if (!iso) return "Never";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function CustomersAdmin({
  initialCustomers,
  studioName,
}: {
  initialCustomers: PublicCustomerAccount[];
  studioName: string;
}) {
  const [customers, setCustomers] = useState<PublicCustomerAccount[]>(initialCustomers);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.name} ${c.phone} ${c.city}`.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const stats = useMemo(() => {
    const blocked = customers.filter((c) => c.blocked).length;
    const weekAgo = Date.now() - 7 * 86400000;
    const activeWeek = customers.filter(
      (c) => c.lastLoginAt && new Date(c.lastLoginAt).getTime() >= weekAgo
    ).length;
    return { total: customers.length, activeWeek, blocked };
  }, [customers]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          name: name.trim(),
          phone: phone.trim(),
          city: city.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      setCustomers((prev) => [
        data.customer,
        ...prev.filter((x) => x.phone !== data.customer.phone),
      ]);
      setName("");
      setPhone("");
      setCity("");
      setPassword("");
      notify(`Customer account created for ${data.customer.name}!`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleBlock(c: PublicCustomerAccount) {
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_block", phone: c.phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setCustomers((prev) =>
        prev.map((x) => (x.phone === c.phone ? data.customer : x))
      );
      notify(data.customer.blocked ? `${c.name} blocked.` : `${c.name} unblocked.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Action failed");
    }
  }

  async function handleResetPassword(c: PublicCustomerAccount) {
    const nextPw = window.prompt(
      `Enter new password for ${c.name} (${c.phone}) [min 4 chars]:`
    );
    if (!nextPw) return;
    if (nextPw.length < 4) {
      setErrorMsg("Password kam se kam 4 akshar ka hona chahiye.");
      return;
    }
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reset_password",
          phone: c.phone,
          password: nextPw,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      notify(`Password reset for ${c.name}! Share new password on WhatsApp.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Reset failed");
    }
  }

  async function handleDelete(c: PublicCustomerAccount) {
    if (!window.confirm(`Delete customer account ${c.name} (${c.phone})?`)) return;
    try {
      const res = await fetch("/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", phone: c.phone }),
      });
      if (!res.ok) throw new Error("Delete failed");
      setCustomers((prev) => prev.filter((x) => x.phone !== c.phone));
      notify(`${c.name} deleted.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function exportCsv() {
    if (customers.length === 0) return;
    const header = "Name,Phone,City,Status,Logins,LastLogin,RegisteredAt";
    const rows = customers.map((c) =>
      [
        `"${(c.name || "").replace(/"/g, '""')}"`,
        `"${c.phone}"`,
        `"${(c.city || "").replace(/"/g, '""')}"`,
        c.blocked ? "Blocked" : "Active",
        c.loginCount,
        c.lastLoginAt || "",
        c.createdAt || "",
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Suraj_Studio_Customers_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Registered Customers</div>
          <div className="text-2xl font-semibold mt-1">{stats.total}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Active (Last 7 Days)</div>
          <div className="text-2xl font-semibold mt-1 text-emerald-400">{stats.activeWeek}</div>
        </div>
        <div className="glass gold p-4 rounded-xl">
          <div className="text-[11px] uppercase tracking-wider muted">Blocked Accounts</div>
          <div className="text-2xl font-semibold mt-1 text-rose-400">{stats.blocked}</div>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2">
          <Check className="w-4 h-4" /> {toast}
        </div>
      )}
      {errorMsg && (
        <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/40 text-red-300 text-xs">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Create Account Manually */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-4 glass gold p-4 rounded-xl space-y-3 text-xs"
        >
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-400" /> Add Customer Login Manually
          </h3>
          <p className="text-[11px] muted">
            Customers khud <strong>/login</strong> par register kar sakte hain, ya aap yahan se
            unke liye account bana sakte hain.
          </p>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Customer Full Name *"
            className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit Mobile Number *"
            className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
          />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Village / City (Optional)"
            className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
          />
          <input
            type="text"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Set Password (min 4 chars) *"
            className="w-full bg-black/60 border border-white/15 rounded-lg px-3 py-2 text-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold py-2"
          >
            {busy ? "Creating..." : "Create Customer Account"}
          </button>
        </form>

        {/* Right: Customer List */}
        <div className="lg:col-span-8 glass gold p-4 rounded-xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer name, mobile or city..."
                className="w-full bg-black/55 border border-white/15 rounded-lg pl-8 pr-3 py-2 text-xs text-white"
              />
            </div>

            {customers.length > 0 && (
              <button
                type="button"
                onClick={exportCsv}
                className="flex items-center gap-1.5 rounded-lg border border-amber-400/50 text-amber-200 hover:bg-amber-500/15 px-3 py-2 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs muted space-y-2">
              <Users className="w-8 h-8 mx-auto text-amber-400/50" />
              <div>Abhi koi customer registered nahi hai.</div>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {filtered.map((c) => {
                const waMsg = `Namaste *${c.name}* ji! *${studioName}* website par register karne ke liye dhanyawad. Aap apna mobile number (${c.phone}) se kabhi bhi gallery, frames aur order status dekh sakte hain.`;
                return (
                  <div
                    key={c.phone}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                      c.blocked
                        ? "bg-rose-950/25 border-rose-500/40"
                        : "bg-black/45 border-white/10"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-sm text-white">{c.name}</strong>
                        <span className="font-mono text-amber-300">{c.phone}</span>
                        {c.blocked && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-600 text-white font-bold">
                            BLOCKED
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] muted">
                        {[
                          c.city || "No city",
                          `Logins: ${c.loginCount}`,
                          `Last Login: ${formatShortDate(c.lastLoginAt)}`,
                          `Joined: ${formatShortDate(c.createdAt)}`,
                        ].join(" \u2022 ")}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <a
                        href={`https://wa.me/91${c.phone}?text=${encodeURIComponent(waMsg)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-2.5 py-1.5 text-[11px] font-semibold"
                      >
                        <MessageCircle className="w-3 h-3" /> WA
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleResetPassword(c)}
                        title="Reset password"
                        className="flex items-center gap-1 rounded-lg border border-amber-400/40 text-amber-200 hover:bg-amber-500/15 px-2.5 py-1.5 text-[11px]"
                      >
                        <KeyRound className="w-3 h-3" /> Reset PW
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleBlock(c)}
                        title={c.blocked ? "Unblock customer" : "Block customer"}
                        className="p-1.5 rounded-lg border border-white/15 text-neutral-300 hover:border-amber-400/50"
                      >
                        {c.blocked ? (
                          <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Ban className="w-3.5 h-3.5 text-amber-300" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(c)}
                        title="Delete customer"
                        className="p-1.5 rounded-lg border border-white/10 hover:bg-red-500/20 text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}