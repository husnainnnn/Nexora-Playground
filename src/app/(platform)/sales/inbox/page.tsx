import InboxAgent from "@/components/InboxAgent";

export const metadata = { title: "Sales — Inbox Agent" };

export default function Page() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Sales — Inbox Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Inbox agent keeps every customer conversation — WhatsApp,
        Instagram, Messenger and Email — in one unified inbox. It reads
        each message, works out what the customer is asking for and how
        urgent it is, and drafts the reply. Sending is a critical
        outbound action, so every reply waits for a human in the
        approval queue (UC-10) before it reaches the customer.
      </p>
      <div className="mt-6">
        <InboxAgent />
      </div>
    </section>
  );
}
