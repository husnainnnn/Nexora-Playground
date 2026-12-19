"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  SCORING_SIGNALS,
  lastActivityLabel,
  leadGrade,
  leadScore,
  recommendedAction,
  seedLeads,
  type Lead,
  type LeadGrade,
  type LeadStatus,
} from "@/lib/leads";

// Marketing Lead agent (Day 4).
//
// Enquiries from the connected channels, scored on fit and activity and
// ranked so the team knows who to contact first. Click a lead to see
// exactly which signals made its score, change its status, or add a lead
// of your own and watch the agent score it. Status changes and added
// leads are kept in localStorage per workspace, so the pipeline survives
// a refresh and stays isolated between tenants.

const STATUSES: LeadStatus[] = ["New", "Qualified", "Contacted", "Nurture"];
const SOURCES: Lead["source"][] = [
  "WhatsApp",
  "Instagram",
  "Messenger",
  "Email",
  "Website form",
];

interface LeadState {
  added: Lead[];
  status: Record<string, LeadStatus>;
}

const EMPTY_STATE: LeadState = { added: [], status: {} };

function storageKey(tenantId: string) {
  return `nexora-playground:leads:${tenantId}`;
}

// Tiny external store over localStorage, one pipeline per workspace (same
// pattern as TenantProvider): static prerender shows the seeded list,
// then the persisted changes swap in on the client without a mismatch.
const leadCache = new Map<string, LeadState>();
const leadListeners = new Set<() => void>();

function readState(tenantId: string): LeadState {
  const cached = leadCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LeadState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        status: parsed.status ?? {},
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  leadCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: LeadState) {
  leadCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the pipeline still works this visit.
  }
  leadListeners.forEach((listener) => listener());
}

function gradeClasses(grade: LeadGrade) {
  if (grade === "Hot") return "bg-red-100 text-red-800";
  if (grade === "Warm") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-600";
}

function scoreBarClasses(grade: LeadGrade) {
  if (grade === "Hot") return "bg-red-500";
  if (grade === "Warm") return "bg-amber-500";
  return "bg-slate-400";
}

export default function LeadAgent() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the filter and selection.
  return <LeadBoard key={tenant.id} />;
}

