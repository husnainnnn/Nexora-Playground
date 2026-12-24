"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  MEETING_SOURCES,
  MEETING_STATUSES,
  checkMeeting,
  followUpText,
  parseNotes,
  sampleNotes,
  seedMeetings,
  type Meeting,
  type MeetingSource,
  type MeetingStatus,
} from "@/lib/meetings";

// Operations Meeting agent (Day 9).
//
// Recordings, call transcripts and rough notes become a short summary
// with decisions and action items pulled out — who owns what, by when.
// Sharing the summary is an outbound action, so it waits in the UC-10
// approval queue before it reaches anyone outside the meeting. Meetings,
// status changes, edited summaries and ticked-off actions are kept in
// localStorage per workspace.

interface MeetingState {
  added: Meeting[];
  status: Record<string, MeetingStatus>;
  summaries: Record<string, string>;
  /** Action-item done overrides, keyed "meetingId:itemId". */
  done: Record<string, boolean>;
}

const EMPTY_STATE: MeetingState = {
  added: [],
  status: {},
  summaries: {},
  done: {},
};

function storageKey(tenantId: string) {
  return `nexora-playground:meetings:${tenantId}`;
}

// Tiny external store over localStorage, one meeting list per workspace
// (same pattern as the other agents): static prerender shows the seeded
// meetings, then the persisted changes swap in on the client.
const meetingCache = new Map<string, MeetingState>();
const meetingListeners = new Set<() => void>();

function readState(tenantId: string): MeetingState {
  const cached = meetingCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MeetingState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        status: parsed.status ?? {},
        summaries: parsed.summaries ?? {},
        done: parsed.done ?? {},
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  meetingCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: MeetingState) {
  meetingCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); meetings still work this visit.
  }
  meetingListeners.forEach((listener) => listener());
}

function statusClasses(status: MeetingStatus) {
  if (status === "Shared") return "bg-emerald-100 text-emerald-800";
  if (status === "Waiting approval") return "bg-amber-100 text-amber-800";
  if (status === "Needs review") return "bg-nexora-50 text-nexora-800";
  return "bg-slate-100 text-slate-600";
}

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

export default function MeetingAgent() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the meeting list.
  return <Meetings key={tenant.id} />;
}

