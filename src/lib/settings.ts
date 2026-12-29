// Settings, team and billing model for the Nexora Agent Playground
// (Day 14).
//
// In the real Nexora platform each tenant workspace is isolated: its
// own profile, team with Owner / Admin / Member roles, approval policy
// and plan. Roles decide who may change what — Members use the agents
// and clear UC-10 approvals assigned to them, Admins also manage the
// team, channels and workspace settings, and only the Owner touches
// billing or deletes the workspace. UC-10 itself is not a setting:
// critical outbound actions always wait for a human. This playground
// version mirrors that in the browser on seeded demo data. No API
// keys, no real business data, and every email below is a fictional
// .example address.

import type { Tenant, TenantRole } from "@/lib/tenants";

export type { TenantRole };

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TenantRole;
  /** Department the person mostly works in. */
  focus: string;
  lastActive: string;
  /** UC-10 decisions this person has cleared (demo figure). */
  approvalsCleared: number;
}

export interface Invite {
  id: string;
  email: string;
  role: TenantRole;
  invitedBy: string;
  sent: string;
}

export interface WorkspaceProfile {
  displayName: string;
  industry: string;
  timezone: string;
  currency: string;
  language: string;
  opensAt: string;
  closesAt: string;
  /** Day the business is closed, or "Open every day". */
  closedDay: string;
}

export interface ApprovalPolicy {
  /** Discounts above this percent need the Owner, not just an Admin. */
  ownerDiscountAbove: number;
  /** Nudge the approver after this many hours waiting. */
  remindAfterHours: number;
  /** Escalate to the Owner if still waiting after this many hours. */
  escalateAfterHours: number;
}

export interface NotificationPrefs {
  approvalWaiting: boolean;
  approvalDecided: boolean;
  channelHealth: boolean;
  weeklySummary: boolean;
}

export type BillingCycle = "Monthly" | "Annual";
export type PlanName = "Starter" | "Growth" | "Scale";

export interface BillingState {
  plan: PlanName;
  cycle: BillingCycle;
  billingEmail: string;
  renewsOn: string;
  paymentMethod: string;
}

export interface Invoice {
  id: string;
  issued: string;
  description: string;
  amount: number;
  status: "Paid" | "Due";
}

export interface SettingsLogEntry {
  id: string;
  when: string;
  text: string;
}

export interface WorkspaceSettings {
  profile: WorkspaceProfile;
  policy: ApprovalPolicy;
  notifications: NotificationPrefs;
  members: TeamMember[];
  invites: Invite[];
  billing: BillingState;
  invoices: Invoice[];
  log: SettingsLogEntry[];
}

export interface PlanInfo {
  name: PlanName;
  monthly: number;
  /** Annual price: ten months, so two months free. */
  annual: number;
  seats: number;
  agents: number;
  channels: number;
  tasksPerMonth: number;
  blurb: string;
}

// Plan limits match the usage figures on the Analytics page.
export const PLANS: PlanInfo[] = [
  {
    name: "Starter",
    monthly: 4999,
    annual: 49990,
    seats: 5,
    agents: 3,
    channels: 2,
    tasksPerMonth: 300,
    blurb: "For a business getting its first agents running.",
  },
  {
    name: "Growth",
    monthly: 11999,
    annual: 119990,
    seats: 10,
    agents: 5,
    channels: 4,
    tasksPerMonth: 1000,
    blurb: "More departments on agents, every channel connected.",
  },
  {
    name: "Scale",
    monthly: 24999,
    annual: 249990,
    seats: 25,
    agents: 7,
    channels: 4,
    tasksPerMonth: 2500,
    blurb: "All seven micro-agents and room for a bigger team.",
  },
];

export function planInfo(name: PlanName): PlanInfo {
  return PLANS.find((plan) => plan.name === name) ?? PLANS[0];
}

export interface PermissionRow {
  action: string;
  owner: boolean;
  admin: boolean;
  member: boolean;
  note?: string;
}

export const PERMISSIONS: PermissionRow[] = [
  { action: "Use agents and draft actions", owner: true, admin: true, member: true },
  {
    action: "Approve UC-10 requests assigned to them",
    owner: true,
    admin: true,
    member: true,
    note: "Anyone can be an approver; nobody approves their own draft.",
  },
  { action: "Connect, pause or disconnect channels", owner: true, admin: true, member: false },
  { action: "Invite people and change roles", owner: true, admin: true, member: false },
  { action: "Change workspace settings and approval policy", owner: true, admin: true, member: false },
  { action: "Change plan, cycle or payment method", owner: true, admin: false, member: false },
  { action: "Delete the workspace", owner: true, admin: false, member: false },
];

export function canEditSettings(role: TenantRole): boolean {
  return role === "Owner" || role === "Admin";
}

export function canManageBilling(role: TenantRole): boolean {
  return role === "Owner";
}

function member(
  id: string,
  name: string,
  email: string,
  role: TenantRole,
  focus: string,
  lastActive: string,
  approvalsCleared: number,
): TeamMember {
  return { id, name, email, role, focus, lastActive, approvalsCleared };
}

