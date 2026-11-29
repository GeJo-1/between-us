"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

const inputClass =
"well rounded-2xl px-4 py-3.5 text-base text-ink outline-none transition focus:ring-2 focus:ring-rose/40"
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
        className="key-plum mt-2 px-6 py-4 text-base font-medium disabled:opacity-60"
      >
        {pending ? "Signing in..." : "Come in"}
      </button>
    </form>
  );
}