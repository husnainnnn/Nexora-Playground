import MeetingAgent from "@/components/MeetingAgent";

export const metadata = { title: "Operations — Meeting Agent" };

export default function Page() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Operations — Meeting Agent
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        The Meeting agent turns recordings, call transcripts and rough
        notes into a short summary with the decisions and action items
        pulled out — who owns what, and by when. Sharing that summary is
        an outbound action, so it waits for a human in the approval queue
        (UC-10) before it reaches anyone outside the meeting.
      </p>
      <div className="mt-6">
        <MeetingAgent />
      </div>
    </section>
  );
}
