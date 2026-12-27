"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTenant } from "@/components/TenantProvider";
import {
  CHANNELS,
  CHANNEL_BLURBS,
  CONNECT_STEPS,
  sampleMessages,
  seedChannels,
  simulateFlow,
  type ChannelConnection,
  type ChannelName,
  type ChannelStatus,
  type FlowResult,
} from "@/lib/channels";

// Channels hub (Day 12).
//
// The four channels Nexora agents work on — WhatsApp, Instagram,
// Messenger and Email — connected once per workspace. Each card shows
// the business identity on the channel, which agents use it, demo
// traffic and health checks. Connecting plays back the real setup steps;
// pausing or disconnecting shows exactly what stops. Below, a message
// flow simulator walks one incoming customer message through the
// webhook, SuperAgent routing, the agent draft and the UC-10 gate —
// including what happens when the channel is not connected at all.
// Connection changes persist in localStorage per workspace.

interface ChannelState {
  /** Status overrides by channel name; absent means the seeded status. */
  overrides: Partial<Record<ChannelName, ChannelStatus>>;
  log: { text: string; time: string }[];
}

const EMPTY_STATE: ChannelState = { overrides: {}, log: [] };

function storageKey(tenantId: string) {
  return `nexora-playground:channels:${tenantId}`;
}

// Tiny external store over localStorage, one hub per workspace (same
// pattern as the other agents): static prerender shows the seeded
// connections, then persisted changes swap in on the client.
const channelCache = new Map<string, ChannelState>();
const channelListeners = new Set<() => void>();

function readState(tenantId: string): ChannelState {
  const cached = channelCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ChannelState>;
      state = {
        overrides: parsed.overrides ?? {},
        log: Array.isArray(parsed.log) ? parsed.log : [],
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  channelCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: ChannelState) {
  channelCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the hub still works now.
  }
  channelListeners.forEach((listener) => listener());
}

function statusClasses(status: ChannelStatus) {
  if (status === "Connected") return "bg-emerald-100 text-emerald-800";
  if (status === "Paused") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-600";
}

function ChannelMark({ channel }: { channel: ChannelName }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-5 w-5",
    "aria-hidden": true,
  };
  if (channel === "WhatsApp") {
    return (
      <svg {...common}>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
    );
  }
  if (channel === "Instagram") {
    return (
      <svg {...common}>
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
      </svg>
    );
  }
  if (channel === "Messenger") {
    return (
      <svg {...common}>
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        <path d="m8 13 2.5-2.5L13 13l3-3" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </svg>
  );
}

export default function ChannelsHub() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the hub.
  return <Hub key={tenant.id} />;
}