// Husnain Sattar is the main demo user and always listed first, with
// the role the workspace switcher shows for him. The rest of each team
// is fictional, sized to the member count on the tenant.
const TEAMS: Record<string, TeamMember[]> = {
  "cedar-and-co": [
    member("cedar-husnain", "Husnain Sattar", "husnain@cedarandco.example", "Owner", "All departments", "Now", 96),
    member("cedar-rana", "Rana Umer Hassan", "rana@cedarandco.example", "Admin", "Sales", "2 hours ago", 61),
    member("cedar-moeed", "Abdul Moeed", "moeed@cedarandco.example", "Admin", "Marketing", "Yesterday", 45),
    member("cedar-farhan", "Farhan Iqbal", "farhan@cedarandco.example", "Member", "Sales", "3 hours ago", 0),
    member("cedar-sana", "Sana Tariq", "sana@cedarandco.example", "Member", "Marketing", "Yesterday", 0),
    member("cedar-bilal", "Bilal Ahmed", "bilal@cedarandco.example", "Member", "Operations", "Monday", 0),
  ],
  "bloom-dental": [
    member("bloom-husnain", "Husnain Sattar", "husnain@bloomdental.example", "Admin", "Operations", "Now", 52),
    member("bloom-rana", "Rana Umer Hassan", "rana@bloomdental.example", "Owner", "All departments", "1 hour ago", 27),
    member("bloom-moeed", "Abdul Moeed", "moeed@bloomdental.example", "Member", "Front desk", "Yesterday", 15),
    member("bloom-hira", "Hira Shahid", "hira@bloomdental.example", "Member", "Front desk", "4 hours ago", 0),
  ],
  "atlas-fitness": [
    member("atlas-husnain", "Husnain Sattar", "husnain@atlasfitness.example", "Member", "Marketing", "Now", 121),
    member("atlas-rana", "Rana Umer Hassan", "rana@atlasfitness.example", "Owner", "All departments", "30 minutes ago", 88),
    member("atlas-moeed", "Abdul Moeed", "moeed@atlasfitness.example", "Admin", "Operations", "2 hours ago", 66),
    member("atlas-ali", "Ali Raza", "ali@atlasfitness.example", "Admin", "Sales", "Yesterday", 0),
    member("atlas-zainab", "Zainab Khalid", "zainab@atlasfitness.example", "Member", "Front desk", "1 hour ago", 0),
    member("atlas-omar", "Omar Farooq", "omar@atlasfitness.example", "Member", "Coaching", "3 hours ago", 0),
    member("atlas-maryam", "Maryam Aslam", "maryam@atlasfitness.example", "Member", "Marketing", "Yesterday", 0),
    member("atlas-hamza", "Hamza Sheikh", "hamza@atlasfitness.example", "Member", "Coaching", "Monday", 0),
    member("atlas-noor", "Noor Fatima", "noor@atlasfitness.example", "Member", "Front desk", "Yesterday", 0),
    member("atlas-usman", "Usman Ghani", "usman@atlasfitness.example", "Member", "Operations", "Tuesday", 0),
    member("atlas-ayesha", "Ayesha Malik", "ayesha@atlasfitness.example", "Member", "Sales", "Yesterday", 0),
    member("atlas-danish", "Danish Ali", "danish@atlasfitness.example", "Member", "Coaching", "Last week", 0),
  ],
};

const PROFILES: Record<string, Partial<WorkspaceProfile>> = {
  "cedar-and-co": { opensAt: "10:00", closesAt: "20:00", closedDay: "Sunday" },
  "bloom-dental": { opensAt: "09:00", closesAt: "20:00", closedDay: "Sunday" },
  "atlas-fitness": { opensAt: "05:00", closesAt: "23:00", closedDay: "Open every day" },
};

const BILLING: Record<string, Partial<BillingState>> = {
  "cedar-and-co": {
    billingEmail: "accounts@cedarandco.example",
    renewsOn: "12 Jan 2027",
    paymentMethod: "Bank transfer",
  },
  "bloom-dental": {
    billingEmail: "accounts@bloomdental.example",
    renewsOn: "5 Jan 2027",
    paymentMethod: "Card on file (demo)",
  },
  "atlas-fitness": {
    billingEmail: "accounts@atlasfitness.example",
    renewsOn: "20 Jan 2027",
    paymentMethod: "Bank transfer",
  },
};

function seedInvoices(plan: PlanName, prefix: string): Invoice[] {
  const amount = planInfo(plan).monthly;
  return [
    { id: `${prefix}-2026-12`, issued: "Dec 2026", description: `${plan} plan, monthly`, amount, status: "Paid" },
    { id: `${prefix}-2026-11`, issued: "Nov 2026", description: `${plan} plan, monthly`, amount, status: "Paid" },
    { id: `${prefix}-2026-10`, issued: "Oct 2026", description: `${plan} plan, monthly`, amount, status: "Paid" },
  ];
}

