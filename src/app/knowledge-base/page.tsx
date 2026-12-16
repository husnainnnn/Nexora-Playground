import Link from "next/link";
import KnowledgeChat from "@/components/KnowledgeChat";

export const metadata = { title: "Knowledge Base Demo" };

export default function KnowledgeBasePage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <section className="animate-fade-up">
        <p className="text-sm font-semibold tracking-wide text-nexora-teal uppercase">
          Live demo · Operations
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-nexora-900">
          Knowledge Base Agent
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600">
          Ask a question as if you were a customer. The agent answers from
          the demo business&apos;s documents and shows the source for every
          answer — the same citation idea the real Nexora Knowledge Base
          uses.
        </p>
        <div className="mt-6">
          <KnowledgeChat />
        </div>
        <p className="mt-6 text-sm text-slate-500">
          This agent also lives inside the platform replica under{" "}
          <Link
            href="/operations/knowledge/"
            className="font-medium text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
          >
            Operations → Knowledge Agent
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
