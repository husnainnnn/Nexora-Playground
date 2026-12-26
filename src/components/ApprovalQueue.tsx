"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  DEPARTMENTS,
  checkDraft,
  seedRequests,
  simulatedRequest,
  type ApprovalRequest,
  type ApprovalStatus,
  type Department,
} from "@/lib/approvals";

// Approval queue, UC-10 (Day 11).
//
// The human-in-the-loop gate: every critical outbound action an agent
// drafts waits here. A human reads the exact text, can edit it, then
// approves or rejects it with a note. Nothing is sent, published or
// scheduled before that decision, and every decision lands in an audit
// log. Decisions, edits and simulated requests persist in localStorage
// per workspace.

interface Decision {
  status: ApprovalStatus;
  /** The body as approved/edited; absent means the seeded draft. */
  body?: string;
  note?: string;
  decidedBy?: string;
}

interface AuditEntry {
  text: string;
  time: string;
}

interface ApprovalState {
  added: ApprovalRequest[];
  decisions: Record<string, Decision>;
  audit: AuditEntry[];
  simulated: number;
}

const EMPTY_STATE: ApprovalState = {
  added: [],
  decisions: {},
  audit: [],
  simulated: 0,
};

function storageKey(tenantId: string) {
  return `nexora-playground:approvals:${tenantId}`;
}

// Tiny external store over localStorage, one queue per workspace (same
// pattern as the other agents): static prerender shows the seeded
// queue, then persisted decisions swap in on the client.
const approvalCache = new Map<string, ApprovalState>();
const approvalListeners = new Set<() => void>();

function readState(tenantId: string): ApprovalState {
  const cached = approvalCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ApprovalState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        decisions: parsed.decisions ?? {},
        audit: Array.isArray(parsed.audit) ? parsed.audit : [],
        simulated: typeof parsed.simulated === "number" ? parsed.simulated : 0,
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  approvalCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: ApprovalState) {
  approvalCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the queue still works now.
  }
  approvalListeners.forEach((listener) => listener());
}

function statusClasses(status: ApprovalStatus) {
  if (status === "Approved") return "bg-emerald-100 text-emerald-800";
  if (status === "Rejected") return "bg-red-100 text-red-800";
  return "bg-amber-100 text-amber-800";
}

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

export default function ApprovalQueue() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the queue.
  return <Queue key={tenant.id} />;
}

