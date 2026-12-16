import ComingSoon from "@/components/ComingSoon";

export const metadata = { title: "Dashboard — SuperAgent" };

export default function Page() {
  return (
    <ComingSoon
      title="Dashboard — SuperAgent"
      description="The SuperAgent orchestrator routes every request to the right department micro-agent and keeps an eye on activity across the workspace."
      arrives="Day 3 · Fri 18 Dec"
    />
  );
}
