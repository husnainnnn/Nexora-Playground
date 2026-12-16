import KnowledgeChat from "@/components/KnowledgeChat";

export const metadata = { title: "Operations — Knowledge Agent" };

export default function KnowledgePage() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Operations — Knowledge Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Knowledge Agent answers customer questions from the
        business&apos;s own documents, with citations. In the full Nexora
        platform this runs on retrieval over chunked documents; here it
        runs on seeded demo documents in your browser. Try it below.
      </p>
      <div className="mt-6">
        <KnowledgeChat />
      </div>
    </section>
  );
}
