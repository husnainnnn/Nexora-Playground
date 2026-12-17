import { LoginForm } from "@/components/AuthForm";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:px-6">
      <section className="animate-fade-up">
        <p className="text-sm font-semibold tracking-wide text-nexora-teal uppercase">
          Nexora platform replica
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-nexora-900">
          Sign in to your workspace
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Each business on Nexora gets its own workspace. Sign in with the
          demo account, then switch between workspaces from the platform
          sidebar.
        </p>
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <LoginForm />
        </div>
      </section>
    </div>
  );
}
