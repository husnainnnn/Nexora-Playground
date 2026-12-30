"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  DISCOUNT_OPTIONS,
  PROPOSAL_STATUSES,
  VALIDITY_OPTIONS,
  catalogue,
  checkProposal,
  formatRs,
  proposalIdeas,
  proposalText,
  proposalTotals,
  seedProposals,
  timelineOptions,
  type Proposal,
  type ProposalLine,
  type ProposalStatus,
} from "@/lib/proposals";

// Sales Proposal agent (Day 7).
//
// Builds a tailored proposal from the workspace's own catalogue and
// prices: client, line items with quantities, discount, timeline and
// how long the offer stands. Sending is a critical outbound action, so
// a proposal waits in the UC-10 approval queue before it reaches the
// customer. Proposals and status changes are kept in localStorage per
// workspace.

interface ProposalState {
  added: Proposal[];
  status: Record<string, ProposalStatus>;
}

const EMPTY_STATE: ProposalState = { added: [], status: {} };

function storageKey(tenantId: string) {
  return `nexora-playground:proposals:${tenantId}`;
}

// Tiny external store over localStorage, one board per workspace (same
// pattern as the Marketing agents): static prerender shows the seeded
// proposals, then the persisted changes swap in on the client.
const proposalCache = new Map<string, ProposalState>();
const proposalListeners = new Set<() => void>();

function readState(tenantId: string): ProposalState {
  const cached = proposalCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProposalState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        status: parsed.status ?? {},
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  proposalCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: ProposalState) {
  proposalCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the board still works this visit.
  }
  proposalListeners.forEach((listener) => listener());
}

function statusClasses(status: ProposalStatus) {
  if (status === "Accepted") return "bg-emerald-100 text-emerald-800";
  if (status === "Waiting approval") return "bg-amber-100 text-amber-800";
  if (status === "Sent") return "bg-nexora-50 text-nexora-800";
  return "bg-slate-100 text-slate-600";
}

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

export default function ProposalAgent() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the form and board.
  return <ProposalBoard key={tenant.id} />;
}