function LeadBoard() {
  const { tenant, user } = useTenant();
  const [filter, setFilter] = useState<"All" | LeadGrade>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const state = useSyncExternalStore(
    (listener) => {
      leadListeners.add(listener);
      return () => leadListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const leads = useMemo(() => {
    const all = [...state.added, ...seedLeads(tenant.id)].map((lead) => ({
      ...lead,
      status: state.status[lead.id] ?? lead.status,
    }));
    return all.sort((a, b) => leadScore(b) - leadScore(a));
  }, [state, tenant.id]);

  const visible =
    filter === "All"
      ? leads
      : leads.filter((lead) => leadGrade(leadScore(lead)) === filter);
  const selected =
    leads.find((lead) => lead.id === selectedId) ?? leads[0] ?? null;
  const agentOn = tenant.agents.includes("Lead");

  const stats = [
    { label: "Leads in pipeline", value: String(leads.length) },
    {
      label: "Hot (score 75+)",
      value: String(leads.filter((lead) => leadScore(lead) >= 75).length),
    },
    {
      label: "Qualified",
      value: String(leads.filter((lead) => lead.status === "Qualified").length),
    },
    {
      label: "Average score",
      value: leads.length
        ? String(
            Math.round(
              leads.reduce((sum, lead) => sum + leadScore(lead), 0) /
                leads.length,
            ),
          )
        : "—",
    },
  ];

  function setStatus(lead: Lead, status: LeadStatus) {
    writeState(tenant.id, {
      ...state,
      status: { ...state.status, [lead.id]: status },
    });
  }

  function addLead(lead: Lead) {
    writeState(tenant.id, { ...state, added: [lead, ...state.added] });
    setSelectedId(lead.id);
    setFilter("All");
  }

  return (
    <div className="space-y-6">
      {!agentOn && (
        <p
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
          role="note"
        >
          The Lead agent is not switched on for {tenant.name} on the{" "}
          {tenant.plan} plan, so this is a preview with demo leads — you can
          still try the scoring here. Switch to Cedar &amp; Co. Furniture or
          Atlas Fitness Club in the sidebar to see a workspace where it runs.
        </p>
      )}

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

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Ranked lead list */}
        <section
          aria-labelledby="lead-list-heading"
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="lead-list-heading"
              className="text-base font-semibold text-nexora-900"
            >
              Who to contact first
            </h2>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by grade">
              {(["All", "Hot", "Warm", "Cold"] as const).map((grade) => (
                <button
                  key={grade}
                  type="button"
                  onClick={() => setFilter(grade)}
                  aria-pressed={filter === grade}
                  className={
                    filter === grade
                      ? "rounded-full bg-nexora-700 px-3 py-1 text-xs font-semibold text-white"
                      : "rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                  }
                >
                  {grade}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Ranked by score: fit for the business plus recent activity.
            Select a lead to see how its score was built.
          </p>

          {visible.length === 0 ? (
            <p className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
              No {filter.toLowerCase()} leads in this workspace right now.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {visible.map((lead, index) => {
                const score = leadScore(lead);
                const grade = leadGrade(score);
                const isSelected = selected?.id === lead.id;
                return (
                  <li key={lead.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(lead.id)}
                      aria-pressed={isSelected}
                      className={
                        isSelected
                          ? "w-full rounded-lg bg-nexora-50 px-3 py-3 text-left"
                          : "w-full rounded-lg px-3 py-3 text-left transition-colors hover:bg-slate-50"
                      }
                    >
                      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="text-xs font-bold text-slate-400">
                          #{index + 1}
                        </span>
                        <span className="text-sm font-semibold text-nexora-900">
                          {lead.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          {lead.business}
                        </span>
                        <span
                          className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${gradeClasses(grade)}`}
                        >
                          {grade} · {score}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm text-slate-600">
                        {lead.interest}
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span>
                          {lead.source} · {lastActivityLabel(lead.daysAgo)}
                        </span>
                        <span>Status: {lead.status}</span>
                        <span>Owner: {lead.owner}</span>
                      </span>
                      <span
                        className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-100"
                        aria-hidden="true"
                      >
                        <span
                          className={`block h-full rounded-full ${scoreBarClasses(grade)}`}
                          style={{ width: `${score}%` }}
                        />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          {selected && (
            <section
              aria-labelledby="lead-detail-heading"
              className="animate-fade-up rounded-xl border border-slate-200 bg-white p-5"
              key={selected.id}
            >
              <h2
                id="lead-detail-heading"
                className="text-base font-semibold text-nexora-900"
              >
                {selected.name}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                {selected.business} · via {selected.source} ·{" "}
                {lastActivityLabel(selected.daysAgo).toLowerCase()}
              </p>

              <h3 className="mt-4 text-xs font-semibold tracking-wide text-slate-400 uppercase">
                How the score was built
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm">
                {selected.signals.map((signal) => (
                  <li
                    key={signal.label}
                    className="flex items-baseline justify-between gap-3"
                  >
                    <span className="text-slate-700">{signal.label}</span>
                    <span
                      className={
                        signal.points >= 0
                          ? "font-semibold text-nexora-teal-dark"
                          : "font-semibold text-red-700"
                      }
                    >
                      {signal.points >= 0 ? `+${signal.points}` : signal.points}
                    </span>
                  </li>
                ))}
                <li className="flex items-baseline justify-between gap-3 border-t border-slate-100 pt-2">
                  <span className="font-semibold text-nexora-900">
                    Total score
                  </span>
                  <span className="font-bold text-nexora-900">
                    {leadScore(selected)} · {leadGrade(leadScore(selected))}
                  </span>
                </li>
              </ul>

              <h3 className="mt-4 text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Agent recommendation
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {recommendedAction(selected)}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <label
                  htmlFor="lead-status"
                  className="text-sm font-medium text-slate-700"
                >
                  Status
                </label>
                <select
                  id="lead-status"
                  value={selected.status}
                  onChange={(event) =>
                    setStatus(selected, event.target.value as LeadStatus)
                  }
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-slate-500">
                  Owner: {selected.owner}
                </span>
              </div>
            </section>
          )}

          <AddLeadForm
            owner={user?.name ?? "Husnain Sattar"}
            onAdd={addLead}
          />
        </div>
      </div>
    </div>
  );
}

function AddLeadForm({
  owner,
  onAdd,
}: {
  owner: string;
  onAdd: (lead: Lead) => void;
}) {
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [interest, setInterest] = useState("");
  const [source, setSource] = useState<Lead["source"]>("WhatsApp");
  const [ticked, setTicked] = useState<Set<string>>(new Set());

  const signals = SCORING_SIGNALS.filter((signal) => ticked.has(signal.label));
  const preview: Lead = {
    id: "preview",
    name: name.trim() || "New lead",
    business: business.trim(),
    source,
    interest: interest.trim(),
    status: "New",
    owner,
    daysAgo: 0,
    signals,
  };
  const score = leadScore(preview);
  const canAdd = name.trim().length > 0 && interest.trim().length > 0;

  function toggle(label: string) {
    setTicked((current) => {
      const next = new Set(current);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  function submit() {
    if (!canAdd) return;
    onAdd({ ...preview, id: `lead-${Date.now()}` });
    setName("");
    setBusiness("");
    setInterest("");
    setTicked(new Set());
  }

  const inputClasses =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

  return (
    <section
      aria-labelledby="add-lead-heading"
      className="rounded-xl border border-slate-200 bg-white p-5"
    >
      <h2
        id="add-lead-heading"
        className="text-base font-semibold text-nexora-900"
      >
        Add a lead, watch it score
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">
        In the real platform these arrive from your channels on their own.
        Here, type one in and tick what you know about them.
      </p>

      <div className="mt-4 space-y-3">
        <div>
          <label htmlFor="lead-name" className="text-sm font-medium text-slate-700">
            Name
          </label>
          <input
            id="lead-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Ahmed Raza"
            className={`mt-1 ${inputClasses}`}
          />
        </div>
        <div>
          <label htmlFor="lead-business" className="text-sm font-medium text-slate-700">
            Business or context
          </label>
          <input
            id="lead-business"
            type="text"
            value={business}
            onChange={(event) => setBusiness(event.target.value)}
            placeholder="e.g. Boutique hotel, 20 rooms"
            className={`mt-1 ${inputClasses}`}
          />
        </div>
        <div>
          <label htmlFor="lead-interest" className="text-sm font-medium text-slate-700">
            What are they interested in?
          </label>
          <input
            id="lead-interest"
            type="text"
            value={interest}
            onChange={(event) => setInterest(event.target.value)}
            placeholder="e.g. Furniture for the lobby"
            className={`mt-1 ${inputClasses}`}
          />
        </div>
        <div>
          <label htmlFor="lead-source" className="text-sm font-medium text-slate-700">
            Arrived via
          </label>
          <select
            id="lead-source"
            value={source}
            onChange={(event) => setSource(event.target.value as Lead["source"])}
            className={`mt-1 bg-white ${inputClasses}`}
          >
            {SOURCES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="text-sm font-medium text-slate-700">
          What do you know about them?
        </legend>
        <ul className="mt-2 space-y-1.5">
          {SCORING_SIGNALS.map((signal) => (
            <li key={signal.label}>
              <label className="flex cursor-pointer items-baseline gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={ticked.has(signal.label)}
                  onChange={() => toggle(signal.label)}
                  className="h-4 w-4 shrink-0 translate-y-0.5 accent-nexora-700"
                />
                <span className="flex-1">{signal.label}</span>
                <span
                  className={
                    signal.points >= 0
                      ? "text-xs font-semibold text-nexora-teal-dark"
                      : "text-xs font-semibold text-red-700"
                  }
                >
                  {signal.points >= 0 ? `+${signal.points}` : signal.points}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-sm text-slate-600" role="status">
          Score:{" "}
          <span className="font-bold text-nexora-900">{score}</span>{" "}
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${gradeClasses(leadGrade(score))}`}
          >
            {leadGrade(score)}
          </span>
        </p>
        <button
          type="button"
          onClick={submit}
          disabled={!canAdd}
          className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Add lead
        </button>
      </div>
      {!canAdd && (
        <p className="mt-2 text-xs text-slate-500">
          A name and an interest are enough to add them.
        </p>
      )}
    </section>
  );
}
