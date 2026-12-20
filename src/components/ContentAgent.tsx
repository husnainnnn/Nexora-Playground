"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  CHANNEL_GUIDE,
  CONTENT_CHANNELS,
  CONTENT_GOALS,
  CTA_OPTIONS,
  brandVoice,
  checkDraft,
  generateDrafts,
  seedDrafts,
  topicIdeas,
  type ContentChannel,
  type ContentDraft,
  type ContentGoal,
  type DraftStatus,
  type GeneratedVariant,
} from "@/lib/content";

// Marketing Content agent (Day 5).
//
// Drafts posts in the workspace's saved brand voice: pick a topic,
// channel and goal, and the agent writes three variants formatted for
// that channel, with brand checks on each one. Saving keeps a draft in
// the library; sending it for approval puts it in the UC-10 queue —
// nothing is published until a human approves it. Drafts and status
// changes are kept in localStorage per workspace.

const STATUSES: DraftStatus[] = ["Draft", "Waiting approval", "Approved"];

interface DraftState {
  added: ContentDraft[];
  status: Record<string, DraftStatus>;
}

const EMPTY_STATE: DraftState = { added: [], status: {} };

function storageKey(tenantId: string) {
  return `nexora-playground:content:${tenantId}`;
}

// Tiny external store over localStorage, one library per workspace (same
// pattern as the Lead agent): static prerender shows the seeded drafts,
// then the persisted changes swap in on the client.
const draftCache = new Map<string, DraftState>();
const draftListeners = new Set<() => void>();

function readState(tenantId: string): DraftState {
  const cached = draftCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DraftState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        status: parsed.status ?? {},
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  draftCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: DraftState) {
  draftCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the library still works this visit.
  }
  draftListeners.forEach((listener) => listener());
}

function newDraftId(label: string) {
  return `post-${Date.now()}-${label.toLowerCase()}`;
}

function statusClasses(status: DraftStatus) {
  if (status === "Approved") return "bg-emerald-100 text-emerald-800";
  if (status === "Waiting approval") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-600";
}

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

export default function ContentAgent() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the form and library.
  return <ContentBoard key={tenant.id} />;
}

