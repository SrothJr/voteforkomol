"use client";

import { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { api, type StaffUser } from "./api";
import { Button, Card, ErrorNote, Field, errorText, type AdminT } from "./ui";

export function LoginForm({ t, onLogin }: { t: AdminT; onLogin: (s: StaffUser) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError("");
    const r = await api<{ staff: StaffUser }>("/api/admin/login", {
      method: "POST", body: { email: String(f.get("email") ?? ""), password: String(f.get("password") ?? "") },
    });
    setBusy(false);
    if (r.ok) onLogin(r.data.staff);
    else setError(errorText(t, r.error));
  }

  return (
    <Card>
      <div className="mb-4 flex flex-col items-center text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand-soft text-brand"><LockKeyhole className="size-7" aria-hidden /></span>
        <h1 className="mt-2 font-display text-[24px] font-extrabold">{t.title}</h1>
        <p className="text-[15px] text-muted">{t.subtitle}</p>
      </div>
      <form onSubmit={submit} className="space-y-3">
        <Field label={t.email} name="email" type="email" autoComplete="username" inputMode="email" required />
        <Field label={t.password} name="password" type="password" autoComplete="current-password" required />
        <ErrorNote>{error}</ErrorNote>
        <Button type="submit" disabled={busy} className="w-full">{busy ? t.loggingIn : t.login}</Button>
      </form>
    </Card>
  );
}
