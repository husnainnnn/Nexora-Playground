import ApprovalQueue from "@/components/ApprovalQueue";

export const metadata = { title: "Approvals — Human in the Loop (UC-10)" };

export default function ApprovalsPage() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Approvals — Human in the Loop (UC-10)
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Nothing critical goes out without a human saying yes. Every
        outbound agent action — a customer reply, a priced proposal, a
        campaign, a shared follow-up — waits here with the exact text
        that would be sent. Read it, edit it, then approve or reject it;
        every decision is written to the audit log.
      </p>
      <div className="mt-6">
        <ApprovalQueue />
      </div>
    </section>
  );
}
