import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <p className="text-xs uppercase tracking-widest text-rose">
        Just the two of us
      </p>
      <h1 className="mt-3 font-display text-5xl leading-tight text-plum">
        Between Us
      </h1>
      <p className="mt-3 text-muted">
        A little space for everything that makes us, us.
      </p>
      <LoginForm />
    </main>
  );
}