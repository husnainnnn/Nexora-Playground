"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTenant } from "@/components/TenantProvider";
import {
  scale,
  scaleHours,
  seedAnalytics,
  type RangeDays,
} from "@/lib/analytics";
import type { Department } from "@/lib/superagent";

// Analytics (Day 13).
//
// The numbers behind the platform for one workspace: tasks routed per
// day, how each micro-agent is performing, what the UC-10 queue does to
// drafts (approved as written, edited, rejected), channel traffic, and
// usage against the plan. Figures are seeded demo data per workspace
// and scale with the 7 / 14 / 30-day range; the chosen range and
// department filter persist in localStorage per workspace.

type DeptFilter = "All" | Department;

interface ViewState {
  range: RangeDays;
  dept: DeptFilter;
}

const DEFAULT_VIEW: ViewState = { range: 14, dept: "All" };
const RANGES: RangeDays[] = [7, 14, 30];
const DEPTS: DeptFilter[] = ["All", "Marketing", "Sales", "Operations"];

const viewCache = new Map<string, ViewState>();
const viewListeners = new Set<() => void>();

function storageKey(tenantId: string) {
  return `nexora-playground:analytics:${tenantId}`;
}

function readView(tenantId: string): ViewState {
  const cached = viewCache.get(tenantId);
  if (cached) return cached;
  let view = DEFAULT_VIEW;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ViewState>;
      view = {
        range: RANGES.includes(parsed.range as RangeDays)
          ? (parsed.range as RangeDays)
          : 14,
        dept: DEPTS.includes(parsed.dept as DeptFilter)
          ? (parsed.dept as DeptFilter)
          : "All",
      };
    }
  } catch {
    view = DEFAULT_VIEW;
  }
  viewCache.set(tenantId, view);
  return view;
}

function writeView(tenantId: string, view: ViewState) {
  viewCache.set(tenantId, view);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(view));
  } catch {
    // Storage unavailable (private mode); the view still applies now.
  }
  viewListeners.forEach((listener) => listener());
}

const DEPT_COLORS: Record<Department, string> = {
  Marketing: "#2f7fb8",
  Sales: "#0e7c86",
  Operations: "#334155",
};

function pct(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

export default function AnalyticsDashboard() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the view.
  return <Dashboard key={tenant.id} />;
}