export function seedSettings(tenant: Tenant): WorkspaceSettings {
  const known = TEAMS[tenant.id];
  const members = known
    ? known.map((person) => ({ ...person }))
    : [
        member(
          `${tenant.id}-husnain`,
          "Husnain Sattar",
          `husnain@${tenant.slug}.example`,
          "Owner",
          "All departments",
          "Now",
          13,
        ),
      ];
  const plan = tenant.plan as PlanName;
  return {
    profile: {
      displayName: tenant.name,
      industry: tenant.industry,
      timezone: "Asia/Karachi",
      currency: "PKR (Rs)",
      language: "English",
      opensAt: "09:00",
      closesAt: "18:00",
      closedDay: "Sunday",
      ...PROFILES[tenant.id],
    },
    policy: { ownerDiscountAbove: 10, remindAfterHours: 4, escalateAfterHours: 24 },
    notifications: {
      approvalWaiting: true,
      approvalDecided: true,
      channelHealth: true,
      weeklySummary: false,
    },
    members,
    invites: known
      ? [
          {
            id: `${tenant.id}-invite-1`,
            email: `new.joiner@${tenant.slug}.example`,
            role: "Member" as TenantRole,
            invitedBy: "Husnain Sattar",
            sent: "Yesterday",
          },
        ]
      : [],
    billing: {
      plan,
      cycle: "Monthly",
      billingEmail: `accounts@${tenant.slug}.example`,
      renewsOn: "14 Jan 2027",
      paymentMethod: "Card on file (demo)",
      ...BILLING[tenant.id],
    },
    invoices: seedInvoices(plan, `NX-${tenant.slug.slice(0, 3).toUpperCase()}`),
    log: [
      {
        id: `${tenant.id}-log-seed`,
        when: "Earlier",
        text: "Workspace created and demo team seeded.",
      },
    ],
  };
}

export interface SettingCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export function profileChecks(profile: WorkspaceProfile): SettingCheck[] {
  const hoursOk =
    /^\d{2}:\d{2}$/.test(profile.opensAt) &&
    /^\d{2}:\d{2}$/.test(profile.closesAt) &&
    profile.opensAt < profile.closesAt;
  return [
    {
      label: "Business name set",
      ok: profile.displayName.trim().length >= 2,
      detail:
        profile.displayName.trim().length >= 2
          ? "Agents introduce the business by this name."
          : "Agents need a name to introduce the business with.",
    },
    {
      label: "Working hours make sense",
      ok: hoursOk,
      detail: hoursOk
        ? `Open ${profile.opensAt} to ${profile.closesAt}; agents quote these hours and hold non-urgent sends outside them.`
        : "Opening time must be before closing time.",
    },
    {
      label: "Timezone set",
      ok: profile.timezone.trim().length > 0,
      detail: `${profile.timezone} — campaign send times and reminders use it.`,
    },
  ];
}

export function policyChecks(policy: ApprovalPolicy): SettingCheck[] {
  return [
    {
      label: "UC-10 stays on",
      ok: true,
      detail:
        "Customer replies, priced proposals, campaigns and shared documents always wait for a human. This cannot be switched off.",
    },
    {
      label: "Reminder before escalation",
      ok: policy.remindAfterHours < policy.escalateAfterHours,
      detail:
        policy.remindAfterHours < policy.escalateAfterHours
          ? `Nudge after ${policy.remindAfterHours}h, escalate to the Owner after ${policy.escalateAfterHours}h.`
          : "The reminder must come before the escalation, or nobody gets nudged first.",
    },
    {
      label: "Big discounts need the Owner",
      ok: policy.ownerDiscountAbove >= 0 && policy.ownerDiscountAbove <= 50,
      detail: `Proposal discounts above ${policy.ownerDiscountAbove}% wait for the Owner specifically.`,
    },
  ];
}

/** Why a plan change is blocked, or null when it can go ahead. */
export function planChangeBlocker(
  settings: WorkspaceSettings,
  tenant: Tenant,
  target: PlanName,
): string | null {
  const info = planInfo(target);
  const seats = settings.members.length + settings.invites.length;
  if (seats > info.seats) {
    return `${target} includes ${info.seats} seats and this workspace uses ${seats} (members plus pending invites). Remove people or revoke invites first.`;
  }
  if (tenant.agents.length > info.agents) {
    return `${target} includes ${info.agents} micro-agents and this workspace runs ${tenant.agents.length} (${tenant.agents.join(", ")}). Switch agents off before downgrading.`;
  }
  if (tenant.channels.length > info.channels) {
    return `${target} includes ${info.channels} channels and this workspace has ${tenant.channels.length} connected. Disconnect a channel first.`;
  }
  return null;
}

export function formatRs(amount: number): string {
  return `Rs ${amount.toLocaleString("en-PK")}`;
}

export const TIMEZONES = [
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Europe/London",
  "America/New_York",
];

export const LANGUAGES = ["English", "Urdu", "Roman Urdu", "English and Urdu"];
export const CURRENCIES = ["PKR (Rs)", "USD ($)", "GBP (£)", "AED (د.إ)"];
export const CLOSED_DAYS = [
  "Open every day",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
