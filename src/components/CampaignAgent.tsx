"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  CAMPAIGN_CHANNELS,
  CAMPAIGN_DURATIONS,
  CAMPAIGN_GOALS,
  audiences,
  campaignIdeas,
  checkPlan,
  planCampaign,
  seedCampaigns,
  startsLabel,
  type Campaign,
  type CampaignChannel,
  type CampaignGoal,
  type CampaignPlan,
  type CampaignStatus,
} from "@/lib/campaigns";

// Marketing Campaign agent (Day 6).
//
// Turns a goal into a short multi-channel plan: audience, channels and
// what goes out on which day, ending with a follow-up. Scheduling is a
// critical outbound action, so a plan waits in the UC-10 approval
// queue before the first touch is scheduled. Campaigns and status
// changes are kept in localStorage per workspace.

const STATUSES: CampaignStatus[] = [
  "Draft",
  "Waiting approval",
  "Scheduled",
  "Paused",
];

interface CampaignState {
  added: Campaign[];
  status: Record<string, CampaignStatus>;
}

const EMPTY_STATE: CampaignState = { added: [], status: {} };

function storageKey(tenantId: string) {
  return `nexora-playground:campaigns:${tenantId}`;
}

// Tiny external store over localStorage, one board per workspace (same
// pattern as the Lead and Content agents): static prerender shows the
// seeded campaigns, then the persisted changes swap in on the client.
const campaignCache = new Map<string, CampaignState>();
const campaignListeners = new Set<() => void>();

function readState(tenantId: string): CampaignState {
  const cached = campaignCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CampaignState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        status: parsed.status ?? {},
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  campaignCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: CampaignState) {
  campaignCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the board still works this visit.
  }
  campaignListeners.forEach((listener) => listener());
}

function statusClasses(status: CampaignStatus) {
  if (status === "Scheduled") return "bg-emerald-100 text-emerald-800";
  if (status === "Waiting approval") return "bg-amber-100 text-amber-800";
  if (status === "Paused") return "bg-red-100 text-red-800";
  return "bg-slate-100 text-slate-600";
}

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

export default function CampaignAgent() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the form and board.
  return <CampaignBoard key={tenant.id} />;
}

