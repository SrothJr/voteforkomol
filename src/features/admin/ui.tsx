"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import clsx from "clsx";
import type { Dictionary } from "@/i18n/dictionaries/bn";

export type AdminT = Dictionary["admin"];

export const errorText = (t: AdminT, code: string) => (t.errors as Record<string, string>)[code] ?? t.errors.generic;

export function Card({ title, children, className }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("rounded-2xl bg-card p-4 shadow-sm", className)}>
      {title && <h2 className="mb-3 text-[18px] font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({ label, ...props }: { label: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1 block text-[15px] font-semibold text-muted">{label}</span>
      <input {...props}
        className="h-12 w-full rounded-xl border border-line bg-page px-3 text-[17px] outline-none focus:border-brand focus:bg-card" />
    </label>
  );
}

export function Button({ variant = "primary", className, ...props }: { variant?: "primary" | "soft" | "danger" } & ComponentProps<"button">) {
  return (
    <button {...props}
      className={clsx(
        "flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-[16px] font-bold disabled:opacity-60",
        variant === "primary" && "bg-brand text-white active:bg-brand-dark",
        variant === "soft" && "bg-chip text-ink active:bg-chip-hover",
        variant === "danger" && "bg-[#fde8e8] text-[#b3261e] active:bg-[#fbd5d5]",
        className,
      )} />
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return children ? <p role="alert" className="rounded-lg bg-[#fde8e8] px-3 py-2 text-[15px] font-semibold text-[#b3261e]">{children}</p> : null;
}

/** Shows a freshly generated password once, with a copy button. */
export function PasswordReveal({ t, title, password, onClose }: { t: AdminT; title: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border-2 border-gold bg-gold-soft p-3">
      <p className="flex items-center gap-2 font-bold"><KeyRound className="size-5 text-[#8a6d00]" aria-hidden /> {title}</p>
      <p className="mt-2 rounded-lg bg-card px-3 py-2 text-center font-mono text-[20px] tracking-wider select-all" data-testid="new-password">{password}</p>
      <p className="mt-2 text-[14px] leading-snug text-[#5c4a00]">{t.passwordOnce}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="primary" type="button"
          onClick={() => navigator.clipboard?.writeText(password).then(() => setCopied(true)).catch(() => {})}>
          {copied ? <Check className="size-5" aria-hidden /> : <Copy className="size-5" aria-hidden />} {copied ? t.copied : t.copy}
        </Button>
        <Button variant="soft" type="button" onClick={onClose}>{t.close}</Button>
      </div>
    </div>
  );
}
