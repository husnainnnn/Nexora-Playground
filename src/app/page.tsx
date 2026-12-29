import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";

function MegaphoneIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="m3 11 18-5v12L3 14v-3z" />
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </svg>
  );
}

function HandshakeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <path d="M11 17a4 4 0 0 1-8 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2Z" />
      <path d="m16.7 13 2.7 2.7a2.4 2.4 0 0 1 0 3.4 2.4 2.4 0 0 1-3.4 0L13 16" />
      <path d="M13 3h6a2 2 0 0 1 2 2v9" />
      <path d="M7 21h4" />
    </svg>
  );
}

function CogIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.2 2.2M16.9 16.9l2.2 2.2M19.1 4.9l-2.2 2.2M7.1 16.9l-2.2 2.2" />
    </svg>
  );
}

const DEPARTMENTS = [
  {
    icon: <MegaphoneIcon />,
    name: "Marketing",
    agents: "Lead · Content · Campaign",
    text: "Agents that find leads, draft content in your brand voice and plan campaigns across your channels.",
    status: "All three Marketing Agents live",
  },
  {
    icon: <HandshakeIcon />,
    name: "Sales",
    agents: "Proposal · Inbox",
    text: "Agents that build proposals and keep every customer conversation in one inbox, with drafts ready to approve.",
    status: "Both Sales Agents live",
  },
  {
    icon: <CogIcon />,
    name: "Operations",
    agents: "Meeting · Knowledge",
    text: "Agents that summarise meetings and answer questions from your own documents, with sources cited.",
    status: "Both Operations Agents live",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-200 bg-nexora-50">
        <div className="mx-auto w-full max-w-5xl px-4 py-14 text-center sm:px-6">
          <Image
            src={logo}
            alt="NexoraAI — AI-driven business scaling"
            width={420}
            height={224}
            className="animate-fade-up mx-auto h-auto w-64 sm:w-80"
            priority
          />
          <h1 className="animate-fade-up mx-auto mt-8 max-w-3xl text-3xl font-bold tracking-tight text-nexora-900 sm:text-4xl">
            AI micro-agents that work inside your business
          </h1>
          <p className="animate-fade-up mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
            Nexora is a multi-tenant platform where a SuperAgent
            orchestrates specialised micro-agents for Marketing, Sales and
            Operations — and a human approves every critical action before
            it goes out. This playground is a public replica of the
            platform, built day by day. Start with the live Knowledge Base
            demo.
          </p>
          <div className="animate-fade-up mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/knowledge-base/"
              className="rounded-lg bg-nexora-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
            >
              Try the Knowledge Base demo
            </Link>
            <Link
              href="/dashboard/"
              className="rounded-lg border border-nexora-300 bg-white px-5 py-3 text-sm font-semibold text-nexora-800 transition-colors hover:bg-nexora-50"
            >
              Open the platform replica
            </Link>
          </div>
          <p className="animate-fade-up mt-5 text-sm text-slate-600">
            New on Day 14:{" "}
            <Link
              href="/settings/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Settings, team roles and billing
            </Link>{" "}
            — the workspace profile agents introduce the business with,
            the UC-10 approval policy (the gate itself can never be
            switched off), who is on the team and what Owner, Admin and
            Member may each change, and the plan the workspace pays for.
            Day 13 added{" "}
            <Link
              href="/analytics/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Analytics
            </Link>{" "}
            — tasks routed per day, agent performance, what the UC-10
            queue does to drafts, channel traffic and plan usage, per
            workspace. Day 12 added the{" "}
            <Link
              href="/channels/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Channels hub
            </Link>{" "}
            — WhatsApp, Instagram, Messenger and Email connected per
            workspace, with connect, pause and disconnect, and a simulator
            that follows one customer message through the webhook,
            SuperAgent routing, the agent draft and the UC-10 gate. Day 11
            added the{" "}
            <Link
              href="/approvals/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              UC-10 approval queue
            </Link>{" "}
            — the human-in-the-loop gate every critical outbound action
            waits at: read the exact draft, edit it, approve or reject it,
            with every decision in an audit log. Day 10 added the{" "}
            <Link
              href="/operations/knowledge/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Operations Knowledge Agent
            </Link>{" "}
            — the document library behind the answers, split into
            500-token chunks with overlap, retrieved per question and
            cited, with anything uncovered flagged for a human. Day 9
            added the{" "}
            <Link
              href="/operations/meetings/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Operations Meeting Agent
            </Link>{" "}
            — recordings and rough notes turned into a summary with
            decisions and action items, shared only after UC-10 approval.
            Day 8 added the{" "}
            <Link
              href="/sales/inbox/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Sales Inbox Agent
            </Link>{" "}
            — WhatsApp, Instagram, Messenger and Email in one unified
            inbox, every message read for intent and priority, with a
            reply draft waiting for UC-10 approval. Day 7 added the{" "}
            <Link
              href="/sales/proposals/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Proposal Agent
            </Link>
            , Day 6 added the{" "}
            <Link
              href="/marketing/campaigns/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Campaign Agent
            </Link>
            , Day 5 added the{" "}
            <Link
              href="/marketing/content/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Content Agent
            </Link>
            , Day 4 added the{" "}
            <Link
              href="/marketing/leads/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              Lead Agent
            </Link>
            , and Day 3 added the{" "}
            <Link
              href="/dashboard/"
              className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
            >
              SuperAgent dashboard
            </Link>
            , and Day 2 added demo sign-in and tenant workspace switching.
          </p>
        </div>
      </section>

      {/* Departments */}
      <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
        <h2 className="text-xl font-bold tracking-tight text-nexora-900">
          Three departments, one SuperAgent
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Every department gets its own micro-agents. The playground fills
          them in one section at a time over the coming days.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {DEPARTMENTS.map((dept) => (
            <article
              key={dept.name}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-nexora-50 text-nexora-700">
                {dept.icon}
              </div>
              <h3 className="mt-4 text-base font-semibold text-nexora-900">
                {dept.name}
              </h3>
              <p className="mt-0.5 text-xs font-medium tracking-wide text-nexora-teal uppercase">
                {dept.agents}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {dept.text}
              </p>
              <p className="mt-4 inline-block rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {dept.status}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6">
          <h2 className="text-xl font-bold tracking-tight text-nexora-900">
            How Nexora works
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            <li className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-bold text-nexora-teal">Step 1</p>
              <h3 className="mt-1 text-base font-semibold text-nexora-900">
                A request comes in
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                From WhatsApp, Instagram, Messenger or Email — the channels
                your customers already use.
              </p>
            </li>
            <li className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-bold text-nexora-teal">Step 2</p>
              <h3 className="mt-1 text-base font-semibold text-nexora-900">
                The SuperAgent routes it
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                The orchestrator sends the work to the right department
                micro-agent, which drafts the action.
              </p>
            </li>
            <li className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-sm font-bold text-nexora-teal">Step 3</p>
              <h3 className="mt-1 text-base font-semibold text-nexora-900">
                A human approves
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Critical outbound actions wait in the approval queue. Nothing
                goes out until your team says yes.
              </p>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