function ContentBoard() {
  const { tenant, user } = useTenant();
  const voice = useMemo(
    () => brandVoice(tenant.id, tenant.name, tenant.industry),
    [tenant.id, tenant.name, tenant.industry],
  );
  const state = useSyncExternalStore(
    (listener) => {
      draftListeners.add(listener);
      return () => draftListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const defaultChannel: ContentChannel = tenant.channels.includes("Instagram")
    ? "Instagram"
    : ((tenant.channels[0] as ContentChannel) ?? "Email");
  const [topic, setTopic] = useState("");
  const [detail, setDetail] = useState("");
  const [channel, setChannel] = useState<ContentChannel>(defaultChannel);
  const [goal, setGoal] = useState<ContentGoal>("Announce");
  const [cta, setCta] = useState<string>(CTA_OPTIONS[0]);
  const [variants, setVariants] = useState<GeneratedVariant[] | null>(null);
  const [filter, setFilter] = useState<"All" | DraftStatus>("All");
  const [notice, setNotice] = useState("");

  const drafts = useMemo(
    () =>
      [...state.added, ...seedDrafts(tenant.id)].map((draft) => ({
        ...draft,
        status: state.status[draft.id] ?? draft.status,
      })),
    [state, tenant.id],
  );
  const visible =
    filter === "All" ? drafts : drafts.filter((d) => d.status === filter);
  const agentOn = tenant.agents.includes("Content");
  const channelConnected = tenant.channels.includes(channel);

  const stats = [
    { label: "Drafts in library", value: String(drafts.length) },
    {
      label: "Waiting approval (UC-10)",
      value: String(drafts.filter((d) => d.status === "Waiting approval").length),
    },
    {
      label: "Approved, ready to schedule",
      value: String(drafts.filter((d) => d.status === "Approved").length),
    },
    {
      label: "Channels covered",
      value: String(new Set(drafts.map((d) => d.channel)).size),
    },
  ];

  function generate() {
    if (!topic.trim()) return;
    setVariants(
      generateDrafts({
        tenantName: tenant.name,
        voice,
        topic,
        detail,
        channel,
        goal,
        cta,
      }),
    );
    setNotice("");
  }

  function saveVariant(variant: GeneratedVariant, status: DraftStatus) {
    const draft: ContentDraft = {
      id: newDraftId(variant.label),
      title: topic.trim(),
      channel,
      goal,
      body: variant.body,
      hashtags: variant.hashtags,
      status,
      author: user?.name ?? "Husnain Sattar",
      when: "Just now",
      mine: true,
    };
    writeState(tenant.id, { ...state, added: [draft, ...state.added] });
    setFilter("All");
    setNotice(
      status === "Waiting approval"
        ? `"${draft.title}" (${variant.label}) is in the UC-10 approval queue. Nothing is published until a human approves it.`
        : `"${draft.title}" (${variant.label}) saved to the draft library below.`,
    );
  }

  function setStatus(draft: ContentDraft, status: DraftStatus) {
    writeState(tenant.id, {
      ...state,
      status: { ...state.status, [draft.id]: status },
    });
  }

  function deleteDraft(draft: ContentDraft) {
    writeState(tenant.id, {
      ...state,
      added: state.added.filter((item) => item.id !== draft.id),
    });
  }

  return (
    <div className="space-y-6">
      {!agentOn && (
        <p
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
          role="note"
        >
          The Content agent is not switched on for {tenant.name} on the{" "}
          {tenant.plan} plan, so this is a preview — you can still try the
          generator here. Switch to Cedar &amp; Co. Furniture or Atlas
          Fitness Club in the sidebar to see a workspace where it runs.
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
          {/* Generator */}
          <section
            aria-labelledby="content-generator-heading"
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2
              id="content-generator-heading"
              className="text-base font-semibold text-nexora-900"
            >
              Draft a post in {tenant.name}&apos;s voice
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Give the agent a topic and where it is going. It writes three
              variants using the saved brand voice, formatted for the
              channel, and checks each one before it can go for approval.
            </p>

            <div className="mt-4">
              <label htmlFor="content-topic" className="text-sm font-medium text-slate-700">
                Topic
              </label>
              <input
                id="content-topic"
                type="text"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
                placeholder="e.g. New walnut dining table in store"
                className={`mt-1 ${inputClasses}`}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {topicIdeas(tenant.id).map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setTopic(idea)}
                    className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="content-detail" className="text-sm font-medium text-slate-700">
                One detail worth mentioning <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <input
                id="content-detail"
                type="text"
                value={detail}
                onChange={(event) => setDetail(event.target.value)}
                placeholder="e.g. Seats six, two finishes in store now"
                className={`mt-1 ${inputClasses}`}
              />
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="content-channel" className="text-sm font-medium text-slate-700">
                  Channel
                </label>
                <select
                  id="content-channel"
                  value={channel}
                  onChange={(event) => setChannel(event.target.value as ContentChannel)}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {CONTENT_CHANNELS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                      {tenant.channels.includes(option) ? "" : " (not connected)"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="content-goal" className="text-sm font-medium text-slate-700">
                  Goal
                </label>
                <select
                  id="content-goal"
                  value={goal}
                  onChange={(event) => setGoal(event.target.value as ContentGoal)}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {CONTENT_GOALS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="content-cta" className="text-sm font-medium text-slate-700">
                  Call to action
                </label>
                <select
                  id="content-cta"
                  value={cta}
                  onChange={(event) => setCta(event.target.value)}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {CTA_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {CHANNEL_GUIDE[channel].note}
              {!channelConnected &&
                ` ${channel} is not connected for ${tenant.name}, so this stays a draft until the channel is connected.`}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={generate}
                disabled={!topic.trim()}
                className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {variants ? "Write three more" : "Write three variants"}
              </button>
              {!topic.trim() && (
                <p className="text-xs text-slate-500">
                  A topic is enough — pick an idea above or type your own.
                </p>
              )}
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

          {variants && (
            <section aria-labelledby="variants-heading" className="space-y-4">
              <h2 id="variants-heading" className="text-base font-semibold text-nexora-900">
                Three variants for {channel} — edit, then save or send for approval
              </h2>
              {variants.map((variant, index) => (
                <VariantCard
                  key={`${variant.label}-${index}`}
                  variant={variant}
                  channel={channel}
                  cta={cta}
                  voice={voice}
                  onChange={(body) =>
                    setVariants((current) =>
                      current
                        ? current.map((item, i) =>
                            i === index ? { ...item, body } : item,
                          )
                        : current,
                    )
                  }
                  onSave={(status) => saveVariant(variant, status)}
                />
              ))}
              <p className="text-xs leading-relaxed text-slate-500">
                Sending for approval puts the draft in the UC-10 queue.
                Publishing is a critical outbound action, so a human still
                approves it before anything reaches {channel}.
              </p>
            </section>
          )}
        </div>

        {/* Brand voice */}
        <section
          aria-labelledby="brand-voice-heading"
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 id="brand-voice-heading" className="text-base font-semibold text-nexora-900">
            Saved brand voice
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            The agent writes from this profile, so drafts sound like{" "}
            {tenant.name} and not like everyone else.
          </p>
          <dl className="mt-4 space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Audience</dt>
              <dd className="mt-1 leading-relaxed text-slate-700">{voice.audience}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Sounds like</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {voice.traits.map((trait) => (
                  <span key={trait} className="rounded-full bg-nexora-50 px-2.5 py-1 text-xs font-medium text-nexora-800">
                    {trait}
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Words we use</dt>
              <dd className="mt-1 leading-relaxed text-slate-700">{voice.useWords.join(" · ")}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Words we avoid</dt>
              <dd className="mt-1 leading-relaxed text-slate-700">{voice.avoidWords.join(" · ")}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Sounds like us</dt>
              <dd className="mt-1 border-l-2 border-nexora-200 pl-3 leading-relaxed text-slate-700 italic">
                {voice.exampleLine}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Sign-off</dt>
              <dd className="mt-1 text-slate-700">{voice.signOff}</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Draft library */}
      <section
        aria-labelledby="draft-library-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="draft-library-heading" className="text-base font-semibold text-nexora-900">
            Draft library
          </h2>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter drafts by status">
            {(["All", ...STATUSES] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFilter(option)}
                aria-pressed={filter === option}
                className={
                  filter === option
                    ? "rounded-full bg-nexora-700 px-3 py-1 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                }
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          Everything the agent has drafted for {tenant.name}. Approved
          drafts are ready for the Campaign agent to schedule; nothing here
          has been published yet.
        </p>

        {visible.length === 0 ? (
          <p className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
            No drafts with this status right now. Generate one above and
            save it.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {visible.map((draft) => (
              <DraftRow
                key={draft.id}
                draft={draft}
                onStatus={(status) => setStatus(draft, status)}
                onDelete={draft.mine ? () => deleteDraft(draft) : undefined}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function VariantCard({
  variant,
  channel,
  cta,
  voice,
  onChange,
  onSave,
}: {
  variant: GeneratedVariant;
  channel: ContentChannel;
  cta: string;
  voice: ReturnType<typeof brandVoice>;
  onChange: (body: string) => void;
  onSave: (status: DraftStatus) => void;
}) {
  const [copied, setCopied] = useState(false);
  const checks = checkDraft(variant.body, variant.hashtags, channel, voice, cta);
  const passed = checks.filter((check) => check.ok).length;

  async function copy() {
    const text = variant.hashtags.length
      ? `${variant.body}\n\n${variant.hashtags.join(" ")}`
      : variant.body;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <article className="animate-fade-up rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-nexora-900">{variant.label}</h3>
        <span
          className={
            passed === checks.length
              ? "rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800"
              : "rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800"
          }
        >
          Brand checks {passed}/{checks.length}
        </span>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">{variant.note}</p>

      <label className="sr-only" htmlFor={`variant-${variant.label}`}>
        {variant.label} variant text
      </label>
      <textarea
        id={`variant-${variant.label}`}
        value={variant.body}
        onChange={(event) => onChange(event.target.value)}
        rows={Math.min(10, Math.max(4, variant.body.split("\n").length + 2))}
        className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed text-slate-800 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200"
      />
      {variant.hashtags.length > 0 && (
        <p className="mt-2 text-sm font-medium text-nexora-700">
          {variant.hashtags.join(" ")}
        </p>
      )}

      <ul className="mt-3 space-y-1 text-xs">
        {checks.map((check) => (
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
          onClick={() => onSave("Waiting approval")}
          className="rounded-lg bg-nexora-700 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
        >
          Send for approval (UC-10)
        </button>
        <button
          type="button"
          onClick={() => onSave("Draft")}
          className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
        >
          Save as draft
        </button>
        <button
          type="button"
          onClick={copy}
          className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
        >
          {copied ? "Copied" : "Copy"}
        </button>
        <span className="ml-auto self-center text-xs text-slate-500">
          {variant.body.length} characters
        </span>
      </div>
    </article>
  );
}

function DraftRow({
  draft,
  onStatus,
  onDelete,
}: {
  draft: ContentDraft;
  onStatus: (status: DraftStatus) => void;
  onDelete?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = draft.hashtags.length
      ? `${draft.body}\n\n${draft.hashtags.join(" ")}`
      : draft.body;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h3 className="text-sm font-semibold text-nexora-900">{draft.title}</h3>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusClasses(draft.status)}`}>
          {draft.status}
        </span>
        <span className="ml-auto text-xs text-slate-500">
          {draft.channel} · {draft.goal} · {draft.author} · {draft.when}
        </span>
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed whitespace-pre-line text-slate-600">
        {draft.body}
      </p>
      {draft.hashtags.length > 0 && (
        <p className="mt-1.5 text-sm font-medium text-nexora-700">
          {draft.hashtags.join(" ")}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor={`status-${draft.id}`} className="text-xs font-medium text-slate-600">
          Status
        </label>
        <select
          id={`status-${draft.id}`}
          value={draft.status}
          onChange={(event) => onStatus(event.target.value as DraftStatus)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200"
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={copy}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-nexora-50"
        >
          {copied ? "Copied" : "Copy"}
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
          >
            Delete
          </button>
        )}
        {draft.status === "Waiting approval" && (
          <span className="text-xs text-slate-500">
            In the UC-10 queue — a human approves before this is published.
          </span>
        )}
      </div>
    </li>
  );
}