function Dashboard() {
  const { tenant } = useTenant();
  const view = useSyncExternalStore(
    (listener) => {
      viewListeners.add(listener);
      return () => viewListeners.delete(listener);
    },
    () => readView(tenant.id),
    () => DEFAULT_VIEW,
  );
  const [hoverDay, setHoverDay] = useState<number | null>(null);

  const data = useMemo(() => seedAnalytics(tenant.id), [tenant.id]);
  const { range, dept } = view;

  const daily = data.dailyTasks.slice(30 - range);
  const maxDay = Math.max(...daily, 1);
  const totalTasks = daily.reduce((sum, n) => sum + n, 0);
  const prevTotal = data.dailyTasks
    .slice(Math.max(0, 30 - range * 2), 30 - range)
    .reduce((sum, n) => sum + n, 0);
  const taskTrend = prevTotal
    ? Math.round(((totalTasks - prevTotal) / prevTotal) * 100)
    : 0;

  const activeAgents = data.agents.filter((a) => tenant.agents.includes(a.agent));
  const hoursSaved = activeAgents.reduce((sum, a) => sum + a.hoursSaved, 0);
  const approvalsSent = scale(data.approvals.sent, range);
  const asDraftedPct = pct(
    data.approvals.approvedAsDrafted,
    data.approvals.sent - data.approvals.stillWaiting,
  );

  const deptTotals = (["Marketing", "Sales", "Operations"] as Department[]).map(
    (name) => ({
      name,
      tasks: scale(
        data.agents
          .filter((a) => a.department === name)
          .reduce((sum, a) => sum + a.tasks, 0),
        range,
      ),
    }),
  );
  const deptGrand = deptTotals.reduce((sum, d) => sum + d.tasks, 0);

  const shownAgents = data.agents.filter(
    (a) => dept === "All" || a.department === dept,
  );
  const busiest = [...activeAgents].sort((a, b) => b.tasks - a.tasks)[0];
  const topChannel = [...data.channels].sort(
    (a, b) => b.inbound - a.inbound,
  )[0];
  const usagePct = pct(data.usage.tasksUsed, data.usage.tasksAllowance);

  const stats = [
    {
      label: `Tasks routed (${range} days)`,
      value: totalTasks.toLocaleString(),
      note:
        taskTrend === 0
          ? "level with the period before"
          : `${taskTrend > 0 ? "up" : "down"} ${Math.abs(taskTrend)}% on the period before`,
    },
    {
      label: "Staff time saved",
      value: `${scaleHours(hoursSaved, range)} hrs`,
      note: "drafting, scoring and summarising done by agents",
    },
    {
      label: "Drafts sent to UC-10",
      value: approvalsSent.toLocaleString(),
      note: `${asDraftedPct}% approved exactly as drafted`,
    },
    {
      label: "Median approval wait",
      value: data.approvals.medianWait,
      note: `${scale(data.approvals.stillWaiting, range)} still waiting now`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Range + department controls */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">Range</span>
          <div className="flex overflow-hidden rounded-lg border border-slate-300">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => writeView(tenant.id, { ...view, range: r })}
                aria-pressed={range === r}
                className={
                  range === r
                    ? "bg-nexora-700 px-3 py-1.5 text-sm font-semibold text-white"
                    : "bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-nexora-50"
                }
              >
                {r} days
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600">Department</span>
          <div className="flex flex-wrap gap-1.5">
            {DEPTS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => writeView(tenant.id, { ...view, dept: d })}
                aria-pressed={dept === d}
                className={
                  dept === d
                    ? "rounded-full bg-nexora-700 px-3 py-1 text-sm font-semibold text-white"
                    : "rounded-full border border-slate-300 bg-white px-3 py-1 text-sm font-medium text-slate-700 hover:bg-nexora-50"
                }
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Headline stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-bold text-nexora-900">
              {stat.value}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {stat.note}
            </p>
          </div>
        ))}
      </div>

      {/* Daily volume + department split */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-nexora-900">
              Tasks routed per day
            </h2>
            <p className="text-xs text-slate-500" aria-live="polite">
              {hoverDay === null
                ? "Hover a bar for the day's count"
                : `${range - hoverDay} day${range - hoverDay === 1 ? "" : "s"} ago: ${daily[hoverDay]} tasks`}
            </p>
          </div>
          <div
            className="mt-4 flex h-36 items-end gap-1"
            role="img"
            aria-label={`Bar chart of tasks per day over the last ${range} days, peaking at ${maxDay} tasks`}
          >
            {daily.map((count, i) => (
              <button
                key={i}
                type="button"
                aria-label={`${range - i} days ago, ${count} tasks`}
                onMouseEnter={() => setHoverDay(i)}
                onMouseLeave={() => setHoverDay(null)}
                onFocus={() => setHoverDay(i)}
                onBlur={() => setHoverDay(null)}
                className="flex min-w-0 flex-1 items-end self-stretch"
              >
                <span
                  className={
                    hoverDay === i
                      ? "w-full rounded-t bg-nexora-teal"
                      : "w-full rounded-t bg-nexora-500"
                  }
                  style={{ height: `${Math.max(4, (count / maxDay) * 100)}%` }}
                />
              </button>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-slate-500">
            <span>{range} days ago</span>
            <span>today</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Weekends dip and Mondays spike — the SuperAgent queues what
            arrives out of hours, so nothing waits for the office to open.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-nexora-900">
            Work by department
          </h2>
          <div className="mt-4 space-y-4">
            {deptTotals.map((d) => (
              <div key={d.name}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium text-slate-700">{d.name}</span>
                  <span className="text-slate-500">
                    {d.tasks.toLocaleString()} tasks · {pct(d.tasks, deptGrand)}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct(d.tasks, deptGrand)}%`,
                      backgroundColor: DEPT_COLORS[d.name],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          {busiest && (
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              Busiest agent:{" "}
              <Link
                href={busiest.href}
                className="font-semibold text-nexora-700 hover:text-nexora-800"
              >
                {busiest.agent} Agent
              </Link>{" "}
              with {scale(busiest.tasks, range).toLocaleString()} tasks in
              this range.
            </p>
          )}
        </section>
      </div>

      {/* Agent performance */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-nexora-900">
            Agent performance
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Every micro-agent on the platform. Agents outside this
            workspace&apos;s {tenant.plan} plan show as not on plan — switch
            workspace to see them working.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs tracking-wide text-slate-500 uppercase">
                <th className="px-5 py-3 font-semibold">Agent</th>
                <th className="px-3 py-3 font-semibold">Tasks</th>
                <th className="px-3 py-3 font-semibold">Finished clean</th>
                <th className="px-3 py-3 font-semibold">Median draft</th>
                <th className="px-3 py-3 font-semibold">Approved as drafted</th>
                <th className="px-3 py-3 font-semibold">Time saved</th>
                <th className="px-5 py-3 font-semibold">Trend</th>
              </tr>
            </thead>
            <tbody>
              {shownAgents.map((a) => {
                const onPlan = tenant.agents.includes(a.agent);
                return (
                  <tr
                    key={a.agent}
                    className={
                      onPlan
                        ? "border-b border-slate-100 last:border-0"
                        : "border-b border-slate-100 text-slate-400 last:border-0"
                    }
                  >
                    <td className="px-5 py-3">
                      {onPlan ? (
                        <Link
                          href={a.href}
                          className="font-semibold text-nexora-700 hover:text-nexora-800"
                        >
                          {a.agent} Agent
                        </Link>
                      ) : (
                        <span className="font-semibold">{a.agent} Agent</span>
                      )}
                      <span className="block text-xs text-slate-500">
                        {a.department}
                        {onPlan ? "" : " · not on plan"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {onPlan ? scale(a.tasks, range).toLocaleString() : "—"}
                    </td>
                    <td className="px-3 py-3">
                      {onPlan ? `${a.completedPct}%` : "—"}
                    </td>
                    <td className="px-3 py-3">
                      {onPlan ? `${a.medianMinutes} min` : "—"}
                    </td>
                    <td className="px-3 py-3">
                      {!onPlan
                        ? "—"
                        : a.approvalsSent === 0
                          ? "no approval needed"
                          : `${a.approvedAsDraftedPct}% of ${scale(a.approvalsSent, range)}`}
                    </td>
                    <td className="px-3 py-3">
                      {onPlan ? `${scaleHours(a.hoursSaved, range)} hrs` : "—"}
                    </td>
                    <td className="px-5 py-3">
                      {!onPlan || a.trendPct === 0 ? (
                        "—"
                      ) : (
                        <span
                          className={
                            a.trendPct > 0
                              ? "font-medium text-emerald-700"
                              : "font-medium text-red-700"
                          }
                        >
                          {a.trendPct > 0 ? "+" : ""}
                          {a.trendPct}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* UC-10 outcomes + channel traffic */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-nexora-900">
            What UC-10 does to drafts
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Nothing critical leaves without a human. Here is how the{" "}
            {approvalsSent.toLocaleString()} drafts in this range ended up —
            most go out exactly as the agent wrote them, and the edits show
            where a person still adds judgement.
          </p>
          <div
            className="mt-4 flex h-4 overflow-hidden rounded-full"
            role="img"
            aria-label={`Approval outcomes: ${pct(data.approvals.approvedAsDrafted, data.approvals.sent)}% approved as drafted, ${pct(data.approvals.approvedAfterEdit, data.approvals.sent)}% approved after edit, ${pct(data.approvals.rejected, data.approvals.sent)}% rejected, ${pct(data.approvals.stillWaiting, data.approvals.sent)}% still waiting`}
          >
            <div
              className="bg-nexora-teal"
              style={{
                width: `${pct(data.approvals.approvedAsDrafted, data.approvals.sent)}%`,
              }}
            />
            <div
              className="bg-nexora-400"
              style={{
                width: `${pct(data.approvals.approvedAfterEdit, data.approvals.sent)}%`,
              }}
            />
            <div
              className="bg-red-400"
              style={{
                width: `${pct(data.approvals.rejected, data.approvals.sent)}%`,
              }}
            />
            <div
              className="bg-slate-300"
              style={{
                width: `${pct(data.approvals.stillWaiting, data.approvals.sent)}%`,
              }}
            />
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
            <li>
              <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-nexora-teal" />
              Approved as drafted —{" "}
              {scale(data.approvals.approvedAsDrafted, range).toLocaleString()}
            </li>
            <li>
              <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-nexora-400" />
              Approved after an edit —{" "}
              {scale(data.approvals.approvedAfterEdit, range).toLocaleString()}
            </li>
            <li>
              <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-red-400" />
              Rejected —{" "}
              {scale(data.approvals.rejected, range).toLocaleString()}
            </li>
            <li>
              <span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-slate-300" />
              Still waiting —{" "}
              {scale(data.approvals.stillWaiting, range).toLocaleString()} ·{" "}
              <Link
                href="/approvals/"
                className="font-semibold text-nexora-700 hover:text-nexora-800"
              >
                open the queue
              </Link>
            </li>
          </ul>
          <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600">
            Decisions by approver:{" "}
            {data.approvals.approvers
              .map((a) => `${a.name} (${scale(a.decisions, range)})`)
              .join(" · ")}
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-nexora-900">
            Channel traffic
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Messages in and out on each connected channel, with the median
            first response a customer waits for.
          </p>
          <div className="mt-4 space-y-4">
            {data.channels.map((c) => {
              const inbound = scale(c.inbound, range);
              const outbound = scale(c.outbound, range);
              const max = Math.max(
                ...data.channels.map((x) => scale(x.inbound, range)),
                1,
              );
              return (
                <div key={c.channel}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <span className="font-medium text-slate-700">
                      {c.channel}
                    </span>
                    <span className="text-slate-500">
                      {inbound.toLocaleString()} in ·{" "}
                      {outbound.toLocaleString()} out · first reply{" "}
                      {c.firstResponse}
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-nexora-600"
                        style={{ width: `${(inbound / max) * 100}%` }}
                      />
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-nexora-teal"
                        style={{ width: `${(outbound / max) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {topChannel && (
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              {topChannel.channel} brings in the most enquiries — see them
              land in the{" "}
              <Link
                href="/sales/inbox/"
                className="font-semibold text-nexora-700 hover:text-nexora-800"
              >
                unified inbox
              </Link>{" "}
              and how each channel is wired up on the{" "}
              <Link
                href="/channels/"
                className="font-semibold text-nexora-700 hover:text-nexora-800"
              >
                Channels hub
              </Link>
              .
            </p>
          )}
        </section>
      </div>

      {/* Plan usage */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-nexora-900">
            Usage on the {data.usage.plan} plan
          </h2>
          <p className="text-sm text-slate-500">
            {usagePct >= 75
              ? "Getting close to the task allowance — worth watching before the month ends."
              : "Comfortably inside the plan this month."}
          </p>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "Agent tasks this month",
              used: data.usage.tasksUsed,
              total: data.usage.tasksAllowance,
            },
            {
              label: "Team seats",
              used: data.usage.seatsUsed,
              total: data.usage.seatsAllowance,
            },
            {
              label: "Channels connected",
              used: data.usage.channelsUsed,
              total: data.usage.channelsAllowance,
            },
            {
              label: "Knowledge chunks indexed",
              used: data.usage.knowledgeChunks,
              total: Math.max(data.usage.knowledgeChunks, 200),
              note: `across ${data.usage.knowledgeDocs} documents`,
            },
          ].map((row) => (
            <div key={row.label}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-slate-700">{row.label}</span>
                <span className="text-slate-500">
                  {row.used.toLocaleString()} / {row.total.toLocaleString()}
                </span>
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={
                    pct(row.used, row.total) >= 85
                      ? "h-full rounded-full bg-amber-500"
                      : "h-full rounded-full bg-nexora-600"
                  }
                  style={{ width: `${pct(row.used, row.total)}%` }}
                />
              </div>
              {row.note && (
                <p className="mt-1 text-xs text-slate-500">{row.note}</p>
              )}
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Demo figures for this workspace — in the live platform these come
          from the per-tenant task, approval and message logs. Switch
          workspace in the sidebar to compare another business.
        </p>
      </section>
    </div>
  );
}
