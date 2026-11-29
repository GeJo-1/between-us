import { MoodFace } from "@/components/mood-face";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))]">
      <div className="flex flex-col items-center text-center">
        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute inset-0 scale-150 rounded-full bg-[#b86a9c] opacity-40 blur-2xl"
          />
          <div className="relative">
            <MoodFace mood={null} size={96} />
          </div>
        </div>
        <h1 className="mt-6 font-display text-5xl leading-tight text-canvas">
          Between Us
        </h1>
        <p className="mt-2 text-canvas/60">
          A little space for everything that makes us, us.
        </p>
      </div>

      <div className="paper mt-8 p-6">
        <LoginForm />
      </div>
    </main>
  );
}