function Hub() {
  const { tenant, user } = useTenant();
  const state = useSyncExternalStore(
    (listener) => {
      channelListeners.add(listener);
      return () => channelListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const connections = useMemo<ChannelConnection[]>(
    () =>
      seedChannels(tenant.id, tenant.name).map((connection) => {
        const override = state.overrides[connection.channel];
        return override ? { ...connection, status: override } : connection;
      }),
    [state.overrides, tenant.id, tenant.name],
  );

  const [notice, setNotice] = useState("");
  const [connecting, setConnecting] = useState<ChannelName | null>(null);
  const [connectStep, setConnectStep] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const samples = useMemo(() => sampleMessages(tenant.id), [tenant.id]);
  const [simChannel, setSimChannel] = useState<ChannelName>(samples[0].channel);
  const [simText, setSimText] = useState(samples[0].text);
  const [flow, setFlow] = useState<FlowResult | null>(null);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const actor = user?.name ?? "Husnain Sattar";
  const connected = connections.filter((item) => item.status === "Connected");
  const inboundWeek = connected.reduce((sum, item) => sum + item.inboundWeek, 0);
  const outboundWeek = connected.reduce((sum, item) => sum + item.outboundWeek, 0);

  function setStatus(connection: ChannelConnection, status: ChannelStatus, logText: string) {
    writeState(tenant.id, {
      overrides: { ...state.overrides, [connection.channel]: status },
      log: [{ text: logText, time: "Just now" }, ...state.log].slice(0, 20),
    });
    setFlow(null);
  }

  function connect(connection: ChannelConnection) {
    const steps = CONNECT_STEPS[connection.channel];
    setConnecting(connection.channel);
    setConnectStep(0);
    setNotice("");
    steps.forEach((_, index) => {
      timers.current.push(
        setTimeout(() => setConnectStep(index + 1), 650 * (index + 1)),
      );
    });
    timers.current.push(
      setTimeout(
        () => {
          setConnecting(null);
          setStatus(
            connection,
            "Connected",
            `${actor} connected ${connection.channel} (${connection.handle}).`,
          );
          setNotice(
            `${connection.channel} connected. In the live platform the webhook is now receiving; here it is a demo connection — no real account was touched.`,
          );
        },
        650 * steps.length + 350,
      ),
    );
  }

  function pause(connection: ChannelConnection) {
    setStatus(
      connection,
      "Paused",
      `${actor} paused ${connection.channel}. ${connection.ifOff}`,
    );
    setNotice(
      `${connection.channel} paused. ${connection.ifOff} Resume it any time — the connection itself is kept.`,
    );
  }

  function resume(connection: ChannelConnection) {
    setStatus(connection, "Connected", `${actor} resumed ${connection.channel}.`);
    setNotice(`${connection.channel} resumed — agents can read and draft on it again.`);
  }

  function disconnect(connection: ChannelConnection) {
    setStatus(
      connection,
      "Not connected",
      `${actor} disconnected ${connection.channel}. ${connection.ifOff}`,
    );
    setNotice(
      `${connection.channel} disconnected. ${connection.ifOff} Conversation history stays in the inbox either way.`,
    );
  }

  function runFlow() {
    const connection = connections.find((item) => item.channel === simChannel);
    if (!connection || !simText.trim()) return;
    setFlow(
      simulateFlow(simChannel, connection.status, simText.trim(), tenant.name),
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: "Channels connected",
            value: `${connected.length} of ${CHANNELS.length}`,
          },
          { label: "Messages in, this week", value: String(inboundWeek) },
          { label: "Replies out, this week", value: String(outboundWeek) },
          {
            label: "Agents using channels",
            value: String(
              new Set(connected.flatMap((item) => item.agents)).size,
            ),
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3"
          >
            <p className="text-lg font-bold text-nexora-900">{stat.value}</p>
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
          </div>
        ))}
      </div>

      {notice && (
        <p className="rounded-lg border border-nexora-200 bg-nexora-50 px-4 py-3 text-sm leading-relaxed text-nexora-900">
          {notice}
        </p>
      )}

      {/* Channel cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {connections.map((connection) => {
          const isConnecting = connecting === connection.channel;
          return (
            <article
              key={connection.channel}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-nexora-50 text-nexora-700">
                    <ChannelMark channel={connection.channel} />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-nexora-900">
                      {connection.channel}
                    </h2>
                    <p className="text-xs font-medium text-slate-500">
                      {connection.handle}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses(connection.status)}`}
                >
                  {isConnecting ? "Connecting…" : connection.status}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {CHANNEL_BLURBS[connection.channel]}
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Connection</dt>
                  <dd className="font-medium text-slate-800">{connection.method}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Connected by</dt>
                  <dd className="font-medium text-slate-800">
                    {connection.status === "Not connected"
                      ? "—"
                      : `${connection.connectedBy} · ${connection.since}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">This week</dt>
                  <dd className="font-medium text-slate-800">
                    {connection.status === "Not connected"
                      ? "No traffic yet"
                      : `${connection.inboundWeek} in · ${connection.outboundWeek} out`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">First response</dt>
                  <dd className="font-medium text-slate-800">
                    {connection.firstResponse}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-sm text-slate-600">
                <span className="font-medium text-slate-800">Agents on it:</span>{" "}
                {connection.agents.join(", ")}
              </p>

              <ul className="mt-3 space-y-1.5">
                {connection.checks.map((check) => (
                  <li key={check.label} className="flex gap-2 text-sm">
                    <span
                      aria-hidden="true"
                      className={
                        check.ok
                          ? "mt-0.5 font-bold text-emerald-600"
                          : "mt-0.5 font-bold text-amber-600"
                      }
                    >
                      {check.ok ? "✓" : "!"}
                    </span>
                    <span className="text-slate-600">
                      <span className="font-medium text-slate-800">
                        {check.label}.
                      </span>{" "}
                      {check.detail}
                    </span>
                  </li>
                ))}
              </ul>

              {isConnecting ? (
                <ol className="mt-4 space-y-1.5 rounded-lg bg-slate-50 px-4 py-3">
                  {CONNECT_STEPS[connection.channel].map((step, index) => (
                    <li key={step} className="flex gap-2 text-sm">
                      <span
                        aria-hidden="true"
                        className={
                          index < connectStep
                            ? "font-bold text-emerald-600"
                            : "font-bold text-slate-400"
                        }
                      >
                        {index < connectStep ? "✓" : "…"}
                      </span>
                      <span
                        className={
                          index < connectStep
                            ? "text-slate-800"
                            : "text-slate-500"
                        }
                      >
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="mt-4 flex flex-wrap gap-2">
                  {connection.status === "Not connected" && (
                    <button
                      type="button"
                      onClick={() => connect(connection)}
                      disabled={connecting !== null}
                      className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:opacity-50"
                    >
                      Connect {connection.channel}
                    </button>
                  )}
                  {connection.status === "Connected" && (
                    <>
                      <button
                        type="button"
                        onClick={() => pause(connection)}
                        className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        Pause
                      </button>
                      <button
                        type="button"
                        onClick={() => disconnect(connection)}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                      >
                        Disconnect
                      </button>
                    </>
                  )}
                  {connection.status === "Paused" && (
                    <>
                      <button
                        type="button"
                        onClick={() => resume(connection)}
                        className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => disconnect(connection)}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                      >
                        Disconnect
                      </button>
                    </>
                  )}
                </div>
              )}

              {connection.status !== "Connected" && !isConnecting && (
                <p className="mt-3 text-sm leading-relaxed text-slate-500">
                  While it is off: {connection.ifOff}
                </p>
              )}
            </article>
          );
        })}
      </div>

      {/* Message flow simulator */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-nexora-900">
          Follow one message through the platform
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
          Pick a channel and a customer message. The hub walks it through
          the webhook, SuperAgent routing, the agent draft and the UC-10
          approval gate — try a channel that is not connected to see where
          the flow stops.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {samples.map((sample) => (
            <button
              key={`${sample.channel}-${sample.text}`}
              type="button"
              onClick={() => {
                setSimChannel(sample.channel);
                setSimText(sample.text);
                setFlow(null);
              }}
              className="rounded-full border border-nexora-300 px-3 py-1.5 text-xs font-semibold text-nexora-800 transition-colors hover:bg-nexora-50"
            >
              {sample.channel} sample
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr_auto]">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              Channel
            </span>
            <select
              value={simChannel}
              onChange={(event) => {
                setSimChannel(event.target.value as ChannelName);
                setFlow(null);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200"
            >
              {CHANNELS.map((channel) => {
                const connection = connections.find(
                  (item) => item.channel === channel,
                );
                return (
                  <option key={channel} value={channel}>
                    {channel}
                    {connection && connection.status !== "Connected"
                      ? ` (${connection.status.toLowerCase()})`
                      : ""}
                  </option>
                );
              })}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              Customer message
            </span>
            <input
              value={simText}
              onChange={(event) => {
                setSimText(event.target.value);
                setFlow(null);
              }}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200"
              placeholder="Type what the customer wrote…"
            />
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={runFlow}
              disabled={!simText.trim()}
              className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:opacity-50"
            >
              Run the flow
            </button>
          </div>
        </div>

        {flow && (
          <div className="mt-5">
            <p className="text-sm text-slate-600">
              Read as{" "}
              <span className="font-semibold text-nexora-900">
                {flow.intent}
              </span>{" "}
              → {flow.agent}
              {flow.matched.length > 0 &&
                ` (matched: ${flow.matched.join(", ")})`}
              .
            </p>
            <ol className="mt-3 space-y-0">
              {flow.steps.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      aria-hidden="true"
                      className={
                        step.state === "done"
                          ? "flex h-6 w-6 items-center justify-center rounded-full bg-nexora-teal text-xs font-bold text-white"
                          : step.state === "blocked"
                            ? "flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
                            : "flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-800"
                      }
                    >
                      {step.state === "done"
                        ? "✓"
                        : step.state === "blocked"
                          ? "!"
                          : index + 1}
                    </span>
                    {index < flow.steps.length - 1 && (
                      <span aria-hidden="true" className="w-px flex-1 bg-slate-200" />
                    )}
                  </div>
                  <div className="pb-4">
                    <p className="text-sm font-semibold text-nexora-900">
                      {step.title}
                    </p>
                    <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-slate-600">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="text-sm text-slate-600">
              The draft this flow produces waits in the{" "}
              <Link
                href="/approvals/"
                className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
              >
                UC-10 approval queue
              </Link>
              , and the conversation itself lives in the{" "}
              <Link
                href="/sales/inbox/"
                className="font-semibold text-nexora-700 underline underline-offset-2 hover:text-nexora-800"
              >
                unified inbox
              </Link>
              .
            </p>
          </div>
        )}
      </section>

      {/* Connection log */}
      {state.log.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-nexora-900">
            Connection log
          </h2>
          <ul className="mt-3 space-y-2">
            {state.log.map((entry, index) => (
              <li
                key={`${entry.time}-${index}`}
                className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm"
              >
                <span className="text-slate-700">{entry.text}</span>
                <span className="text-xs font-medium text-slate-400">
                  {entry.time}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
