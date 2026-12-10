"use client";

import { useState } from "react";
import { api } from "./api";
import { Button, Card, ErrorNote, Field, errorText, type AdminT } from "./ui";

export function AccountTab({ t }: { t: AdminT }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true); setError(""); setDone(false);
    const r = await api("/api/admin/me", { method: "PATCH", body: { current: f.get("current"), next: f.get("next") } });
    setBusy(false);
    if (!r.ok) return setError(errorText(t, r.error));
    form.reset();
    setDone(true);
  }

  return (
    <Card title={t.changePassword}>
      <form onSubmit={submit} className="space-y-3">
        <Field label={t.currentPassword} name="current" type="password" autoComplete="current-password" required />
        <Field label={t.newPassword} name="next" type="password" autoComplete="new-password" required minLength={10} />
        <ErrorNote>{error}</ErrorNote>
        {done && <p role="status" className="rounded-lg bg-brand-soft px-3 py-2 font-semibold text-brand">{t.passwordChanged}</p>}
        <Button type="submit" disabled={busy} className="w-full">{t.save}</Button>
      </form>
    </Card>
  );
}