function Queue() {
  const { tenant, user } = useTenant();
  const state = useSyncExternalStore(
    (listener) => {
      approvalListeners.add(listener);
      return () => approvalListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const requests = useMemo(
    () =>
      [...state.added, ...seedRequests(tenant.id)].map((request) => {
        const decision = state.decisions[request.id];
        return decision
          ? {
              ...request,
              status: decision.status,
              body: decision.body ?? request.body,
            }
          : request;
      }),
    [state, tenant.id],
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | ApprovalStatus>(
    "Pending",
  );
  const [departmentFilter, setDepartmentFilter] = useState<
    "All" | Department
  >("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const approver = user?.name ?? "Husnain Sattar";
  const pending = requests.filter((item) => item.status === "Pending");
  const approved = requests.filter((item) => item.status === "Approved");
  const rejected = requests.filter((item) => item.status === "Rejected");
  const editedCount = Object.values(state.decisions).filter(
    (decision) => decision.body !== undefined,
  ).length;

  const visible = requests.filter((item) => {
    if (statusFilter !== "All" && item.status !== statusFilter) return false;
    if (departmentFilter !== "All" && item.department !== departmentFilter)
      return false;
    const haystack =
      `${item.title} ${item.agent} ${item.channel} ${item.recipient} ${item.body}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });

  const selected =
    requests.find((item) => item.id === selectedId) ??
    visible.find((item) => item.status === "Pending") ??
    visible[0] ??
    null;

  function decide(
    request: ApprovalRequest,
    status: ApprovalStatus,
    body: string,
    note: string,
  ) {
    const edited = body.trim() !== request.body.trim();
    const verb =
      status === "Approved"
        ? edited
          ? "approved after edits"
          : "approved as drafted"
        : status === "Rejected"
          ? "rejected"
          : "sent back to Pending";
    writeState(tenant.id, {
      ...state,
      decisions: {
        ...state.decisions,
        [request.id]: {
          status,
          body: edited ? body.trim() : undefined,
          note: note.trim() || undefined,
          decidedBy: approver,
        },
      },
      audit: [
        {
          text: `${approver} ${verb}: "${request.title}" (${request.agent} → ${request.channel}).${
            note.trim() ? ` Note: ${note.trim()}` : ""
          }`,
          time: "Just now",
        },
        ...state.audit,
      ].slice(0, 30),
    });
    setNotice(
      status === "Approved"
        ? `Approved${edited ? " with your edits" : ""} — in the live platform this is the moment it would go out on ${request.channel}. Nothing was actually sent from this demo.`
        : status === "Rejected"
          ? "Rejected — the agent keeps the draft and your note, and nothing goes out."
          : "Back in the queue as Pending.",
    );
  }

  function simulate() {
    const request = simulatedRequest(state.simulated);
    writeState(tenant.id, {
      ...state,
      added: [request, ...state.added],
      simulated: state.simulated + 1,
      audit: [
        {
          text: `${request.agent} queued "${request.title}" for UC-10 approval.`,
          time: "Just now",
        },
        ...state.audit,
      ].slice(0, 30),
    });
    setStatusFilter("Pending");
    setDepartmentFilter("All");
    setSearch("");
    setSelectedId(request.id);
    setNotice(
      "A new agent action just hit the UC-10 gate. It cannot go out until you decide.",
    );
  }

  const stats: Array<[string, string]> = [
    ["Waiting for a human", String(pending.length)],
    ["Approved", String(approved.length)],
    ["Rejected", String(rejected.length)],
    ["Edited before deciding", String(editedCount)],
    ["High-risk waiting", String(pending.filter((i) => i.risk === "High").length)],
    ["Decisions logged", String(state.audit.length)],
  ];

  return (
    <div className="space-y-6">
      <section
        aria-label="Approval queue statistics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3"
          >
            <p className="text-lg font-bold text-nexora-900">{value}</p>
            <p className="text-xs font-medium text-slate-500">{label}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-5 py-4">
        <h2 className="text-sm font-semibold text-nexora-900">
          How UC-10 works in {tenant.name}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Agents draft freely, but a critical outbound action — a customer
          message, a priced proposal, a campaign, a shared follow-up —
          stops here. You read the exact text, edit it if it needs work,
          then approve or reject it. Only an approval lets it out, on the
          channel shown, and every decision is written to the audit log
          below with your name on it. You are reviewing as {approver}
          {user ? "" : " (demo approver — sign in to use your own name)"}.
        </p>
        <button
          type="button"
          onClick={simulate}
          className="mt-3 rounded-lg border border-nexora-300 bg-white px-4 py-2 text-sm font-semibold text-nexora-800 transition-colors hover:bg-nexora-50"
        >
          Simulate an agent request
        </button>
      </section>

      {notice && (
        <p
          role="status"
          className="rounded-xl border border-nexora-200 bg-nexora-50 px-5 py-3 text-sm text-nexora-900"
        >
          {notice}
        </p>
      )}

      {/* Filters */}
      <section
        aria-label="Filter the queue"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          {(["Pending", "Approved", "Rejected", "All"] as const).map(
            (status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                aria-pressed={statusFilter === status}
                className={
                  statusFilter === status
                    ? "rounded-full bg-nexora-700 px-3 py-1.5 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                }
              >
                {status}
                {status === "Pending" && pending.length > 0
                  ? ` (${pending.length})`
                  : ""}
              </button>
            ),
          )}
          <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />
          {(["All", ...DEPARTMENTS] as const).map((department) => (
            <button
              key={department}
              type="button"
              onClick={() => setDepartmentFilter(department)}
              aria-pressed={departmentFilter === department}
              className={
                departmentFilter === department
                  ? "rounded-full bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white"
                  : "rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              }
            >
              {department}
            </button>
          ))}
        </div>
        <label htmlFor="approval-search" className="sr-only">
          Search the approval queue
        </label>
        <input
          id="approval-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by title, agent, channel or recipient…"
          className={`${inputClasses} mt-3`}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Queue list */}
        <section aria-label="Requests" className="lg:col-span-2">
          {visible.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center">
              <p className="text-sm font-semibold text-nexora-900">
                {statusFilter === "Pending"
                  ? "Queue clear — nothing is waiting on a human."
                  : "Nothing matches these filters."}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {statusFilter === "Pending"
                  ? "Simulate an agent request above to watch the gate work."
                  : "Try a different status, department or search."}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    aria-current={selected?.id === item.id || undefined}
                    className={
                      selected?.id === item.id
                        ? "w-full rounded-xl border-2 border-nexora-600 bg-white px-4 py-3 text-left"
                        : "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left transition-colors hover:border-nexora-300"
                    }
                  >
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusClasses(item.status)}`}
                      >
                        {item.status}
                      </span>
                      {item.risk === "High" && item.status === "Pending" && (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-800">
                          High risk
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.department} · {item.agent}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold text-nexora-900">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      To {item.recipient} via {item.channel} · {item.time} ·
                      requested by {item.requestedBy}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Detail / decision panel */}
        <section aria-label="Review request" className="lg:col-span-3">
          {selected ? (
            <ReviewPanel
              key={`${selected.id}-${selected.status}`}
              request={selected}
              decision={state.decisions[selected.id]}
              onDecide={decide}
            />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white px-5 py-8 text-center text-sm text-slate-600">
              Pick a request to review it.
            </div>
          )}
        </section>
      </div>

      {/* Audit log */}
      <section
        aria-label="Audit log"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4"
      >
        <h2 className="text-base font-semibold text-nexora-900">Audit log</h2>
        <p className="mt-1 text-sm text-slate-600">
          Who let what out, and what was stopped. In the live platform this
          is written for every UC-10 decision in the workspace.
        </p>
        {state.audit.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No decisions yet in this browser — approve, edit or reject a
            request above and it will be recorded here.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {state.audit.slice(0, 10).map((entry, index) => (
              <li
                key={`${entry.text}-${index}`}
                className="flex flex-wrap items-baseline gap-x-2 border-t border-slate-100 pt-2 text-sm first:border-t-0 first:pt-0"
              >
                <span className="text-slate-800">{entry.text}</span>
                <span className="text-xs text-slate-400">{entry.time}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ReviewPanel({
  request,
  decision,
  onDecide,
}: {
  request: ApprovalRequest;
  decision?: Decision;
  onDecide: (
    request: ApprovalRequest,
    status: ApprovalStatus,
    body: string,
    note: string,
  ) => void;
}) {
  const [body, setBody] = useState(request.body);
  const [note, setNote] = useState(decision?.note ?? "");
  const checks = checkDraft(body, request.recipient);
  const edited = body.trim() !== request.body.trim();
  const decided = request.status !== "Pending";

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusClasses(request.status)}`}
        >
          {request.status}
        </span>
        <span className="text-[11px] font-medium text-slate-500">
          {request.department} · {request.agent} · {request.time}
        </span>
      </div>
      <h2 className="mt-2 text-base font-semibold text-nexora-900">
        {request.title}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        To <span className="font-medium text-slate-800">{request.recipient}</span>{" "}
        via {request.channel} · requested by {request.requestedBy}
      </p>

      <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
        <p className="text-xs font-semibold tracking-wide text-amber-800 uppercase">
          Why a human has to decide
        </p>
        <p className="mt-1 text-sm leading-relaxed text-amber-900">
          {request.why}
        </p>
        <p className="mt-2 text-xs text-amber-800">
          Agent checks before queueing: {request.checks.join(" · ")}
        </p>
      </div>

      <label
        htmlFor={`approval-body-${request.id}`}
        className="mt-4 block text-xs font-semibold tracking-wide text-slate-400 uppercase"
      >
        {decided ? "Text as decided" : "Exact text that would go out — edit it here"}
      </label>
      <textarea
        id={`approval-body-${request.id}`}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        rows={6}
        disabled={decided}
        className={`${inputClasses} mt-1.5 leading-relaxed disabled:bg-slate-50 disabled:text-slate-600`}
      />
      {edited && !decided && (
        <p className="mt-1.5 text-xs font-medium text-nexora-800">
          You have edited the agent&apos;s draft — approving sends your
          version, and the audit log records that it was edited.
        </p>
      )}

      <h3 className="mt-4 text-xs font-semibold tracking-wide text-slate-400 uppercase">
        Draft checks{edited ? " (on your edited version)" : ""}
      </h3>
      <ul className="mt-2 space-y-1.5">
        {checks.map((check) => (
          <li key={check.label} className="flex items-baseline gap-2 text-sm">
            <span
              aria-hidden="true"
              className={
                check.ok
                  ? "font-bold text-emerald-600"
                  : "font-bold text-amber-600"
              }
            >
              {check.ok ? "✓" : "!"}
            </span>
            <span>
              <span className="font-medium text-slate-800">{check.label}.</span>{" "}
              <span className="text-slate-600">{check.detail}</span>
            </span>
          </li>
        ))}
      </ul>

      {decided ? (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="text-sm text-slate-600">
            {request.status} by {decision?.decidedBy ?? "the workspace team"}
            {decision?.note ? ` — “${decision.note}”` : "."}
          </p>
          <button
            type="button"
            onClick={() => onDecide(request, "Pending", body, note)}
            className="mt-3 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Send back to Pending
          </button>
        </div>
      ) : (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <label
            htmlFor={`approval-note-${request.id}`}
            className="block text-xs font-semibold tracking-wide text-slate-400 uppercase"
          >
            Decision note (optional, goes in the audit log)
          </label>
          <input
            id={`approval-note-${request.id}`}
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="e.g. Discount confirmed with the workshop"
            className={`${inputClasses} mt-1.5`}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={body.trim().length < 20}
              onClick={() => onDecide(request, "Approved", body, note)}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {edited ? "Approve my edited version" : "Approve and send"}
            </button>
            <button
              type="button"
              onClick={() => onDecide(request, "Rejected", body, note)}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-800"
            >
              Reject
            </button>
            {edited && (
              <button
                type="button"
                onClick={() => setBody(request.body)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Undo my edits
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Approving is the only way this leaves the business. In this demo
            nothing is actually sent — the decision is recorded in your
            browser.
          </p>
        </div>
      )}
    </div>
  );
}
