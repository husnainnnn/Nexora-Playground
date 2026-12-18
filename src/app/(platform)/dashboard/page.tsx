import SuperAgentDashboard from "@/components/SuperAgentDashboard";

export const metadata = { title: "Dashboard — SuperAgent" };

export default function Page() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Dashboard — SuperAgent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The SuperAgent is Nexora&apos;s orchestrator. Every request — from
        WhatsApp, Instagram, Messenger, Email, or your own team — is
        classified here and routed to the right department micro-agent.
        Critical outbound actions then wait for a human in the approval
        queue (UC-10); nothing goes to a customer automatically.
      </p>
      <div className="mt-6">
        <SuperAgentDashboard />
      </div>
    </section>
  );
}
