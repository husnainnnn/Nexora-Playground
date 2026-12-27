import ChannelsHub from "@/components/ChannelsHub";

export const metadata = { title: "Channels" };

export default function ChannelsPage() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Channels
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        WhatsApp, Instagram, Messenger and Email — the channels Nexora
        agents work on for the business. Each one is connected once per
        workspace; from then on customer messages land in the unified
        inbox, the SuperAgent routes them to the right micro-agent, and
        replies go back out on the same channel after UC-10 approval.
      </p>
      <div className="mt-6">
        <ChannelsHub />
      </div>
    </section>
  );
}
