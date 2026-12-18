"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  MICRO_AGENTS,
  ROUTING_EXAMPLES,
  routeRequest,
  seedActivity,
  type ActivityItem,
  type Department,
  type RoutingDecision,
} from "@/lib/superagent";

// SuperAgent orchestrator dashboard (Day 3).
//
// Three views of the same orchestrator: try routing a request yourself,
// see the agent map for the active workspace, and read the activity feed.
// Routed requests are kept in localStorage per workspace, so the feed
// survives a refresh and stays isolated between tenants.

const DEPARTMENTS: Department[] = ["Marketing", "Sales", "Operations"];

function storageKey(tenantId: string) {
  return `nexora-playground:routed:${tenantId}`;
}

function statusClasses(status: ActivityItem["status"]) {
  if (status === "Awaiting approval")
    return "bg-amber-100 text-amber-800";
  if (status === "Routed") return "bg-nexora-100 text-nexora-800";
  return "bg-emerald-100 text-emerald-800";
}

// Tiny external store over localStorage, one list per workspace (same
// pattern as TenantProvider): static prerender shows an empty list, then
// the persisted requests swap in on the client without a mismatch.
const EMPTY: ActivityItem[] = [];
const routedCache = new Map<string, ActivityItem[]>();
const routedListeners = new Set<() => void>();

function readRouted(tenantId: string): ActivityItem[] {
  const cached = routedCache.get(tenantId);
  if (cached) return cached;
  let items: ActivityItem[] = EMPTY;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) items = JSON.parse(raw) as ActivityItem[];
  } catch {
    items = EMPTY;
  }
  routedCache.set(tenantId, items);
  return items;
}

function writeRouted(tenantId: string, items: ActivityItem[]) {
  routedCache.set(tenantId, items);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(items));
  } catch {
    // Storage unavailable (private mode); the feed still works this visit.
  }
  routedListeners.forEach((listener) => listener());
}

export default function SuperAgentDashboard() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the router and filter.
  return <Dashboard key={tenant.id} />;
}

