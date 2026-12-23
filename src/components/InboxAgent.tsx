"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  CONVERSATION_STATUSES,
  INBOX_CHANNELS,
  INTENT_LABELS,
  REPLY_TONES,
  checkReply,
  draftReply,
  readMessage,
  seedConversations,
  type Conversation,
  type ConversationStatus,
  type InboxChannel,
  type Priority,
  type ReplyTone,
} from "@/lib/inbox";

// Sales Inbox agent (Day 8).
//
// One unified inbox across the workspace's connected channels. The agent
// reads every message (intent, confidence, the signals behind it),
// suggests the next step, and drafts the reply. Sending is a critical
// outbound action, so a reply waits in the UC-10 approval queue before
// it reaches the customer. Conversations, drafts and status changes are
// kept in localStorage per workspace.

interface InboxState {
  added: Conversation[];
  status: Record<string, ConversationStatus>;
  drafts: Record<string, string>;
  read: string[];
}

const EMPTY_STATE: InboxState = { added: [], status: {}, drafts: {}, read: [] };

function storageKey(tenantId: string) {
  return `nexora-playground:inbox:${tenantId}`;
}

// Tiny external store over localStorage, one inbox per workspace (same
// pattern as the other agents): static prerender shows the seeded
// conversations, then the persisted changes swap in on the client.
const inboxCache = new Map<string, InboxState>();
const inboxListeners = new Set<() => void>();

function readState(tenantId: string): InboxState {
  const cached = inboxCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InboxState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        status: parsed.status ?? {},
        drafts: parsed.drafts ?? {},
        read: Array.isArray(parsed.read) ? parsed.read : [],
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  inboxCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: InboxState) {
  inboxCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the inbox still works this visit.
  }
  inboxListeners.forEach((listener) => listener());
}

function statusClasses(status: ConversationStatus) {
  if (status === "Replied") return "bg-emerald-100 text-emerald-800";
  if (status === "Waiting approval") return "bg-amber-100 text-amber-800";
  if (status === "Needs reply") return "bg-nexora-50 text-nexora-800";
  return "bg-slate-100 text-slate-600";
}

function priorityClasses(priority: Priority) {
  if (priority === "High") return "bg-red-100 text-red-800";
  if (priority === "Normal") return "bg-slate-100 text-slate-600";
  return "bg-slate-50 text-slate-500";
}

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

export default function InboxAgent() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the inbox.
  return <Inbox key={tenant.id} />;
}

