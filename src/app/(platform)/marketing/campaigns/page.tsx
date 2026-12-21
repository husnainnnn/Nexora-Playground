import CampaignAgent from "@/components/CampaignAgent";

export const metadata = { title: "Marketing — Campaign Agent" };

export default function Page() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Marketing — Campaign Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Campaign agent plans a short multi-channel run for a business:
        who it is for, which of WhatsApp, Instagram, Messenger and Email
        it uses, and what goes out on which day, ending with a follow-up.
        Scheduling is a critical outbound action, so every plan still
        waits for a human in the approval queue (UC-10) before the first
        touch is scheduled.
      </p>
      <div className="mt-6">
        <CampaignAgent />
      </div>
    </section>
  );
}
