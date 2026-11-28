"use client";

import { useActionState } from "react";
import { Key } from "@/components/Ornaments";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="surface-card mx-auto w-full max-w-sm rounded-3xl p-8 text-center">
      <Key className="mx-auto mb-3 h-8 w-8 text-[var(--accent)]" />
      <h1 className="font-display text-2xl font-bold">כניסת מנהלת</h1>
      <p className="mt-1 text-sm text-[var(--muted)]">סטטיסטיקת לחיצות על הבאנרים</p>

      <label className="mt-6 block text-right text-sm font-medium" htmlFor="password">
        סיסמה
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        autoFocus
        className="mt-1 w-full rounded-xl border border-[var(--accent-soft)] bg-[var(--surface)] px-4 py-2.5 outline-none focus:border-[var(--accent)]"
      />

      {state.error && (
        <p className="mt-3 text-sm font-medium text-[var(--accent)]" role="alert">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 w-full rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--on-accent)] shadow-lg transition hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "בודקת..." : "כניסה"}
      </button>
    </form>
  );
}
