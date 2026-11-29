"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

const inputClass =
  "rounded-2xl border border-line bg-paper px-4 py-3.5 text-base text-ink outline-none transition focus:border-rose focus:ring-2 focus:ring-rose/20";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, null);

  return (
    <form action={action} className="mt-10 flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm text-muted">
        Email
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className={inputClass}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm text-muted">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={inputClass}
        />
      </label>

      {state?.error && (
        <p role="alert" className="text-sm text-rose">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-full bg-plum px-6 py-4 text-base font-medium text-cream transition active:scale-95 disabled:opacity-60"
      >
        {pending ? "Signing in..." : "Come in"}
      </button>
    </form>
  );
}