function Dashboard() {
  const { tenant } = useTenant();
  const [request, setRequest] = useState("");
  const [decision, setDecision] = useState<RoutingDecision | null>(null);
  const [filter, setFilter] = useState<"All" | Department>("All");
  const routed = useSyncExternalStore(
    (listener) => {
      routedListeners.add(listener);
      return () => routedListeners.delete(listener);
    },
    () => readRouted(tenant.id),
    () => EMPTY,
  );

  const activity = useMemo(
    () => [...routed, ...seedActivity(tenant.id, tenant.agents)],
    [routed, tenant.id, tenant.agents],
  );
  const visible = activity.filter(
    (item) => filter === "All" || item.department === filter,
  );
  const awaiting = activity.filter(
    (item) => item.status === "Awaiting approval",
  ).length;

  function runRouting(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const result = routeRequest(trimmed);
    setDecision(result);
    const enabled = tenant.agents.includes(result.agent.name);
    const item: ActivityItem = {
      id: `routed-${Date.now()}`,
      time: "Just now",
      agent: result.agent.name,
      department: result.agent.department,
      channel: "Playground",
      summary: trimmed,
      status: !enabled
        ? "Routed"
        : result.agent.needsApproval
          ? "Awaiting approval"
          : "Completed",
    };
    writeRouted(tenant.id, [item, ...routed].slice(0, 12));
  }

  const stats = [
    { label: "Tasks in today's feed", value: String(activity.length) },
    { label: "Awaiting approval (UC-10)", value: String(awaiting) },
    {
      label: "Agents switched on",
      value: `${tenant.agents.length} of ${MICRO_AGENTS.length}`,
    },
    { label: "Channels connected", value: String(tenant.channels.length) },
  ];

  return (
    <div className="space-y-8">
      {/* Stats */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3"
          >
            <dt className="text-xs font-medium text-slate-500">{stat.label}</dt>
            <dd className="mt-1 text-2xl font-bold tracking-tight text-nexora-900">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      {/* Routing playground */}
      <section
        aria-labelledby="routing-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2
          id="routing-heading"
          className="text-base font-semibold text-nexora-900"
        >
          Try the router
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Type a request the way a customer or a team member would. The
          SuperAgent classifies it and sends it to one micro-agent — watch
          where it lands, and whether a human has to approve the result
          before anything goes out.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="routing-input" className="sr-only">
            Request to route
          </label>
          <input
            id="routing-input"
            type="text"
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") runRouting(request);
            }}
            placeholder="e.g. Reply to the WhatsApp customer asking about delivery"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200"
          />
          <button
            type="button"
            onClick={() => runRouting(request)}
            disabled={!request.trim()}
            className="rounded-lg bg-nexora-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Route it
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {ROUTING_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setRequest(example);
                runRouting(example);
              }}
              className="rounded-full border border-nexora-200 bg-nexora-50 px-2.5 py-1 text-left text-xs font-medium text-nexora-800 transition-colors hover:bg-nexora-100"
            >
              {example}
            </button>
          ))}
        </div>

        {decision && (
          <div
            className="animate-fade-up mt-5 rounded-xl border border-nexora-200 bg-nexora-50 p-4"
            role="status"
          >
            <ol className="space-y-2.5 text-sm text-slate-700">
              <li>
                <span className="font-semibold text-nexora-900">1. Received.</span>{" "}
                The request arrives at the SuperAgent for {tenant.name}.
              </li>
              <li>
                <span className="font-semibold text-nexora-900">
                  2. Classified.
                </span>{" "}
                {decision.matched.length > 0 ? (
                  <>
                    Matched{" "}
                    {decision.matched.map((word) => (
                      <code
                        key={word}
                        className="mx-0.5 rounded bg-white px-1.5 py-0.5 font-mono text-xs text-nexora-800"
                      >
                        {word}
                      </code>
                    ))}{" "}
                    — intent looks like {decision.agent.department.toLowerCase()}{" "}
                    work.
                  </>
                ) : (
                  <>
                    No clear intent matched, so the SuperAgent uses the safe
                    default: the Knowledge agent, which answers from documents
                    and never messages a customer on its own.
                  </>
                )}
              </li>
              <li>
                <span className="font-semibold text-nexora-900">3. Routed.</span>{" "}
                Sent to the{" "}
                <Link
                  href={decision.agent.href}
                  className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
                >
                  {decision.agent.name} Agent
                </Link>{" "}
                ({decision.agent.department}), which produces{" "}
                {decision.agent.output}.
                {decision.runnerUp && (
                  <>
                    {" "}
                    The {decision.runnerUp.name} Agent was the runner-up.
                  </>
                )}
              </li>
              <li>
                <span className="font-semibold text-nexora-900">
                  4. Approval gate.
                </span>{" "}
                {decision.agent.needsApproval ? (
                  <>
                    This output goes out to customers, so it waits in the{" "}
                    <Link
                      href="/approvals/"
                      className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
                    >
                      approval queue (UC-10)
                    </Link>{" "}
                    until a human approves it. Nothing is sent automatically.
                  </>
                ) : (
                  <>
                    Internal work like this does not need approval — it is
                    completed straight away and logged in the feed below.
                  </>
                )}
              </li>
            </ol>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Routing confidence: {decision.confidence}%
              </p>
              <div
                className="h-2 w-40 overflow-hidden rounded-full bg-white"
                role="img"
                aria-label={`Routing confidence ${decision.confidence} percent`}
              >
                <div
                  className="h-full rounded-full bg-nexora-teal"
                  style={{ width: `${decision.confidence}%` }}
                />
              </div>
              {!tenant.agents.includes(decision.agent.name) && (
                <p className="text-xs font-medium text-amber-800">
                  Note: the {decision.agent.name} Agent is not switched on for{" "}
                  {tenant.name} ({tenant.plan} plan), so in the real platform
                  this would queue until the agent is enabled. Try switching
                  workspace in the sidebar.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Agent map */}
      <section aria-labelledby="agent-map-heading">
        <h2
          id="agent-map-heading"
          className="text-base font-semibold text-nexora-900"
        >
          Agent map — {tenant.name}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Seven micro-agents in three departments, all reporting to the
          SuperAgent. Greyed-out agents are not switched on for this
          workspace.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {DEPARTMENTS.map((department) => (
            <div
              key={department}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <h3 className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                {department}
              </h3>
              <ul className="mt-3 space-y-3">
                {MICRO_AGENTS.filter(
                  (agent) => agent.department === department,
                ).map((agent) => {
                  const enabled = tenant.agents.includes(agent.name);
                  const tasks = activity.filter(
                    (item) => item.agent === agent.name,
                  ).length;
                  return (
                    <li
                      key={agent.name}
                      className={
                        enabled
                          ? "rounded-lg border border-nexora-200 bg-nexora-50 p-3"
                          : "rounded-lg border border-slate-200 bg-slate-50 p-3 opacity-60"
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Link
                          href={agent.href}
                          className="text-sm font-semibold text-nexora-900 hover:text-nexora-700"
                        >
                          {agent.name} Agent
                        </Link>
                        <span
                          className={
                            enabled
                              ? "rounded-full bg-nexora-teal px-2 py-0.5 text-[10px] font-bold text-white"
                              : "rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-500"
                          }
                        >
                          {enabled ? "ON" : "OFF"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {agent.job}
                      </p>
                      <p className="mt-2 text-xs font-medium text-slate-500">
                        {enabled
                          ? `${tasks} ${tasks === 1 ? "task" : "tasks"} in today's feed`
                          : "Not on this plan"}
                        {agent.needsApproval ? " · needs approval" : ""}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Activity feed */}
      <section
        aria-labelledby="activity-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="activity-heading"
            className="text-base font-semibold text-nexora-900"
          >
            Activity feed
          </h2>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter activity by department">
            {(["All", ...DEPARTMENTS] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                aria-pressed={filter === option}
                className={
                  filter === option
                    ? "rounded-full bg-nexora-700 px-3 py-1 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-nexora-50 hover:text-nexora-800"
                }
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Everything the SuperAgent has routed for {tenant.name}. Requests
          you route above appear at the top and are kept in your browser.
        </p>
        {visible.length === 0 ? (
          <p className="mt-4 rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
            No {filter} activity yet for this workspace. Route a request
            above to see it land here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {visible.map((item) => (
              <li key={item.id} className="flex gap-3 py-3">
                <span className="w-16 shrink-0 pt-0.5 text-xs font-medium text-slate-400">
                  {item.time}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-relaxed text-slate-700">
                    {item.summary}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-semibold text-nexora-800">
                      {item.agent} Agent
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.department}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.channel}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusClasses(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
