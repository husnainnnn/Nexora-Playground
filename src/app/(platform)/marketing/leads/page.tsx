import LeadAgent from "@/components/LeadAgent";

export const metadata = { title: "Marketing — Lead Agent" };

export default function Page() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Marketing — Lead Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Lead agent collects enquiries from WhatsApp, Instagram,
        Messenger and Email, scores each one on fit and recent activity,
        and ranks who your team should contact first. Scoring stays inside
        the business; the follow-up it recommends still waits for a human
        in the approval queue (UC-10) before anything is sent.
      </p>
      <div className="mt-6">
        <LeadAgent />
      </div>
    </section>
  );
}
