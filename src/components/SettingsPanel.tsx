"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTenant } from "@/components/TenantProvider";
import {
  canEditSettings,
  canManageBilling,
  CLOSED_DAYS,
  CURRENCIES,
  formatRs,
  LANGUAGES,
  PERMISSIONS,
  planChangeBlocker,
  planInfo,
  PLANS,
  policyChecks,
  profileChecks,
  seedSettings,
  TIMEZONES,
  type BillingCycle,
  type PlanName,
  type TenantRole,
  type WorkspaceSettings,
} from "@/lib/settings";

// Settings, team and billing (Day 14).
//
// The control room for one tenant workspace: the business profile the
// agents introduce themselves with, the approval policy around UC-10
// (the gate itself cannot be switched off), who is on the team and
// what each role may do, and the plan the workspace pays for. What
// Husnain Sattar can change depends on his role in the workspace —
// Owner at Cedar & Co., Admin at Bloom Dental, Member at Atlas
// Fitness — so switch workspace in the sidebar to feel the difference.
// Everything persists in localStorage per tenant; no real billing.

type Tab = "workspace" | "team" | "billing";
const TABS: { id: Tab; label: string }[] = [
  { id: "workspace", label: "Workspace" },
  { id: "team", label: "Team & roles" },
  { id: "billing", label: "Billing" },
];
const ROLES: TenantRole[] = ["Owner", "Admin", "Member"];

const settingsCache = new Map<string, WorkspaceSettings>();
const settingsListeners = new Set<() => void>();

function storageKey(tenantId: string) {
  return `nexora-playground:settings:${tenantId}`;
}

function readSettings(
  tenantId: string,
  seed: () => WorkspaceSettings,
): WorkspaceSettings {
  const cached = settingsCache.get(tenantId);
  if (cached) return cached;
  let settings = seed();
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceSettings;
      if (parsed?.profile && Array.isArray(parsed.members)) settings = parsed;
    }
  } catch {
    settings = seed();
  }
  settingsCache.set(tenantId, settings);
  return settings;
}

function writeSettings(tenantId: string, settings: WorkspaceSettings) {
  settingsCache.set(tenantId, settings);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(settings));
  } catch {
    // Storage unavailable (private mode); changes still apply now.
  }
  settingsListeners.forEach((listener) => listener());
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50 disabled:text-slate-500";
const labelClass = "block text-xs font-semibold tracking-wide text-slate-500 uppercase";

export default function SettingsPanel() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets drafts and tabs.
  return <Panel key={tenant.id} />;
}