function Meetings() {
  const { tenant, user } = useTenant();
  const state = useSyncExternalStore(
    (listener) => {
      meetingListeners.add(listener);
      return () => meetingListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const meetings = useMemo(
    () =>
      [...state.added, ...seedMeetings(tenant.id)].map((meeting) => ({
        ...meeting,
        status: state.status[meeting.id] ?? meeting.status,
        summary: state.summaries[meeting.id] ?? meeting.summary,
        actionItems: meeting.actionItems.map((action) => ({
          ...action,
          done: state.done[`${meeting.id}:${action.id}`] ?? action.done,
        })),
      })),
    [state, tenant.id],
  );

  const [statusFilter, setStatusFilter] = useState<"All" | MeetingStatus>(
    "All",
  );
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  // Add-a-meeting form.
  const [formTitle, setFormTitle] = useState("");
  const [formAttendees, setFormAttendees] = useState(
    user?.name ?? "Husnain Sattar",
  );
  const [formSource, setFormSource] = useState<MeetingSource>("Notes");
  const [formNotes, setFormNotes] = useState("");

  const agentOn = tenant.agents.includes("Meeting");
  const visible = meetings.filter((meeting) => {
    if (statusFilter !== "All" && meeting.status !== statusFilter)
      return false;
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return (
      meeting.title.toLowerCase().includes(query) ||
      meeting.attendees.some((name) => name.toLowerCase().includes(query))
    );
  });
  const selected =
    meetings.find((meeting) => meeting.id === selectedId) ??
    visible[0] ??
    meetings[0];

  const openActions = meetings.flatMap((meeting) =>
    meeting.actionItems
      .filter((action) => !action.done)
      .map((action) => ({ meeting, action })),
  );

  const stats = [
    { label: "Meetings summarised", value: String(meetings.length) },
    { label: "Open action items", value: String(openActions.length) },
    {
      label: "Waiting approval (UC-10)",
      value: String(
        meetings.filter((m) => m.status === "Waiting approval").length,
      ),
    },
    {
      label: "Decisions captured",
      value: String(
        meetings.reduce((total, m) => total + m.decisions.length, 0),
      ),
    },
  ];

  function setStatus(
    meeting: Meeting,
    status: MeetingStatus,
    message: string,
  ) {
    writeState(tenant.id, {
      ...state,
      status: { ...state.status, [meeting.id]: status },
    });
    setNotice(message);
  }

  function setSummary(meeting: Meeting, summary: string) {
    writeState(tenant.id, {
      ...state,
      summaries: { ...state.summaries, [meeting.id]: summary },
    });
  }

  function toggleAction(meeting: Meeting, itemId: string, done: boolean) {
    writeState(tenant.id, {
      ...state,
      done: { ...state.done, [`${meeting.id}:${itemId}`]: done },
    });
  }

  function fillSample() {
    const sample = sampleNotes(tenant.id);
    setFormTitle(sample.title);
    setFormAttendees(sample.attendees);
    setFormSource("Notes");
    setFormNotes(sample.notes);
    setNotice(
      "Sample notes loaded below. Press “Summarise meeting” and watch which lines the agent takes as decisions, actions and open questions.",
    );
  }

  function addMeeting() {
    const title = formTitle.trim();
    const notes = formNotes.trim();
    if (!title || !notes) return;
    const attendees = formAttendees
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);
    const parsed = parseNotes(title, attendees, notes);
    const meeting: Meeting = {
      id: `meeting-${Date.now()}`,
      title,
      when: "Just now",
      duration: "—",
      source: formSource,
      attendees,
      summary: parsed.summary,
      keyPoints: parsed.keyPoints,
      decisions: parsed.decisions,
      actionItems: parsed.actionItems,
      openQuestions: parsed.openQuestions,
      transcript: notes
        .split(/\n+/)
        .map((rawLine) => rawLine.trim())
        .filter(Boolean)
        .map((rawLine) => {
          const labelled = rawLine.match(
            /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s*:\s*(.+)$/,
          );
          return labelled
            ? { speaker: labelled[1], time: "—", text: labelled[2] }
            : { speaker: "Notes", time: "—", text: rawLine };
        }),
      status: "Needs review",
      mine: true,
    };
    writeState(tenant.id, { ...state, added: [meeting, ...state.added] });
    setSelectedId(meeting.id);
    setStatusFilter("All");
    setSearch("");
    setFormTitle("");
    setFormNotes("");
    setNotice(
      `“${title}” summarised: ${parsed.counts.decisions} decision${parsed.counts.decisions === 1 ? "" : "s"}, ${parsed.counts.actions} action item${parsed.counts.actions === 1 ? "" : "s"} and ${parsed.counts.questions} open question${parsed.counts.questions === 1 ? "" : "s"} pulled out of your notes. Review it below — sharing waits for UC-10 approval.`,
    );
  }

  function deleteMeeting(meeting: Meeting) {
    writeState(tenant.id, {
      ...state,
      added: state.added.filter((item) => item.id !== meeting.id),
    });
    setSelectedId(null);
    setNotice(`“${meeting.title}” deleted from this workspace.`);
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

  const checks = selected ? checkMeeting(selected) : [];

  return (
    <div className="space-y-6">
      {!agentOn && (
        <p
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
          role="note"
        >
          The Meeting agent is not switched on for {tenant.name} on the{" "}
          {tenant.plan} plan, so this is a preview — you can still summarise
          meetings here. Switch to Bloom Dental Studio or Atlas Fitness
          Club in the sidebar to see a workspace where it runs.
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

      {notice && (
        <p
          className="rounded-xl border border-nexora-200 bg-nexora-50 px-4 py-3 text-sm leading-relaxed text-nexora-900"
          role="status"
        >
          {notice}
        </p>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* Meeting list */}
        <section
          aria-labelledby="meeting-list-heading"
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2
            id="meeting-list-heading"
            className="text-base font-semibold text-nexora-900"
          >
            Meetings — {tenant.name}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            Every summarised meeting in one list, newest first. Open one to
            see its decisions and who owns what.
          </p>

          <label htmlFor="meeting-search" className="sr-only">
            Search meetings
          </label>
          <input
            id="meeting-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search title or attendee"
            className={`mt-3 ${inputClasses}`}
          />

          <div
            className="mt-3 flex flex-wrap gap-1.5"
            aria-label="Filter by status"
          >
            {(["All", ...MEETING_STATUSES] as const).map((option) => (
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

          <ul className="mt-4 space-y-2">
            {visible.map((meeting) => {
              const active = selected?.id === meeting.id;
              const open = meeting.actionItems.filter(
                (action) => !action.done,
              ).length;
              return (
                <li key={meeting.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(meeting.id);
                      setNotice("");
                    }}
                    aria-current={active ? "true" : undefined}
                    className={`w-full rounded-xl border px-3.5 py-3 text-left transition-colors ${
                      active
                        ? "border-nexora-300 bg-nexora-50"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-sm font-semibold text-nexora-900">
                        {meeting.title}
                      </span>
                      <span className="shrink-0 text-xs text-slate-400">
                        {meeting.when}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-slate-600">
                      {meeting.attendees.join(", ")}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {meeting.source} · {meeting.duration}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        {open} open action{open === 1 ? "" : "s"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusClasses(meeting.status)}`}
                      >
                        {meeting.status}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {visible.length === 0 && (
              <li className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
                No meetings match. Clear the filters, or summarise a meeting
                below.
              </li>
            )}
          </ul>
        </section>

        {/* Meeting detail */}
        {selected && (
          <section
            aria-labelledby="meeting-detail-heading"
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="meeting-detail-heading"
                className="text-base font-semibold text-nexora-900"
              >
                {selected.title}
              </h2>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClasses(selected.status)}`}
              >
                {selected.status}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">
              {selected.when} · {selected.duration} · from{" "}
              {selected.source.toLowerCase()} · {selected.attendees.join(", ")}
            </p>

            <h3 className="mt-5 text-sm font-semibold text-nexora-900">
              Summary
            </h3>
            <label htmlFor="meeting-summary" className="sr-only">
              Meeting summary — editable
            </label>
            <textarea
              id="meeting-summary"
              value={selected.summary}
              onChange={(event) => setSummary(selected, event.target.value)}
              rows={4}
              className={`mt-2 ${inputClasses} leading-relaxed`}
            />
            <p className="mt-1 text-xs text-slate-500">
              Written by the agent from the {selected.source.toLowerCase()};
              edit it here and your version is what gets shared.
            </p>

            {selected.keyPoints.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold text-nexora-900">
                  Key points
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
                  {selected.keyPoints.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </>
            )}

            <h3 className="mt-5 text-sm font-semibold text-nexora-900">
              Decisions
            </h3>
            {selected.decisions.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {selected.decisions.map((decision) => (
                  <li
                    key={decision}
                    className="rounded-lg bg-nexora-50 px-3 py-2 text-sm leading-relaxed text-nexora-900"
                  >
                    {decision}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No decisions captured from this meeting.
              </p>
            )}

            <h3 className="mt-5 text-sm font-semibold text-nexora-900">
              Action items
            </h3>
            {selected.actionItems.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {selected.actionItems.map((action) => (
                  <li
                    key={action.id}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-200 px-3 py-2"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(action.done)}
                      onChange={(event) =>
                        toggleAction(selected, action.id, event.target.checked)
                      }
                      aria-label={`Mark done: ${action.task}`}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-nexora-700"
                    />
                    <span className="min-w-0 flex-1">
                      <span
                        className={`block text-sm leading-relaxed ${
                          action.done
                            ? "text-slate-400 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {action.task}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {action.owner} · due {action.due}
                        {action.done ? " · done" : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No action items came out of this meeting.
              </p>
            )}

            {selected.openQuestions.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold text-nexora-900">
                  Still open
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
                  {selected.openQuestions.map((question) => (
                    <li key={question}>{question}</li>
                  ))}
                </ul>
              </>
            )}

            <details className="mt-5 rounded-lg border border-slate-200 px-3 py-2">
              <summary className="cursor-pointer text-sm font-semibold text-nexora-800">
                What the agent read ({selected.source.toLowerCase()})
              </summary>
              <ol className="mt-3 space-y-2.5">
                {selected.transcript.map((entry, index) => (
                  <li key={index} className="text-sm leading-relaxed">
                    <span className="font-semibold text-slate-700">
                      {entry.speaker}
                    </span>
                    {entry.time !== "—" && (
                      <span className="text-slate-400"> · {entry.time}</span>
                    )}
                    <span className="block text-slate-600">{entry.text}</span>
                  </li>
                ))}
              </ol>
            </details>

            <h3 className="mt-5 text-sm font-semibold text-nexora-900">
              Checks before sharing
            </h3>
            <ul className="mt-2 space-y-1.5">
              {checks.map((check) => (
                <li
                  key={check.label}
                  className="flex items-start gap-2 text-sm leading-relaxed"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${
                      check.ok ? "bg-nexora-teal" : "bg-amber-500"
                    }`}
                  >
                    {check.ok ? "✓" : "!"}
                  </span>
                  <span className="text-slate-700">
                    <span className="font-medium text-slate-800">
                      {check.label}.
                    </span>{" "}
                    {check.note}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-5 flex flex-wrap gap-2">
              {selected.status !== "Waiting approval" &&
                selected.status !== "Archived" && (
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(
                        selected,
                        "Waiting approval",
                        `“${selected.title}” is in the UC-10 approval queue. The summary is not shared with anyone until a human approves it.`,
                      )
                    }
                    className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
                  >
                    Send for UC-10 approval
                  </button>
                )}
              {selected.status === "Waiting approval" && (
                <button
                  type="button"
                  onClick={() =>
                    setStatus(
                      selected,
                      "Shared",
                      `Approved and shared (demo): the follow-up for “${selected.title}” went to ${selected.attendees.join(", ")}.`,
                    )
                  }
                  className="rounded-lg bg-nexora-teal px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-teal-dark"
                >
                  Approve and mark shared
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  copyText(followUpText(tenant.name, selected))
                }
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                {copied ? "Copied" : "Copy follow-up"}
              </button>
              {selected.status !== "Archived" ? (
                <button
                  type="button"
                  onClick={() =>
                    setStatus(
                      selected,
                      "Archived",
                      `“${selected.title}” archived. Its action items stay in the open list until they are ticked off.`,
                    )
                  }
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Archive
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setStatus(
                      selected,
                      "Needs review",
                      `“${selected.title}” is back in the list for review.`,
                    )
                  }
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Reopen
                </button>
              )}
              {selected.mine && (
                <button
                  type="button"
                  onClick={() => deleteMeeting(selected)}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
                >
                  Delete
                </button>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Open action items across meetings */}
      <section
        aria-labelledby="meeting-actions-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2
          id="meeting-actions-heading"
          className="text-base font-semibold text-nexora-900"
        >
          Open action items — {tenant.name}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Everything the Meeting agent pulled out that nobody has ticked off
          yet, across all meetings in this workspace.
        </p>
        {openActions.length > 0 ? (
          <ul className="mt-4 space-y-1.5">
            {openActions.map(({ meeting, action }) => (
              <li
                key={`${meeting.id}:${action.id}`}
                className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 rounded-lg border border-slate-200 px-3 py-2"
              >
                <span className="min-w-0 text-sm text-slate-800">
                  {action.task}
                  <span className="block text-xs text-slate-500">
                    from “{meeting.title}”
                  </span>
                </span>
                <span className="shrink-0 text-xs font-medium text-slate-600">
                  {action.owner} · due {action.due}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
            Nothing open. Every action item in this workspace is ticked off.
          </p>
        )}
      </section>

      {/* Add a meeting */}
      <section
        aria-labelledby="meeting-add-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="meeting-add-heading"
            className="text-base font-semibold text-nexora-900"
          >
            Summarise a meeting
          </h2>
          <button
            type="button"
            onClick={fillSample}
            className="rounded-lg border border-nexora-300 px-3 py-1.5 text-sm font-semibold text-nexora-800 transition-colors hover:bg-nexora-50"
          >
            Use sample notes
          </button>
        </div>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
          Paste rough notes or a transcript, one thought per line. The agent
          reads them in the open: lines that say “decided” or “agreed”
          become decisions, “Name will … by Friday” becomes an action item
          with an owner and a due day, and questions stay open. Nothing is
          shared until a human approves it (UC-10).
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="meeting-title"
              className="text-sm font-medium text-slate-700"
            >
              Meeting title
            </label>
            <input
              id="meeting-title"
              type="text"
              value={formTitle}
              onChange={(event) => setFormTitle(event.target.value)}
              placeholder="e.g. Weekly operations check-in"
              className={`mt-1 ${inputClasses}`}
            />
          </div>
          <div>
            <label
              htmlFor="meeting-source"
              className="text-sm font-medium text-slate-700"
            >
              Source
            </label>
            <select
              id="meeting-source"
              value={formSource}
              onChange={(event) =>
                setFormSource(event.target.value as MeetingSource)
              }
              className={`mt-1 ${inputClasses}`}
            >
              {MEETING_SOURCES.map((source) => (
                <option key={source} value={source}>
                  {source}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="meeting-attendees"
              className="text-sm font-medium text-slate-700"
            >
              Attendees (comma separated)
            </label>
            <input
              id="meeting-attendees"
              type="text"
              value={formAttendees}
              onChange={(event) => setFormAttendees(event.target.value)}
              placeholder="Husnain Sattar, Rana Umer Hassan"
              className={`mt-1 ${inputClasses}`}
            />
          </div>
          <div className="sm:col-span-2">
            <label
              htmlFor="meeting-notes"
              className="text-sm font-medium text-slate-700"
            >
              Notes or transcript
            </label>
            <textarea
              id="meeting-notes"
              value={formNotes}
              onChange={(event) => setFormNotes(event.target.value)}
              rows={7}
              placeholder={
                "Saturday mornings filled faster than expected.\nWe decided to keep Saturday hours for another month.\nHusnain will share the booking numbers by Friday.\nShould we add a late evening too?"
              }
              className={`mt-1 ${inputClasses} leading-relaxed`}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={addMeeting}
          disabled={!formTitle.trim() || !formNotes.trim()}
          className="mt-4 rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          Summarise meeting
        </button>
      </section>
    </div>
  );
}
