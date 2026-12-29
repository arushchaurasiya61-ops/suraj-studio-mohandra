"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminLogin() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setLoading(true);
    let redirected = false;
    const form = new FormData(e.currentTarget);

    try {
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: String(form.get("email") || "").trim(),
          password: String(form.get("password") || ""),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Login failed");

      redirected = true;
      router.replace("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      if (!redirected) setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={loading} className="glass gold card form">
      <input
        className="input"
        type="email"
        name="email"
        placeholder="Admin email"
        autoComplete="email"
        required
        disabled={loading}
      />
      <input
        className="input"
        type="password"
        name="password"
        placeholder="Password"
        autoComplete="current-password"
        required
        disabled={loading}
      />
      <button
        type="submit"
        className="btn btn-primary"
        disabled={loading}
        aria-busy={loading}
        data-loading={loading ? "true" : undefined}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {loading ? (
          <>
            <span className="studio-spinner" aria-hidden="true" />
            <span>{"Logging in\u2026"}</span>
          </>
        ) : (
          "Login"
        )}
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </form>
  );
}