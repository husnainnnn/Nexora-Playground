import ContentAgent from "@/components/ContentAgent";

export const metadata = { title: "Marketing — Content Agent" };

export default function Page() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Marketing — Content Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Content agent drafts posts and copy in the business&apos;s own
        brand voice — its audience, the words it uses and the words it
        avoids — formatted for Instagram, WhatsApp, Messenger or Email.
        Drafting stays inside the business; publishing is a critical
        outbound action, so every draft still waits for a human in the
        approval queue (UC-10) before it goes out.
      </p>
      <div className="mt-6">
        <ContentAgent />
      </div>
    </section>
  );
}
