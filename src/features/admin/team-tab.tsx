"use client";

import { useCallback, useEffect, useState } from "react";
import { UserPlus } from "lucide-react";
import clsx from "clsx";
import { api, type StaffMember, type StaffUser } from "./api";
import { Button, Card, ErrorNote, Field, PasswordReveal, errorText, type AdminT } from "./ui";

type Reveal = { name: string; password: string } | null;

export function TeamTab({ t, me }: { t: AdminT; me: StaffUser }) {
  const [members, setMembers] = useState<StaffMember[] | null>(null);
  const [error, setError] = useState("");
  const [reveal, setReveal] = useState<Reveal>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await api<{ staff: StaffMember[] }>("/api/admin/staff");
    if (r.ok) setMembers(r.data.staff); else setError(errorText(t, r.error));
  }, [t]);
  useEffect(() => { load(); }, [load]); // eslint-disable-line react-hooks/set-state-in-effect -- initial fetch

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setBusy(true); setError("");
    const r = await api<{ staff: StaffMember; password: string }>("/api/admin/staff", {
      method: "POST", body: { name: f.get("name"), email: f.get("email"), role: f.get("role") },
    });
    setBusy(false);
    if (!r.ok) return setError(errorText(t, r.error));
    form.reset();
    setReveal({ name: r.data.staff.name, password: r.data.password });
    load();
  }

  async function act(m: StaffMember, body: Record<string, string>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText.replace("{name}", m.name))) return;
    setError("");
    const r = await api<{ ok?: true; password?: string }>(`/api/admin/staff/${m.id}`, { method: "PATCH", body });
    if (!r.ok) return setError(errorText(t, r.error));
    if (r.data.password) setReveal({ name: m.name, password: r.data.password });
    load();
  }

  return (
    <div className="space-y-3">
      {reveal && (
        <PasswordReveal t={t} title={t.newPasswordFor.replace("{name}", reveal.name)} password={reveal.password} onClose={() => setReveal(null)} />
      )}
      <ErrorNote>{error}</ErrorNote>

      <Card title={t.teamTitle}>
        {!members ? <p className="text-muted">{t.loading}</p> : (
          <ul className="divide-y divide-line">
            {members.map((m) => {
              const self = m.id === me.id;
              return (
                <li key={m.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <span className={clsx("flex size-11 shrink-0 items-center justify-center rounded-full font-display text-[20px] font-bold",
                      m.active ? "bg-brand-soft text-brand" : "bg-chip text-muted")}>{m.name.slice(0, 1)}</span>
                    <span className="min-w-0 flex-1">
                      <span className={clsx("block font-bold", !m.active && "text-muted line-through")}>
                        {m.name} {self && <span className="text-[14px] font-semibold text-muted">({t.you})</span>}
                      </span>
                      <span className="block truncate text-[14px] text-muted">{m.email}</span>
                    </span>
                    <span className={clsx("rounded-full px-2.5 py-1 text-[13px] font-bold",
                      !m.active ? "bg-chip text-muted" : m.role === "admin" ? "bg-gold-soft text-[#8a6d00]" : "bg-brand-soft text-brand")}>
                      {!m.active ? t.inactive : m.role === "admin" ? t.roleAdmin : t.roleMod}
                    </span>
                  </div>
                  {!self && (
                    <div className="mt-2 flex flex-wrap gap-2 pl-14">
                      <Button variant="soft" className="h-10 text-[14px]" onClick={() => act(m, { action: "reset_password" }, t.confirmReset)}>{t.resetPassword}</Button>
                      {m.active ? (
                        <Button variant="danger" className="h-10 text-[14px]" onClick={() => act(m, { action: "deactivate" }, t.confirmDeactivate)}>{t.deactivate}</Button>
                      ) : (
                        <Button variant="soft" className="h-10 text-[14px]" onClick={() => act(m, { action: "activate" })}>{t.activate}</Button>
                      )}
                      <Button variant="soft" className="h-10 text-[14px]"
                        onClick={() => act(m, { action: "set_role", role: m.role === "admin" ? "mod" : "admin" })}>
                        {m.role === "admin" ? t.makeMod : t.makeAdmin}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card title={<span className="flex items-center gap-2"><UserPlus className="size-5 text-brand" aria-hidden /> {t.addMember}</span>}>
        <form onSubmit={add} className="space-y-3">
          <Field label={t.name} name="name" required maxLength={60} autoComplete="off" />
          <Field label={t.email} name="email" type="email" required maxLength={120} autoComplete="off" inputMode="email" />
          <fieldset>
            <legend className="mb-1 text-[15px] font-semibold text-muted">{t.role}</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["mod", "admin"] as const).map((r) => (
                <label key={r} className="flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-page font-semibold has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand">
                  <input type="radio" name="role" value={r} defaultChecked={r === "mod"} className="accent-[var(--color-brand)]" />
                  {r === "admin" ? t.roleAdmin : t.roleMod}
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" disabled={busy} className="w-full">{t.add}</Button>
        </form>
      </Card>
    </div>
  );
}
