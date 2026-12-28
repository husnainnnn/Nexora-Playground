import AnalyticsDashboard from "@/components/AnalyticsDashboard";

export const metadata = { title: "Analytics" };

export default function AnalyticsPage() {
  return (
    <section className="animate-fade-up">
      <h1 className="text-2xl font-bold tracking-tight text-nexora-900">
        Analytics
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Agent performance, usage and outcomes for this workspace — tasks
        routed per day, how each micro-agent is doing, what the UC-10
        approval queue does to drafts, channel traffic, and how much of
        the plan the business is using.
      </p>
      <div className="mt-6">
        <AnalyticsDashboard />
      </div>
    </section>
  );
}
