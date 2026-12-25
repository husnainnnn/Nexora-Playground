import KnowledgeAgent from "@/components/KnowledgeAgent";

export const metadata = { title: "Operations — Knowledge Agent" };

export default function KnowledgePage() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Operations — Knowledge Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Knowledge Agent answers customer questions from the
        business&apos;s own documents, with citations. Documents are
        split into 500-token chunks with 100 tokens of overlap, the
        closest chunks are retrieved for each question, and anything the
        documents do not cover is flagged for a human instead of guessed.
        Browse the library, inspect the chunks, and ask away.
      </p>
      <div className="mt-6">
        <KnowledgeAgent />
      </div>
    </section>
  );
}