function CampaignBoard() {
  const { tenant, user } = useTenant();
  const state = useSyncExternalStore(
    (listener) => {
      campaignListeners.add(listener);
      return () => campaignListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const audienceOptions = useMemo(() => audiences(tenant.id), [tenant.id]);
  const connected = CAMPAIGN_CHANNELS.filter((channel) =>
    tenant.channels.includes(channel),
  );
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<CampaignGoal>("Get enquiries");
  const [audienceLabel, setAudienceLabel] = useState(audienceOptions[0].label);
  const [channels, setChannels] = useState<CampaignChannel[]>(
    connected.length ? connected.slice(0, 2) : ["Email"],
  );
  const [duration, setDuration] = useState<number>(7);
  const [startsIn, setStartsIn] = useState<number>(2);
  const [plan, setPlan] = useState<CampaignPlan | null>(null);
  const [filter, setFilter] = useState<"All" | CampaignStatus>("All");
  const [notice, setNotice] = useState("");

  const campaigns = useMemo(
    () =>
      [...state.added, ...seedCampaigns(tenant.id)].map((campaign) => ({
        ...campaign,
        status: state.status[campaign.id] ?? campaign.status,
      })),
    [state, tenant.id],
  );
  const visible =
    filter === "All"
      ? campaigns
      : campaigns.filter((campaign) => campaign.status === filter);
  const agentOn = tenant.agents.includes("Campaign");
  const audience =
    audienceOptions.find((option) => option.label === audienceLabel) ??
    audienceOptions[0];

  const upcoming = useMemo(
    () =>
      campaigns
        .filter(
          (campaign) =>
            campaign.status === "Scheduled" ||
            campaign.status === "Waiting approval",
        )
        .flatMap((campaign) =>
          campaign.steps.map((touch) => ({
            campaign: campaign.name,
            status: campaign.status,
            inDays: campaign.startsInDays + touch.offset,
            touch,
          })),
        )
        .sort((a, b) => a.inDays - b.inDays || a.touch.time.localeCompare(b.touch.time))
        .slice(0, 6),
    [campaigns],
  );

  const stats = [
    { label: "Campaigns on the board", value: String(campaigns.length) },
    {
      label: "Scheduled (approved)",
      value: String(campaigns.filter((c) => c.status === "Scheduled").length),
    },
    {
      label: "Waiting approval (UC-10)",
      value: String(
        campaigns.filter((c) => c.status === "Waiting approval").length,
      ),
    },
    {
      label: "Touches planned",
      value: String(
        campaigns.reduce((total, campaign) => total + campaign.steps.length, 0),
      ),
    },
  ];

  function toggleChannel(channel: CampaignChannel) {
    setChannels((current) =>
      current.includes(channel)
        ? current.filter((item) => item !== channel)
        : [...current, channel],
    );
    setPlan(null);
  }

  function generate() {
    if (!name.trim() || channels.length === 0) return;
    setPlan(
      planCampaign({
        name,
        goal,
        audience,
        channels,
        durationDays: duration,
      }),
    );
    setNotice("");
  }

  function savePlan(status: CampaignStatus) {
    if (!plan) return;
    const campaign: Campaign = {
      id: `campaign-${Date.now()}`,
      name: name.trim(),
      goal,
      audience: audience.label,
      channels,
      startsInDays: startsIn,
      durationDays: duration,
      status,
      owner: user?.name ?? "Husnain Sattar",
      reach: plan.reach,
      steps: plan.steps,
      mine: true,
    };
    writeState(tenant.id, { ...state, added: [campaign, ...state.added] });
    setPlan(null);
    setFilter("All");
    setNotice(
      status === "Waiting approval"
        ? `"${campaign.name}" is in the UC-10 approval queue with ${campaign.steps.length} touches. Nothing is scheduled until a human approves the plan.`
        : `"${campaign.name}" saved as a draft on the board below.`,
    );
  }

  function setStatus(campaign: Campaign, status: CampaignStatus) {
    writeState(tenant.id, {
      ...state,
      status: { ...state.status, [campaign.id]: status },
    });
  }

  function deleteCampaign(campaign: Campaign) {
    writeState(tenant.id, {
      ...state,
      added: state.added.filter((item) => item.id !== campaign.id),
    });
  }

  return (
    <div className="space-y-6">
      {!agentOn && (
        <p
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900"
          role="note"
        >
          The Campaign agent is not switched on for {tenant.name} on the{" "}
          {tenant.plan} plan, so this is a preview — you can still plan a
          campaign here. Switch to Atlas Fitness Club in the sidebar to
          see a workspace where it runs.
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
          {/* Planner */}
          <section
            aria-labelledby="campaign-planner-heading"
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2
              id="campaign-planner-heading"
              className="text-base font-semibold text-nexora-900"
            >
              Plan a campaign for {tenant.name}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Name the campaign, pick who it is for and where it goes.
              The agent spreads the touches over the run, rotates the
              channels, and ends with a follow-up — then a human approves
              the plan before anything is scheduled.
            </p>

            <div className="mt-4">
              <label htmlFor="campaign-name" className="text-sm font-medium text-slate-700">
                Campaign name
              </label>
              <input
                id="campaign-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Winter joining offer"
                className={`mt-1 ${inputClasses}`}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {campaignIdeas(tenant.id).map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => setName(idea)}
                    className="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="campaign-goal" className="text-sm font-medium text-slate-700">
                  Goal
                </label>
                <select
                  id="campaign-goal"
                  value={goal}
                  onChange={(event) => setGoal(event.target.value as CampaignGoal)}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {CAMPAIGN_GOALS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="campaign-audience" className="text-sm font-medium text-slate-700">
                  Audience
                </label>
                <select
                  id="campaign-audience"
                  value={audienceLabel}
                  onChange={(event) => setAudienceLabel(event.target.value)}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {audienceOptions.map((option) => (
                    <option key={option.label} value={option.label}>
                      {option.label} ({option.size})
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-slate-500">{audience.note}.</p>
              </div>
              <div>
                <label htmlFor="campaign-duration" className="text-sm font-medium text-slate-700">
                  Runs for
                </label>
                <select
                  id="campaign-duration"
                  value={duration}
                  onChange={(event) => {
                    setDuration(Number(event.target.value));
                    setPlan(null);
                  }}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  {CAMPAIGN_DURATIONS.map((days) => (
                    <option key={days} value={days}>
                      {days} days
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="campaign-starts" className="text-sm font-medium text-slate-700">
                  Starts
                </label>
                <select
                  id="campaign-starts"
                  value={startsIn}
                  onChange={(event) => setStartsIn(Number(event.target.value))}
                  className={`mt-1 bg-white ${inputClasses}`}
                >
                  <option value={0}>Today</option>
                  <option value={1}>Tomorrow</option>
                  <option value={2}>In 2 days</option>
                  <option value={5}>In 5 days</option>
                  <option value={7}>In a week</option>
                </select>
              </div>
            </div>

            <fieldset className="mt-4">
              <legend className="text-sm font-medium text-slate-700">Channels</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAMPAIGN_CHANNELS.map((channel) => {
                  const selected = channels.includes(channel);
                  const isConnected = tenant.channels.includes(channel);
                  return (
                    <button
                      key={channel}
                      type="button"
                      onClick={() => toggleChannel(channel)}
                      aria-pressed={selected}
                      className={
                        selected
                          ? "rounded-full bg-nexora-700 px-3 py-1.5 text-sm font-semibold text-white"
                          : "rounded-full border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-nexora-50"
                      }
                    >
                      {channel}
                      {!isConnected && (
                        <span className={selected ? "text-nexora-100" : "text-slate-400"}>
                          {" "}(not connected)
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Connected for {tenant.name}: {tenant.channels.join(", ")}.
                Touches on a channel that is not connected stay drafts
                until it is connected.
              </p>
            </fieldset>

            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={generate}
                disabled={!name.trim() || channels.length === 0}
                className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {plan ? "Plan it again" : "Plan the campaign"}
              </button>
              {(!name.trim() || channels.length === 0) && (
                <p className="text-xs text-slate-500">
                  A name and at least one channel is enough to start.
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

          {plan && (
            <section
              aria-labelledby="campaign-plan-heading"
              className="animate-fade-up rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="campaign-plan-heading" className="text-base font-semibold text-nexora-900">
                  {name.trim()} — {plan.steps.length} touches over {duration} days
                </h2>
                <span className="rounded-full bg-nexora-50 px-2.5 py-1 text-xs font-semibold text-nexora-800">
                  Reaches about {plan.reach} of {audience.size} people
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {startsLabel(startsIn).toLowerCase()}, for{" "}
                {audience.label.toLowerCase()}, on {channels.join(" and ")}.
                Times are when each channel tends to get read.
              </p>

              <ol className="mt-4 space-y-0">
                {plan.steps.map((touch, index) => (
                  <li key={index} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-nexora-700 text-xs font-bold text-white">
                        {index + 1}
                      </span>
                      {index < plan.steps.length - 1 && (
                        <span aria-hidden="true" className="w-px flex-1 bg-slate-200" />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-semibold text-nexora-900">
                        Day {touch.offset + 1} · {touch.time} · {touch.channel}
                        {!tenant.channels.includes(touch.channel) && (
                          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                            not connected
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-sm text-slate-700">{touch.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {touch.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <ul className="space-y-1 border-t border-slate-100 pt-3 text-xs">
                {checkPlan(plan, channels, tenant.channels, duration).map((check) => (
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
                  onClick={() => savePlan("Waiting approval")}
                  className="rounded-lg bg-nexora-700 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800"
                >
                  Send for approval (UC-10)
                </button>
                <button
                  type="button"
                  onClick={() => savePlan("Draft")}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                >
                  Save as draft
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Upcoming touches */}
        <section
          aria-labelledby="upcoming-heading"
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 id="upcoming-heading" className="text-base font-semibold text-nexora-900">
            Upcoming touches
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-slate-600">
            The next sends across scheduled and waiting campaigns. Waiting
            ones only go out after UC-10 approval.
          </p>
          {upcoming.length === 0 ? (
            <p className="mt-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Nothing scheduled or waiting right now. Plan a campaign and
              send it for approval.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {upcoming.map((item, index) => (
                <li key={index} className="border-l-2 border-nexora-200 pl-3">
                  <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                    {item.inDays === 0
                      ? "Today"
                      : item.inDays === 1
                        ? "Tomorrow"
                        : `In ${item.inDays} days`}{" "}
                    · {item.touch.time} · {item.touch.channel}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-800">
                    {item.touch.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {item.campaign} · {item.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
            Copy for each touch is drafted by the Content agent in the
            workspace&apos;s brand voice; replies land in the Sales inbox.
          </p>
        </section>
      </div>

      {/* Campaign board */}
      <section
        aria-labelledby="campaign-board-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="campaign-board-heading" className="text-base font-semibold text-nexora-900">
            Campaign board
          </h2>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter campaigns by status">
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
          Every campaign planned for {tenant.name}. Scheduled means a
          human approved it (UC-10); waiting campaigns have not sent
          anything yet.
        </p>

        {visible.length === 0 ? (
          <p className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
            No campaigns with this status right now. Plan one above.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {visible.map((campaign) => (
              <CampaignRow
                key={campaign.id}
                campaign={campaign}
                onStatus={(status) => setStatus(campaign, status)}
                onDelete={campaign.mine ? () => deleteCampaign(campaign) : undefined}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CampaignRow({
  campaign,
  onStatus,
  onDelete,
}: {
  campaign: Campaign;
  onStatus: (status: CampaignStatus) => void;
  onDelete?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h3 className="text-sm font-semibold text-nexora-900">{campaign.name}</h3>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${statusClasses(campaign.status)}`}>
          {campaign.status}
        </span>
        <span className="ml-auto text-xs text-slate-500">
          {startsLabel(campaign.startsInDays)} · {campaign.durationDays} days ·{" "}
          {campaign.owner}
        </span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
        {campaign.goal} · {campaign.audience} · {campaign.channels.join(", ")} ·{" "}
        {campaign.steps.length} touches · reaches about {campaign.reach} people
      </p>

      {open && (
        <ol className="mt-3 space-y-2 rounded-lg bg-slate-50 px-4 py-3">
          {campaign.steps.map((touch, index) => (
            <li key={index} className="text-sm">
              <span className="font-semibold text-nexora-900">
                Day {touch.offset + 1} · {touch.time} · {touch.channel}
              </span>{" "}
              <span className="text-slate-700">{touch.title}</span>
              <span className="block text-xs leading-relaxed text-slate-500">
                {touch.detail}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-nexora-50"
        >
          {open ? "Hide schedule" : "Show schedule"}
        </button>
        <label htmlFor={`campaign-status-${campaign.id}`} className="text-xs font-medium text-slate-600">
          Status
        </label>
        <select
          id={`campaign-status-${campaign.id}`}
          value={campaign.status}
          onChange={(event) => onStatus(event.target.value as CampaignStatus)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200"
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
          >
            Delete
          </button>
        )}
        {campaign.status === "Waiting approval" && (
          <span className="text-xs text-slate-500">
            In the UC-10 queue — nothing sends until a human approves.
          </span>
        )}
        {campaign.status === "Paused" && (
          <span className="text-xs text-slate-500">
            Paused — remaining touches will not go out.
          </span>
        )}
      </div>
    </li>
  );
}