function Panel() {
  const { tenant } = useTenant();
  const seed = useMemo(() => seedSettings(tenant), [tenant]);
  const settings = useSyncExternalStore(
    (listener) => {
      settingsListeners.add(listener);
      return () => settingsListeners.delete(listener);
    },
    () => readSettings(tenant.id, () => seed),
    () => seed,
  );

  const [tab, setTab] = useState<Tab>("workspace");
  const [draftProfile, setDraftProfile] = useState(settings.profile);
  const [draftPolicy, setDraftPolicy] = useState(settings.policy);
  const [draftNotifications, setDraftNotifications] = useState(
    settings.notifications,
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<TenantRole>("Member");
  const [teamSearch, setTeamSearch] = useState("");
  const [cycleShown, setCycleShown] = useState<BillingCycle>(
    settings.billing.cycle,
  );
  const [pendingPlan, setPendingPlan] = useState<PlanName | null>(null);
  const [billingEmail, setBillingEmail] = useState(settings.billing.billingEmail);

  const myRole = tenant.role;
  const canEdit = canEditSettings(myRole);
  const canBill = canManageBilling(myRole);
  const plan = planInfo(settings.billing.plan);
  const seatsUsed = settings.members.length + settings.invites.length;
  const owners = settings.members.filter((person) => person.role === "Owner");

  const dirty =
    JSON.stringify(draftProfile) !== JSON.stringify(settings.profile) ||
    JSON.stringify(draftPolicy) !== JSON.stringify(settings.policy) ||
    JSON.stringify(draftNotifications) !==
      JSON.stringify(settings.notifications);
  const checks = [...profileChecks(draftProfile), ...policyChecks(draftPolicy)];
  const checksPass = checks.every((check) => check.ok);

  function save(next: WorkspaceSettings, logText?: string) {
    const withLog = logText
      ? {
          ...next,
          log: [
            {
              id: `log-${next.log.length + 1}-${logText.length}`,
              when: "Just now",
              text: logText,
            },
            ...next.log,
          ].slice(0, 12),
        }
      : next;
    writeSettings(tenant.id, withLog);
  }

  function saveWorkspace() {
    save(
      {
        ...settings,
        profile: draftProfile,
        policy: draftPolicy,
        notifications: draftNotifications,
      },
      `Workspace settings saved by Husnain Sattar (${myRole}).`,
    );
    setNotice("Workspace settings saved for this tenant only.");
  }

  function discardDraft() {
    setDraftProfile(settings.profile);
    setDraftPolicy(settings.policy);
    setDraftNotifications(settings.notifications);
    setNotice(null);
  }

  function sendInvite() {
    const email = inviteEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNotice("That invite email does not look complete.");
      return;
    }
    if (
      settings.members.some((person) => person.email === email) ||
      settings.invites.some((invite) => invite.email === email)
    ) {
      setNotice(`${email} is already on the team or already invited.`);
      return;
    }
    if (seatsUsed >= plan.seats) {
      setNotice(
        `No seats left: the ${plan.name} plan includes ${plan.seats} and all are used. Upgrade in Billing or remove someone first.`,
      );
      return;
    }
    save(
      {
        ...settings,
        invites: [
          {
            id: `invite-${email}`,
            email,
            role: inviteRole,
            invitedBy: "Husnain Sattar",
            sent: "Just now",
          },
          ...settings.invites,
        ],
      },
      `Invited ${email} as ${inviteRole}.`,
    );
    setInviteEmail("");
    setNotice(`Invite sent to ${email} as ${inviteRole} (demo — no email leaves the browser).`);
  }

  function changeRole(memberId: string, role: TenantRole) {
    const person = settings.members.find((item) => item.id === memberId);
    if (!person || person.role === role) return;
    if (person.role === "Owner" && owners.length === 1) {
      setNotice("A workspace must keep at least one Owner, so the last Owner cannot be demoted.");
      return;
    }
    save(
      {
        ...settings,
        members: settings.members.map((item) =>
          item.id === memberId ? { ...item, role } : item,
        ),
      },
      `${person.name} is now ${role}.`,
    );
    setNotice(`${person.name} is now ${role}.`);
  }

  function removeMember(memberId: string) {
    const person = settings.members.find((item) => item.id === memberId);
    if (!person) return;
    if (person.name === "Husnain Sattar") {
      setNotice("You cannot remove yourself from the demo workspace.");
      return;
    }
    if (person.role === "Owner" && owners.length === 1) {
      setNotice("A workspace must keep at least one Owner.");
      return;
    }
    save(
      {
        ...settings,
        members: settings.members.filter((item) => item.id !== memberId),
      },
      `${person.name} removed from the workspace.`,
    );
    setNotice(`${person.name} removed. Their past UC-10 decisions stay in the audit log.`);
  }

  function revokeInvite(inviteId: string) {
    const invite = settings.invites.find((item) => item.id === inviteId);
    save(
      {
        ...settings,
        invites: settings.invites.filter((item) => item.id !== inviteId),
      },
      invite ? `Invite to ${invite.email} revoked.` : undefined,
    );
    setNotice("Invite revoked; the seat is free again.");
  }

  function applyPlan(target: PlanName) {
    const blocker = planChangeBlocker(settings, tenant, target);
    if (blocker) {
      setNotice(blocker);
      setPendingPlan(null);
      return;
    }
    save(
      {
        ...settings,
        billing: { ...settings.billing, plan: target, cycle: cycleShown },
      },
      `Plan changed to ${target} (${cycleShown.toLowerCase()} billing, demo).`,
    );
    setPendingPlan(null);
    setNotice(
      `Now on the ${target} plan, billed ${cycleShown.toLowerCase()} (demo — no payment is taken). Renewal date stays ${settings.billing.renewsOn}.`,
    );
  }

  function saveBillingEmail() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(billingEmail.trim())) {
      setNotice("That billing email does not look complete.");
      return;
    }
    save(
      {
        ...settings,
        billing: { ...settings.billing, billingEmail: billingEmail.trim() },
      },
      `Billing email set to ${billingEmail.trim()}.`,
    );
    setNotice("Billing email saved. Invoices go there from the next cycle.");
  }

  function exportData() {
    const blob = new Blob(
      [JSON.stringify({ tenant: tenant.name, settings }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${tenant.slug}-nexora-settings.json`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice("Workspace settings exported as JSON.");
  }

  function resetDemo() {
    const fresh = seedSettings(tenant);
    writeSettings(tenant.id, fresh);
    setDraftProfile(fresh.profile);
    setDraftPolicy(fresh.policy);
    setDraftNotifications(fresh.notifications);
    setBillingEmail(fresh.billing.billingEmail);
    setCycleShown(fresh.billing.cycle);
    setPendingPlan(null);
    setNotice("This workspace's demo settings are back to how Day 14 seeded them.");
  }

  const shownMembers = settings.members.filter((person) =>
    `${person.name} ${person.email} ${person.role} ${person.focus}`
      .toLowerCase()
      .includes(teamSearch.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Role banner: what Husnain may change in this workspace. */}
      <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm leading-relaxed text-slate-600">
            You are <strong className="text-nexora-900">{myRole}</strong> of{" "}
            {tenant.name}.{" "}
            {myRole === "Owner" &&
              "You can change settings, manage the team and change the plan."}
            {myRole === "Admin" &&
              "You can change settings and manage the team; billing stays with the Owner."}
            {myRole === "Member" &&
              "Settings are read-only for Members — you still use the agents and clear UC-10 approvals assigned to you. Switch to Cedar & Co. to try the Owner view."}
          </p>
          <span className="rounded-full bg-nexora-50 px-3 py-1 text-xs font-semibold text-nexora-800">
            {settings.billing.plan} plan · {seatsUsed} of {plan.seats} seats
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Settings sections">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={
              tab === item.id
                ? "rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white"
                : "rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
            }
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="rounded-lg border border-nexora-200 bg-nexora-50 px-4 py-3 text-sm text-nexora-900">
          {notice}
        </p>
      )}

      {tab === "workspace" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-nexora-900">
              Business profile
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              How the agents introduce this business and when they may send.
              Tenant slug:{" "}
              <span className="font-mono text-xs">{tenant.slug}</span> (fixed —
              it is part of every workspace link).
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="display-name">
                  Business name
                </label>
                <input
                  id="display-name"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.displayName}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, displayName: event.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="industry">
                  Industry
                </label>
                <input
                  id="industry"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.industry}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, industry: event.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="timezone">
                  Timezone
                </label>
                <select
                  id="timezone"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.timezone}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, timezone: event.target.value })
                  }
                >
                  {TIMEZONES.map((zone) => (
                    <option key={zone}>{zone}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="currency">
                  Currency
                </label>
                <select
                  id="currency"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.currency}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, currency: event.target.value })
                  }
                >
                  {CURRENCIES.map((currency) => (
                    <option key={currency}>{currency}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="language">
                  Customer language
                </label>
                <select
                  id="language"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.language}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, language: event.target.value })
                  }
                >
                  {LANGUAGES.map((language) => (
                    <option key={language}>{language}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="closed-day">
                  Closed on
                </label>
                <select
                  id="closed-day"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.closedDay}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, closedDay: event.target.value })
                  }
                >
                  {CLOSED_DAYS.map((day) => (
                    <option key={day}>{day}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} htmlFor="opens-at">
                  Opens at
                </label>
                <input
                  id="opens-at"
                  type="time"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.opensAt}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, opensAt: event.target.value })
                  }
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="closes-at">
                  Closes at
                </label>
                <input
                  id="closes-at"
                  type="time"
                  className={`${inputClass} mt-1`}
                  value={draftProfile.closesAt}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftProfile({ ...draftProfile, closesAt: event.target.value })
                  }
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-nexora-900">
              Approval policy (UC-10)
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              The human gate itself is fixed: customer replies, priced
              proposals, campaigns and shared documents always wait in the{" "}
              <Link
                href="/approvals/"
                className="font-semibold text-nexora-700 underline underline-offset-2"
              >
                approval queue
              </Link>
              . What you tune here is how hard the platform pushes when a
              draft is waiting, and which decisions only the Owner may take.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="owner-discount">
                  Owner needed above discount %
                </label>
                <input
                  id="owner-discount"
                  type="number"
                  min={0}
                  max={50}
                  className={`${inputClass} mt-1`}
                  value={draftPolicy.ownerDiscountAbove}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftPolicy({
                      ...draftPolicy,
                      ownerDiscountAbove: Number(event.target.value),
                    })
                  }
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="remind-hours">
                  Remind approver after (hours)
                </label>
                <input
                  id="remind-hours"
                  type="number"
                  min={1}
                  max={72}
                  className={`${inputClass} mt-1`}
                  value={draftPolicy.remindAfterHours}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftPolicy({
                      ...draftPolicy,
                      remindAfterHours: Number(event.target.value),
                    })
                  }
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="escalate-hours">
                  Escalate to Owner after (hours)
                </label>
                <input
                  id="escalate-hours"
                  type="number"
                  min={2}
                  max={168}
                  className={`${inputClass} mt-1`}
                  value={draftPolicy.escalateAfterHours}
                  disabled={!canEdit}
                  onChange={(event) =>
                    setDraftPolicy({
                      ...draftPolicy,
                      escalateAfterHours: Number(event.target.value),
                    })
                  }
                />
              </div>
            </div>

            <h3 className="mt-6 text-sm font-semibold text-nexora-900">
              Notifications
            </h3>
            <div className="mt-2 space-y-2">
              {(
                [
                  ["approvalWaiting", "A draft is waiting for my approval"],
                  ["approvalDecided", "My draft was approved or rejected"],
                  ["channelHealth", "A channel connection needs attention"],
                  ["weeklySummary", "Weekly summary of agent work"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2.5 text-sm text-slate-700"
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-nexora-700"
                    checked={draftNotifications[key]}
                    disabled={!canEdit}
                    onChange={(event) =>
                      setDraftNotifications({
                        ...draftNotifications,
                        [key]: event.target.checked,
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-nexora-900">
              Checks before saving
            </h2>
            <ul className="mt-3 space-y-2.5">
              {checks.map((check) => (
                <li key={check.label} className="flex gap-2.5 text-sm">
                  <span
                    className={
                      check.ok
                        ? "mt-0.5 rounded-full bg-nexora-teal px-1.5 py-0.5 text-[10px] font-bold text-white"
                        : "mt-0.5 rounded-full bg-red-700 px-1.5 py-0.5 text-[10px] font-bold text-white"
                    }
                  >
                    {check.ok ? "OK" : "FIX"}
                  </span>
                  <span className="text-slate-600">
                    <strong className="text-slate-800">{check.label}.</strong>{" "}
                    {check.detail}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!canEdit || !dirty || !checksPass}
                onClick={saveWorkspace}
                className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Save workspace settings
              </button>
              <button
                type="button"
                disabled={!dirty}
                onClick={discardDraft}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                Discard changes
              </button>
              <span className="text-xs text-slate-500">
                {!canEdit
                  ? "Members cannot change these settings."
                  : dirty
                    ? checksPass
                      ? "Unsaved changes."
                      : "Fix the checks above, then save."
                    : "Everything saved."}
              </span>
            </div>
          </section>
        </div>
      )}

      {tab === "team" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-nexora-900">
                Team ({settings.members.length} members
                {settings.invites.length > 0 &&
                  `, ${settings.invites.length} invite${settings.invites.length === 1 ? "" : "s"} pending`}
                )
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {seatsUsed} of {plan.seats} {plan.name} seats used
              </p>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-nexora-teal"
                style={{ width: `${Math.min(100, (seatsUsed / plan.seats) * 100)}%` }}
              />
            </div>

            <input
              type="search"
              aria-label="Search the team"
              placeholder="Search name, email, role or department"
              className={`${inputClass} mt-4`}
              value={teamSearch}
              onChange={(event) => setTeamSearch(event.target.value)}
            />

            <ul className="mt-4 divide-y divide-slate-100">
              {shownMembers.map((person) => (
                <li
                  key={person.id}
                  className="flex flex-wrap items-center gap-3 py-3"
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: tenant.color }}
                  >
                    {initials(person.name)}
                  </span>
                  <span className="min-w-44 flex-1">
                    <span className="block text-sm font-semibold text-slate-800">
                      {person.name}
                      {person.name === "Husnain Sattar" && (
                        <span className="ml-2 rounded-full bg-nexora-50 px-2 py-0.5 text-[10px] font-bold text-nexora-800">
                          YOU
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {person.email} · {person.focus} · active {person.lastActive}
                      {person.approvalsCleared > 0 &&
                        ` · ${person.approvalsCleared} UC-10 decisions`}
                    </span>
                  </span>
                  <select
                    aria-label={`Role for ${person.name}`}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800 disabled:bg-slate-50 disabled:text-slate-500"
                    value={person.role}
                    disabled={!canEdit}
                    onChange={(event) =>
                      changeRole(person.id, event.target.value as TenantRole)
                    }
                  >
                    {ROLES.map((role) => (
                      <option key={role}>{role}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => removeMember(person.id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-red-50 hover:text-red-800 disabled:cursor-not-allowed disabled:text-slate-400"
                  >
                    Remove
                  </button>
                </li>
              ))}
              {shownMembers.length === 0 && (
                <li className="py-4 text-sm text-slate-500">
                  Nobody on the team matches that search.
                </li>
              )}
            </ul>

            {settings.invites.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold text-nexora-900">
                  Pending invites
                </h3>
                <ul className="mt-2 space-y-2">
                  {settings.invites.map((invite) => (
                    <li
                      key={invite.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600"
                    >
                      <span>
                        {invite.email} · {invite.role} · invited by{" "}
                        {invite.invitedBy}, {invite.sent.toLowerCase()}
                      </span>
                      <button
                        type="button"
                        disabled={!canEdit}
                        onClick={() => revokeInvite(invite.id)}
                        className="font-semibold text-nexora-700 hover:text-nexora-800 disabled:cursor-not-allowed disabled:text-slate-400"
                      >
                        Revoke
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <div className="mt-5 grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-[1fr_auto_auto]">
              <input
                type="email"
                aria-label="Invite email"
                placeholder="teammate@business.example"
                className={inputClass}
                value={inviteEmail}
                disabled={!canEdit}
                onChange={(event) => setInviteEmail(event.target.value)}
              />
              <select
                aria-label="Invite role"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 disabled:bg-slate-50"
                value={inviteRole}
                disabled={!canEdit}
                onChange={(event) =>
                  setInviteRole(event.target.value as TenantRole)
                }
              >
                {ROLES.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!canEdit}
                onClick={sendInvite}
                className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Send invite
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              {canEdit
                ? "Invites hold a seat until accepted or revoked. Demo only — no email is sent."
                : "Members cannot invite people or change roles."}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-nexora-900">
              What each role can do
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-120 text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs tracking-wide text-slate-500 uppercase">
                    <th className="py-2 pr-3 font-semibold">Action</th>
                    <th className="px-3 py-2 font-semibold">Owner</th>
                    <th className="px-3 py-2 font-semibold">Admin</th>
                    <th className="px-3 py-2 font-semibold">Member</th>
                  </tr>
                </thead>
                <tbody>
                  {PERMISSIONS.map((row) => (
                    <tr key={row.action} className="border-b border-slate-100">
                      <td className="py-2.5 pr-3 text-slate-700">
                        {row.action}
                        {row.note && (
                          <span className="block text-xs text-slate-500">
                            {row.note}
                          </span>
                        )}
                      </td>
                      {[row.owner, row.admin, row.member].map((allowed, index) => (
                        <td key={index} className="px-3 py-2.5">
                          <span
                            className={
                              allowed
                                ? "font-semibold text-nexora-teal-dark"
                                : "text-slate-400"
                            }
                          >
                            {allowed ? "Yes" : "No"}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {tab === "billing" && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-nexora-900">
                Current plan: {settings.billing.plan}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Billed {settings.billing.cycle.toLowerCase()} · renews{" "}
                {settings.billing.renewsOn} · {settings.billing.paymentMethod}
              </p>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {formatRs(
                settings.billing.cycle === "Annual" ? plan.annual : plan.monthly,
              )}{" "}
              per {settings.billing.cycle === "Annual" ? "year" : "month"} for{" "}
              {plan.seats} seats, {plan.agents} micro-agents, {plan.channels}{" "}
              channels and {plan.tasksPerMonth.toLocaleString("en-PK")} agent
              tasks a month. Usage against these limits is on the{" "}
              <Link
                href="/analytics/"
                className="font-semibold text-nexora-700 underline underline-offset-2"
              >
                Analytics page
              </Link>
              .
            </p>

            <div className="mt-4 flex items-center gap-2">
              {(["Monthly", "Annual"] as BillingCycle[]).map((cycle) => (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setCycleShown(cycle)}
                  className={
                    cycleShown === cycle
                      ? "rounded-lg bg-nexora-700 px-3.5 py-1.5 text-sm font-semibold text-white"
                      : "rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
                  }
                >
                  {cycle}
                  {cycle === "Annual" && " (2 months free)"}
                </button>
              ))}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {PLANS.map((option) => {
                const current = option.name === settings.billing.plan;
                const blocker = current
                  ? null
                  : planChangeBlocker(settings, tenant, option.name);
                return (
                  <article
                    key={option.name}
                    className={
                      current
                        ? "rounded-xl border-2 border-nexora-700 bg-nexora-50 p-4"
                        : "rounded-xl border border-slate-200 bg-white p-4"
                    }
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-nexora-900">
                        {option.name}
                      </h3>
                      {current && (
                        <span className="rounded-full bg-nexora-700 px-2 py-0.5 text-[10px] font-bold text-white">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-xl font-bold text-nexora-900">
                      {formatRs(
                        cycleShown === "Annual" ? option.annual : option.monthly,
                      )}
                      <span className="text-xs font-medium text-slate-500">
                        {" "}
                        / {cycleShown === "Annual" ? "year" : "month"}
                      </span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {option.blurb}
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-slate-600">
                      <li>{option.seats} team seats</li>
                      <li>{option.agents} micro-agents</li>
                      <li>{option.channels} channels</li>
                      <li>
                        {option.tasksPerMonth.toLocaleString("en-PK")} agent
                        tasks / month
                      </li>
                    </ul>
                    {!current && (
                      <button
                        type="button"
                        disabled={!canBill}
                        onClick={() => setPendingPlan(option.name)}
                        className="mt-4 w-full rounded-lg bg-nexora-700 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        Switch to {option.name}
                      </button>
                    )}
                    {blocker && (
                      <p className="mt-2 text-xs leading-relaxed text-red-800">
                        {blocker}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>

            {pendingPlan && (
              <div className="mt-4 rounded-lg border border-nexora-200 bg-nexora-50 px-4 py-3 text-sm text-nexora-900">
                <p>
                  Switch {tenant.name} to <strong>{pendingPlan}</strong>, billed{" "}
                  {cycleShown.toLowerCase()} at{" "}
                  {formatRs(
                    cycleShown === "Annual"
                      ? planInfo(pendingPlan).annual
                      : planInfo(pendingPlan).monthly,
                  )}
                  ? This is a demo, so no payment is taken and nothing is
                  charged.
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => applyPlan(pendingPlan)}
                    className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white hover:bg-nexora-800"
                  >
                    Yes, switch plan
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingPlan(null)}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Keep {settings.billing.plan}
                  </button>
                </div>
              </div>
            )}
            {!canBill && (
              <p className="mt-3 text-xs text-slate-500">
                Only the workspace Owner can change the plan. You are {myRole}{" "}
                here, so billing is read-only.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-nexora-900">
              Billing details
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
              <div>
                <label className={labelClass} htmlFor="billing-email">
                  Invoices go to
                </label>
                <input
                  id="billing-email"
                  type="email"
                  className={`${inputClass} mt-1`}
                  value={billingEmail}
                  disabled={!canBill}
                  onChange={(event) => setBillingEmail(event.target.value)}
                />
              </div>
              <button
                type="button"
                disabled={!canBill}
                onClick={saveBillingEmail}
                className="self-end rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Save billing email
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600">
              Payment method: {settings.billing.paymentMethod}. Card details
              are never stored in Nexora itself — the payment provider holds
              them, and this demo takes no payments at all.
            </p>

            <h3 className="mt-6 text-sm font-semibold text-nexora-900">
              Invoices
            </h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-120 text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs tracking-wide text-slate-500 uppercase">
                    <th className="py-2 pr-3 font-semibold">Invoice</th>
                    <th className="px-3 py-2 font-semibold">Issued</th>
                    <th className="px-3 py-2 font-semibold">For</th>
                    <th className="px-3 py-2 font-semibold">Amount</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {settings.invoices.map((invoice) => (
                    <tr key={invoice.id} className="border-b border-slate-100">
                      <td className="py-2.5 pr-3 font-mono text-xs text-slate-700">
                        {invoice.id}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {invoice.issued}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {invoice.description}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800">
                        {formatRs(invoice.amount)}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded-full bg-nexora-50 px-2 py-0.5 text-xs font-semibold text-nexora-teal-dark">
                          {invoice.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-nexora-900">
          Workspace data
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          This tenant is isolated: its settings, team and billing never mix
          with another workspace. Export a copy, or reset the demo settings
          for this workspace back to the seeded state.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportData}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-nexora-50"
          >
            Export settings (JSON)
          </button>
          <button
            type="button"
            disabled={!canEdit}
            onClick={resetDemo}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-red-50 hover:text-red-800 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            Reset demo settings
          </button>
        </div>

        <h3 className="mt-6 text-sm font-semibold text-nexora-900">
          Recent settings activity
        </h3>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
          {settings.log.map((entry) => (
            <li key={entry.id}>
              <span className="font-medium text-slate-500">{entry.when}:</span>{" "}
              {entry.text}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
