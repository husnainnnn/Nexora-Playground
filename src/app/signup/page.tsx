import { SignupForm } from "@/components/AuthForm";

export const metadata = { title: "Create a workspace" };

export default function SignupPage() {
  return (
    <div className="mx-auto w-full max-w-lg px-4 py-12 sm:px-6">
      <section className="animate-fade-up">
        <p className="text-sm font-semibold tracking-wide text-nexora-teal uppercase">
          Nexora platform replica
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-nexora-900">
          Create your business workspace
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Nexora is multi-tenant: your business gets an isolated workspace
          with its own micro-agents, channels and knowledge base. Create one
          here and it appears in the workspace switcher straight away.
        </p>
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <SignupForm />
        </div>
      </section>
    </div>
  );
}