function ProposalBoard() {
  const { tenant, user } = useTenant();
  const state = useSyncExternalStore(
    (listener) => {
      proposalListeners.add(listener);
      return () => proposalListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const items = useMemo(() => catalogue(tenant.id), [tenant.id]);
  const timelines = useMemo(() => timelineOptions(tenant.id), [tenant.id]);
  const [client, setClient] = useState("");
  const [title, setTitle] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [discount, setDiscount] = useState<number>(0);
  const [validity, setValidity] = useState<number>(14);
  const [timeline, setTimeline] = useState(timelines[0]);
  const [built, setBuilt] = useState(false);
  const [filter, setFilter] = useState<"All" | ProposalStatus>("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const proposals = useMemo(
    () =>
      [...state.added, ...seedProposals(tenant.id)].map((proposal) => ({
        ...proposal,
        status: state.status[proposal.id] ?? proposal.status,
      })),
    [state, tenant.id],
  );
  const visible =
    filter === "All"
      ? proposals
      : proposals.filter((proposal) => proposal.status === filter);
  const agentOn = tenant.agents.includes("Proposal");

  const lines: ProposalLine[] = items
    .filter((item) => (quantities[item.id] ?? 0) > 0)
    .map((item) => ({
      itemId: item.id,
      name: item.name,
      unit: item.unit,
      unitPrice: item.price,
      quantity: quantities[item.id],
    }));
  const totals = proposalTotals(lines, discount);
  const draft = {
    client: client.trim(),
    title: title.trim(),
    lines,
    discountPercent: discount,
    validityDays: validity,
    timeline,
  };
  const canBuild = draft.client.length > 0 && draft.title.length > 0 && lines.length > 0;

  const stats = [
    { label: "Proposals on the board", value: String(proposals.length) },
    {
      label: "Waiting approval (UC-10)",
      value: String(
        proposals.filter((p) => p.status === "Waiting approval").length,
      ),
    },
    {
      label: "Sent or accepted",
      value: String(
        proposals.filter((p) => p.status === "Sent" || p.status === "Accepted")
          .length,
      ),
    },
    {
      label: "Open value",
      value: formatRs(
        proposals
          .filter((p) => p.status !== "Accepted")
          .reduce(
            (sum, p) =>
              sum + proposalTotals(p.lines, p.discountPercent).total,
            0,
          ),
      ),
    },
  ];

  function setQuantity(itemId: string, quantity: number) {
    setQuantities((current) => ({
      ...current,
      [itemId]: Math.max(0, Math.min(99, quantity)),
    }));
    setBuilt(false);
  }

  function saveProposal(status: ProposalStatus) {
    if (!canBuild) return;
    const nextNumber =
      state.added.reduce((max, item) => {
        const match = item.id.match(/^proposal-mine-(\d+)$/);
        return match ? Math.max(max, Number(match[1])) : max;
      }, 0) + 1;
    const proposal: Proposal = {
      id: `proposal-mine-${nextNumber}`,
      ...draft,
      status,
      owner: user?.name ?? "Husnain Sattar",
      mine: true,
    };
    writeState(tenant.id, { ...state, added: [proposal, ...state.added] });
    setBuilt(false);
    setFilter("All");
    setNotice(
      status === "Waiting approval"
        ? `Proposal for ${proposal.client} (${formatRs(totals.total)}) is in the UC-10 approval queue. Nothing is sent until a human approves it.`
        : `Proposal for ${proposal.client} saved as a draft on the board below.`,
    );
  }

  function setStatus(proposal: Proposal, status: ProposalStatus) {
    writeState(tenant.id, {
      ...state,
      status: { ...state.status, [proposal.id]: status },
    });
  }

  function deleteProposal(proposal: Proposal) {
    writeState(tenant.id, {
      ...state,
      added: state.added.filter((item) => item.id !== proposal.id),
    });
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      {!agentOn && (
        <p
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
          role="note"
        >
          The Proposal agent is not switched on for {tenant.name} on the{" "}
          {tenant.plan} plan, so this is a preview — you can still build a
          proposal here. Switch to Cedar &amp; Co. Furniture in the sidebar
          to see a workspace where it runs.
        </p>
      )}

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
        <div className="space-y-6">
          {/* Builder */}
          <section
            aria-labelledby="proposal-builder-heading"
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2
              id="proposal-builder-heading"
              className="text-base font-semibold text-nexora-900"
            >
              Build a proposal for a {tenant.name} customer
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Name the client, pick from the catalogue at its listed
              prices, and set the discount and offer window. The agent
              writes the proposal; a human approves it before it is sent.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="proposal-client" className="text-sm font-medium text-slate-700">
                  Client
                </label>
                <input
                  id="proposal-client"
                  type="text"
                  value={client}
                  onChange={(event) => {
                    setClient(event.target.value);
                    setBuilt(false);
                  }}
                  placeholder="e.g. Mariam Khalid"
                  className={`mt-1 ${inputClasses}`}
                />
              </div>
              <div>
                <label htmlFor="proposal-title" className="text-sm font-medium text-slate-700">
                  What they asked for
                </label>
                <input
                  id="proposal-title"
                  type="text"
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    setBuilt(false);
                  }}
                  placeholder="e.g. Dining set for a new home"
                  className={`mt-1 ${inputClasses}`}
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {proposalIdeas(tenant.id).map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => {
                        setTitle(idea);
                        setBuilt(false);
                      }}
                      className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <fieldset className="mt-5">
              <legend className="text-sm font-medium text-slate-700">
                Catalogue — {tenant.name} prices
              </legend>
              <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200">
                {items.map((item) => {
                  const quantity = quantities[item.id] ?? 0;
                  return (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center gap-3 px-4 py-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-nexora-900">
                          {item.name}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-500">
                          {item.detail}
                        </p>
                      </div>
                      <p className="text-sm font-medium whitespace-nowrap text-slate-700">
                        {formatRs(item.price)}{" "}
                        <span className="text-xs text-slate-400">{item.unit}</span>
                      </p>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={`Remove one ${item.name}`}
                          onClick={() => setQuantity(item.id, quantity - 1)}
                          disabled={quantity === 0}
                          className="h-8 w-8 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 transition-colors hover:bg-nexora-50 disabled:cursor-not-allowed disabled:text-slate-300"
                        >
                          −
                        </button>
                        <span
                          aria-label={`Quantity of ${item.name}`}
                          className="w-8 text-center text-sm font-semibold text-slate-800"
                        >
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Add one ${item.name}`}
                          onClick={() => setQuantity(item.id, quantity + 1)}
                          className="h-8 w-8 rounded-lg border border-slate-300 text-sm font-bold text-slate-700 transition-colors hover:bg-nexora-50"
                        >
                          +
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </fieldset>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="proposal-discount" className="text-sm font-medium text-slate-700">
                  Discount
                </label>
                <select
                  id="proposal-discount"
                  value={discount}
                  onChange={(event) => {
                    setDiscount(Number(event.target.value));
                    setBuilt(false);
                  }}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {DISCOUNT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}%{option > 10 ? " (above usual limit)" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="proposal-validity" className="text-sm font-medium text-slate-700">
                  Prices held for
                </label>
                <select
                  id="proposal-validity"
                  value={validity}
                  onChange={(event) => {
                    setValidity(Number(event.target.value));
                    setBuilt(false);
                  }}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {VALIDITY_OPTIONS.map((days) => (
                    <option key={days} value={days}>
                      {days} days
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="proposal-timeline" className="text-sm font-medium text-slate-700">
                  Timeline
                </label>
                <select
                  id="proposal-timeline"
                  value={timeline}
                  onChange={(event) => {
                    setTimeline(event.target.value);
                    setBuilt(false);
                  }}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {timelines.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  setBuilt(true);
                  setNotice("");
                }}
                disabled={!canBuild}
                className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {built ? "Build it again" : "Build the proposal"}
              </button>
              <p className="text-xs text-slate-500">
                {lines.length === 0
                  ? "A client, a title and at least one catalogue item is enough to start."
                  : `${lines.length} line item${lines.length === 1 ? "" : "s"} · total ${formatRs(totals.total)}`}
              </p>
            </div>
          </section>

          {notice && (
            <p
              className="rounded-xl border border-nexora-200 bg-nexora-50 px-4 py-3 text-sm leading-relaxed text-nexora-900"
              role="status"
            >
              {notice}
            </p>
          )}

          {built && canBuild && (
            <section
              aria-labelledby="proposal-preview-heading"
              className="animate-fade-up rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="proposal-preview-heading" className="text-base font-semibold text-nexora-900">
                  Proposal for {draft.client}
                </h2>
                <span className="rounded-full bg-nexora-50 px-2.5 py-1 text-xs font-semibold text-nexora-800">
                  Total {formatRs(totals.total)}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{draft.title}</p>

              <table className="mt-4 w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                    <th className="py-2 pr-2 font-medium">Item</th>
                    <th className="py-2 pr-2 text-right font-medium">Qty</th>
                    <th className="py-2 pr-2 text-right font-medium">Price</th>
                    <th className="py-2 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((entry) => (
                    <tr key={entry.itemId} className="border-b border-slate-100">
                      <td className="py-2 pr-2 text-slate-700">{entry.name}</td>
                      <td className="py-2 pr-2 text-right text-slate-700">{entry.quantity}</td>
                      <td className="py-2 pr-2 text-right text-slate-700">{formatRs(entry.unitPrice)}</td>
                      <td className="py-2 text-right font-medium text-slate-800">
                        {formatRs(entry.unitPrice * entry.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <dl className="mt-3 space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Subtotal</dt>
                  <dd className="text-slate-700">{formatRs(totals.subtotal)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">Discount ({discount}%)</dt>
                    <dd className="text-slate-700">−{formatRs(totals.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-100 pt-2">
                  <dt className="font-semibold text-nexora-900">Total</dt>
                  <dd className="font-bold text-nexora-900">{formatRs(totals.total)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                {timeline}. Prices held for {validity} days. The customer
                sees this only after a human approves it (UC-10).
              </p>

              <ul className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs">
                {checkProposal(draft).map((check) => (
                  <li key={check.label} className="flex items-baseline gap-2">
                    <span
                      aria-hidden="true"
                      className={check.ok ? "font-bold text-nexora-teal-dark" : "font-bold text-amber-700"}
                    >
                      {check.ok ? "✓" : "!"}
                    </span>
                    <span className="font-medium text-slate-700">{check.label}:</span>
                    <span className="text-slate-500">{check.note}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => saveProposal("Waiting approval")}
                  className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
                >
                  Send for UC-10 approval
                </button>
                <button
                  type="button"
                  onClick={() => saveProposal("Draft")}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                >
                  Save as draft
                </button>
                <button
                  type="button"
                  onClick={() => copyText(proposalText(tenant.name, draft))}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                >
                  {copied ? "Copied" : "Copy proposal text"}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Board */}
        <section
          aria-labelledby="proposal-board-heading"
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 id="proposal-board-heading" className="text-base font-semibold text-nexora-900">
            Proposal board
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Every proposal for {tenant.name}, from draft to accepted.
            Nothing marked Sent went out without UC-10 approval first.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(["All", ...PROPOSAL_STATUSES] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                aria-pressed={filter === option}
                className={
                  filter === option
                    ? "rounded-full bg-nexora-700 px-2.5 py-1 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                }
              >
                {option}
              </button>
            ))}
          </div>

          <ul className="mt-4 space-y-3">
            {visible.map((proposal) => {
              const proposalTotal = proposalTotals(
                proposal.lines,
                proposal.discountPercent,
              ).total;
              const open = openId === proposal.id;
              return (
                <li
                  key={proposal.id}
                  className="rounded-xl border border-slate-200 px-4 py-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-nexora-900">
                      {proposal.client}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusClasses(proposal.status)}`}
                    >
                      {proposal.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600">{proposal.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatRs(proposalTotal)} · {proposal.lines.length} item
                    {proposal.lines.length === 1 ? "" : "s"}
                    {proposal.discountPercent > 0
                      ? ` · ${proposal.discountPercent}% off`
                      : ""}{" "}
                    · valid {proposal.validityDays} days · by {proposal.owner}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : proposal.id)}
                      aria-expanded={open}
                      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                    >
                      {open ? "Hide proposal" : "View proposal"}
                    </button>
                    <label className="sr-only" htmlFor={`status-${proposal.id}`}>
                      Status for proposal to {proposal.client}
                    </label>
                    <select
                      id={`status-${proposal.id}`}
                      value={proposal.status}
                      onChange={(event) =>
                        setStatus(proposal, event.target.value as ProposalStatus)
                      }
                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 focus:border-nexora-500 focus:outline-none"
                    >
                      {PROPOSAL_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    {proposal.mine && (
                      <button
                        type="button"
                        onClick={() => deleteProposal(proposal)}
                        className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  {open && (
                    <pre className="animate-fade-up mt-3 overflow-x-auto rounded-lg bg-slate-50 px-3 py-3 font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-700">
                      {proposalText(tenant.name, proposal)}
                    </pre>
                  )}
                </li>
              );
            })}
            {visible.length === 0 && (
              <li className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                No proposals with this status yet. Build one on the left.
              </li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