function Inbox() {
  const { tenant, user } = useTenant();
  const state = useSyncExternalStore(
    (listener) => {
      inboxListeners.add(listener);
      return () => inboxListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const conversations = useMemo(
    () =>
      [...state.added, ...seedConversations(tenant.id)].map((conversation) => ({
        ...conversation,
        status: state.status[conversation.id] ?? conversation.status,
        draft: state.drafts[conversation.id] ?? conversation.draft,
        unread: conversation.unread && !state.read.includes(conversation.id),
      })),
    [state, tenant.id],
  );

  const [statusFilter, setStatusFilter] = useState<"All" | ConversationStatus>("All");
  const [channelFilter, setChannelFilter] = useState<"All" | InboxChannel>("All");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  // Simulate-an-incoming-message form.
  const connected = INBOX_CHANNELS.filter((channel) =>
    tenant.channels.includes(channel),
  );
  const [simCustomer, setSimCustomer] = useState("");
  const [simChannel, setSimChannel] = useState<InboxChannel>(
    connected[0] ?? "Email",
  );
  const [simText, setSimText] = useState("");

  const agentOn = tenant.agents.includes("Inbox");
  const visible = conversations.filter((conversation) => {
    if (statusFilter !== "All" && conversation.status !== statusFilter) return false;
    if (channelFilter !== "All" && conversation.channel !== channelFilter) return false;
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return (
      conversation.customer.toLowerCase().includes(query) ||
      conversation.subject.toLowerCase().includes(query)
    );
  });
  const selected =
    conversations.find((conversation) => conversation.id === selectedId) ??
    visible[0] ??
    conversations[0];

  const stats = [
    {
      label: "Needs reply",
      value: String(
        conversations.filter((c) => c.status === "Needs reply").length,
      ),
    },
    {
      label: "Waiting approval (UC-10)",
      value: String(
        conversations.filter((c) => c.status === "Waiting approval").length,
      ),
    },
    {
      label: "High priority open",
      value: String(
        conversations.filter(
          (c) =>
            c.priority === "High" &&
            c.status !== "Replied" &&
            c.status !== "Closed",
        ).length,
      ),
    },
    {
      label: "Channels in this inbox",
      value: `${connected.length} of ${INBOX_CHANNELS.length}`,
    },
  ];

  function select(conversation: Conversation) {
    setSelectedId(conversation.id);
    setNotice("");
    if (conversation.unread) {
      writeState(tenant.id, {
        ...state,
        read: [...state.read, conversation.id],
      });
    }
  }

  function setStatus(conversation: Conversation, status: ConversationStatus, message: string) {
    writeState(tenant.id, {
      ...state,
      status: { ...state.status, [conversation.id]: status },
      read: state.read.includes(conversation.id)
        ? state.read
        : [...state.read, conversation.id],
    });
    setNotice(message);
  }

  function setDraft(conversation: Conversation, draft: string) {
    writeState(tenant.id, {
      ...state,
      drafts: { ...state.drafts, [conversation.id]: draft },
    });
  }

  function simulate() {
    const customer = simCustomer.trim();
    const text = simText.trim();
    if (!customer || !text) return;
    const read = readMessage(text);
    const conversation: Conversation = {
      id: `inbox-${Date.now()}`,
      customer,
      channel: simChannel,
      subject: text.length > 52 ? `${text.slice(0, 52)}…` : text,
      time: "Just now",
      unread: true,
      intent: read.intent,
      confidence: read.confidence,
      signals: read.signals,
      priority: read.priority,
      priorityReason: read.priorityReason,
      nextStep: read.nextStep,
      owner: user?.name ?? "Husnain Sattar",
      status: "Needs reply",
      messages: [{ from: "customer", text, time: "Just now" }],
      draft: "",
      mine: true,
    };
    conversation.draft = draftReply(tenant.name, conversation, "Friendly");
    writeState(tenant.id, {
      ...state,
      added: [conversation, ...state.added],
    });
    setSelectedId(conversation.id);
    setStatusFilter("All");
    setChannelFilter("All");
    setSearch("");
    setSimText("");
    setNotice(
      `New ${simChannel} message from ${customer} is in the inbox. The agent read it as a ${INTENT_LABELS[read.intent].toLowerCase()} and drafted a reply — nothing is sent until a human approves it (UC-10).`,
    );
  }

  function deleteConversation(conversation: Conversation) {
    writeState(tenant.id, {
      ...state,
      added: state.added.filter((item) => item.id !== conversation.id),
    });
    setSelectedId(null);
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

  const checks = selected
    ? checkReply(selected, selected.draft, tenant.channels)
    : [];

  return (
    <div className="space-y-6">
      {!agentOn && (
        <p
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
          role="note"
        >
          The Inbox agent is not switched on for {tenant.name} on the{" "}
          {tenant.plan} plan, so this is a preview — you can still work the
          inbox here. Switch to Cedar &amp; Co. Furniture, Bloom Dental
          Studio or Atlas Fitness Club in the sidebar to see a workspace
          where it runs.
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

      {/* Connected channels */}
      <section
        aria-labelledby="inbox-channels-heading"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4"
      >
        <h2 id="inbox-channels-heading" className="text-sm font-semibold text-nexora-900">
          Channels feeding this inbox
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {INBOX_CHANNELS.map((channel) => {
            const isConnected = tenant.channels.includes(channel);
            const open = conversations.filter(
              (c) =>
                c.channel === channel &&
                c.status !== "Replied" &&
                c.status !== "Closed",
            ).length;
            return (
              <li
                key={channel}
                className={`rounded-lg border px-3 py-2.5 ${
                  isConnected
                    ? "border-slate-200 bg-white"
                    : "border-dashed border-slate-200 bg-slate-50"
                }`}
              >
                <p className="flex items-center justify-between text-sm font-semibold text-nexora-900">
                  {channel}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      isConnected
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {isConnected ? "Connected" : "Not connected"}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {isConnected
                    ? open === 0
                      ? "Nothing open on this channel."
                      : `${open} open conversation${open === 1 ? "" : "s"} in the list below.`
                    : "Connect it in Channels and its messages land here too."}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      {notice && (
        <p
          className="rounded-xl border border-nexora-200 bg-nexora-50 px-4 py-3 text-sm leading-relaxed text-nexora-900"
          role="status"
        >
          {notice}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* Conversation list */}
        <section
          aria-labelledby="inbox-list-heading"
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 id="inbox-list-heading" className="text-base font-semibold text-nexora-900">
            Unified inbox — {tenant.name}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Every customer conversation in one list, whichever channel it
            came in on. High priority first in your head, newest first here.
          </p>

          <label htmlFor="inbox-search" className="sr-only">
            Search conversations
          </label>
          <input
            id="inbox-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search customer or subject"
            className={`mt-3 ${inputClasses}`}
          />

          <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Filter by status">
            {(["All", ...CONVERSATION_STATUSES] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStatusFilter(option)}
                aria-pressed={statusFilter === option}
                className={
                  statusFilter === option
                    ? "rounded-full bg-nexora-700 px-2.5 py-1 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                }
              >
                {option}
              </button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Filter by channel">
            {(["All", ...INBOX_CHANNELS] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setChannelFilter(option)}
                aria-pressed={channelFilter === option}
                className={
                  channelFilter === option
                    ? "rounded-full bg-nexora-teal px-2.5 py-1 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                }
              >
                {option}
              </button>
            ))}
          </div>

          <ul className="mt-4 space-y-2">
            {visible.map((conversation) => {
              const active = selected?.id === conversation.id;
              return (
                <li key={conversation.id}>
                  <button
                    type="button"
                    onClick={() => select(conversation)}
                    aria-current={active ? "true" : undefined}
                    className={`w-full rounded-xl border px-3.5 py-3 text-left transition-colors ${
                      active
                        ? "border-nexora-300 bg-nexora-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 text-sm font-semibold text-nexora-900">
                        {conversation.unread && (
                          <span
                            aria-label="Unread"
                            className="h-2 w-2 shrink-0 rounded-full bg-nexora-teal"
                          />
                        )}
                        <span className="truncate">{conversation.customer}</span>
                      </span>
                      <span className="shrink-0 text-xs text-slate-400">
                        {conversation.time}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-slate-600">
                      {conversation.subject}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {conversation.channel}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${priorityClasses(conversation.priority)}`}
                      >
                        {conversation.priority}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusClasses(conversation.status)}`}
                      >
                        {conversation.status}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {visible.length === 0 && (
              <li className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                No conversations match. Clear the filters, or simulate an
                incoming message below.
              </li>
            )}
          </ul>
        </section>

        {/* Conversation detail */}
        {selected && (
          <section
            aria-labelledby="inbox-detail-heading"
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="inbox-detail-heading" className="text-base font-semibold text-nexora-900">
                {selected.customer}
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClasses(selected.status)}`}
              >
                {selected.status}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">
              {selected.subject} · {selected.channel} · {selected.time} ·
              owner {selected.owner}
            </p>

            <ol className="mt-4 space-y-2.5" aria-label="Conversation thread">
              {selected.messages.map((message, index) => (
                <li
                  key={index}
                  className={
                    message.from === "customer"
                      ? "mr-8 rounded-xl rounded-bl-sm bg-slate-100 px-3.5 py-2.5"
                      : "ml-8 rounded-xl rounded-br-sm bg-nexora-50 px-3.5 py-2.5"
                  }
                >
                  <p className="text-xs font-semibold text-slate-500">
                    {message.from === "customer" ? selected.customer : tenant.name}
                    <span className="ml-2 font-normal text-slate-400">{message.time}</span>
                  </p>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-wrap text-slate-700">
                    {message.text}
                  </p>
                </li>
              ))}
            </ol>

            {/* The agent's read */}
            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <h3 className="text-sm font-semibold text-nexora-900">
                How the Inbox agent read this
              </h3>
              <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Intent</dt>
                  <dd className="font-medium text-slate-800">
                    {INTENT_LABELS[selected.intent]} · {selected.confidence}%
                    confident
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Priority</dt>
                  <dd className="font-medium text-slate-800">
                    {selected.priority} — {selected.priorityReason}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Signals in the message
                  </dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {selected.signals.length > 0 ? (
                      selected.signals.map((signal) => (
                        <span
                          key={signal}
                          className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-nexora-800 ring-1 ring-slate-200"
                        >
                          {signal}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-500">
                        No strong keywords — read as a general enquiry.
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">
                    Suggested next step
                  </dt>
                  <dd className="font-medium text-slate-800">{selected.nextStep}</dd>
                </div>
              </dl>
            </div>

            {/* Reply draft */}
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="inbox-draft"
                  className="text-sm font-semibold text-nexora-900"
                >
                  Reply draft — edit it, then send for approval
                </label>
                <div className="flex flex-wrap gap-1.5" aria-label="Rewrite draft in a tone">
                  {REPLY_TONES.map((tone: ReplyTone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() =>
                        setDraft(
                          selected,
                          draftReply(tenant.name, selected, tone),
                        )
                      }
                      className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                    >
                      {tone}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="inbox-draft"
                value={selected.draft}
                onChange={(event) => setDraft(selected, event.target.value)}
                rows={6}
                className={`mt-2 ${inputClasses}`}
              />
              <p className="mt-1.5 text-xs text-slate-500">
                The agent wrote this draft; it is saved in your browser as
                you edit. Nothing reaches {selected.customer} until a human
                approves it (UC-10).
              </p>

              <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs">
                {checks.map((check) => (
                  <li key={check.label} className="flex items-baseline gap-2">
                    <span
                      aria-hidden="true"
                      className={
                        check.ok
                          ? "font-bold text-nexora-teal-dark"
                          : "font-bold text-amber-700"
                      }
                    >
                      {check.ok ? "✓" : "!"}
                    </span>
                    <span className="font-medium text-slate-700">{check.label}:</span>
                    <span className="text-slate-500">{check.note}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                {selected.status === "Waiting approval" ? (
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(
                        selected,
                        "Replied",
                        `Approved in this demo and marked replied. In the real platform the reply to ${selected.customer} would now go out on ${selected.channel}.`,
                      )
                    }
                    className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
                  >
                    Approve and mark replied (demo)
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      selected.draft.trim().length === 0 ||
                      selected.status === "Replied" ||
                      selected.status === "Closed"
                    }
                    onClick={() =>
                      setStatus(
                        selected,
                        "Waiting approval",
                        `Reply to ${selected.customer} is in the UC-10 approval queue. Nothing is sent until a human approves it.`,
                      )
                    }
                    className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    Send for UC-10 approval
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => copyText(selected.draft)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                >
                  {copied ? "Copied" : "Copy reply"}
                </button>
                {selected.status !== "Closed" ? (
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(
                        selected,
                        "Closed",
                        `Conversation with ${selected.customer} closed. It stays in the inbox if they write again.`,
                      )
                    }
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                  >
                    Close conversation
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(
                        selected,
                        "Needs reply",
                        `Conversation with ${selected.customer} reopened.`,
                      )
                    }
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                  >
                    Reopen
                  </button>
                )}
                {selected.mine && (
                  <button
                    type="button"
                    onClick={() => deleteConversation(selected)}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Simulate an incoming message */}
      <section
        aria-labelledby="inbox-simulate-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 id="inbox-simulate-heading" className="text-base font-semibold text-nexora-900">
          Simulate an incoming message
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
          Write as a customer would. The agent reads the message, works out
          the intent and priority, and drafts a reply for approval — the
          same flow as a real message landing in the inbox.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
          <div>
            <label htmlFor="inbox-sim-customer" className="text-sm font-medium text-slate-700">
              Customer name
            </label>
            <input
              id="inbox-sim-customer"
              type="text"
              value={simCustomer}
              onChange={(event) => setSimCustomer(event.target.value)}
              placeholder="e.g. Ali Raza"
              className={`mt-1 ${inputClasses}`}
            />
          </div>
          <div>
            <label htmlFor="inbox-sim-channel" className="text-sm font-medium text-slate-700">
              Channel
            </label>
            <select
              id="inbox-sim-channel"
              value={simChannel}
              onChange={(event) => setSimChannel(event.target.value as InboxChannel)}
              className={`mt-1 bg-white ${inputClasses}`}
            >
              {connected.map((channel) => (
                <option key={channel} value={channel}>
                  {channel}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Only channels connected for {tenant.name}.
            </p>
          </div>
        </div>
        <div className="mt-4">
          <label htmlFor="inbox-sim-text" className="text-sm font-medium text-slate-700">
            Their message
          </label>
          <textarea
            id="inbox-sim-text"
            value={simText}
            onChange={(event) => setSimText(event.target.value)}
            rows={3}
            placeholder="e.g. Assalamualaikum, how much does delivery cost and how long does it take?"
            className={`mt-1 ${inputClasses}`}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={simulate}
            disabled={simCustomer.trim().length === 0 || simText.trim().length === 0}
            className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Receive message
          </button>
          <p className="text-xs text-slate-500">
            Try a price question, a complaint, or an urgent booking and
            watch the priority change.
          </p>
        </div>
      </section>
    </div>
  );
}
