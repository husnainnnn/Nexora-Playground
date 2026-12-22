import ProposalAgent from "@/components/ProposalAgent";

export const metadata = { title: "Sales — Proposal Agent" };

export default function Page() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Sales — Proposal Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Proposal agent builds a tailored proposal from the
        business&apos;s own catalogue and prices: who it is for, what is
        included, what it costs, and how long the offer stands. Sending a
        proposal is a critical outbound action, so every proposal still
        waits for a human in the approval queue (UC-10) before it reaches
        the customer.
      </p>
      <div className="mt-6">
        <ProposalAgent />
      </div>
    </section>
  );
}
