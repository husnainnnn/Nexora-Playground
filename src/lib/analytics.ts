// Analytics model for the Nexora Agent Playground (Day 13).
//
// In the real Nexora platform every routed task, agent draft, UC-10
// decision and channel message is logged per tenant, so a business can
// see which agents earn their keep, where approvals slow things down,
// and how much of its plan it is using. This playground version mirrors
// that view in the browser: seeded demo figures per workspace, scaled
// by the selected date range. No API keys, no external calls, and no
// real business data — every number below is fictional.

import type { Department } from "@/lib/superagent";

export type RangeDays = 7 | 14 | 30;

/** How a 14-day seeded figure scales to the other ranges. */
export const RANGE_FACTOR: Record<RangeDays, number> = {
  7: 0.52,
  14: 1,
  30: 2.14,
};

export interface AgentStat {
  agent: string;
  department: Department;
  href: string;
  /** Tasks routed to this agent in the last 14 days (demo figure). */
  tasks: number;
  /** Share of tasks finished without a human having to redo them. */
  completedPct: number;
  /** Median minutes from routing to a ready draft. */
  medianMinutes: number;
  /** Drafts this agent sent to the UC-10 queue (0 = no approval needed). */
  approvalsSent: number;
  /** Share of its drafts approved exactly as drafted. */
  approvedAsDraftedPct: number;
  /** Rough staff time the agent saved over the period, in hours. */
  hoursSaved: number;
  /** Change in task volume vs the previous period, in percent. */
  trendPct: number;
}

export interface ChannelStat {
  channel: string;
  inbound: number;
  outbound: number;
  firstResponse: string;
}

export interface ApprovalStat {
  sent: number;
  approvedAsDrafted: number;
  approvedAfterEdit: number;
  rejected: number;
  stillWaiting: number;
  medianWait: string;
  /** Who clears the queue — Husnain Sattar first, as everywhere. */
  approvers: { name: string; decisions: number }[];
}

export interface UsageStat {
  plan: string;
  tasksUsed: number;
  tasksAllowance: number;
  seatsUsed: number;
  seatsAllowance: number;
  channelsUsed: number;
  channelsAllowance: number;
  knowledgeDocs: number;
  knowledgeChunks: number;
}

export interface TenantAnalytics {
  /** Tasks per day for the last 30 days, oldest first. */
  dailyTasks: number[];
  agents: AgentStat[];
  channels: ChannelStat[];
  approvals: ApprovalStat;
  usage: UsageStat;
}

const AGENT_META: Record<
  string,
  { department: Department; href: string }
> = {
  Lead: { department: "Marketing", href: "/marketing/leads/" },
  Content: { department: "Marketing", href: "/marketing/content/" },
  Campaign: { department: "Marketing", href: "/marketing/campaigns/" },
  Proposal: { department: "Sales", href: "/sales/proposals/" },
  Inbox: { department: "Sales", href: "/sales/inbox/" },
  Meeting: { department: "Operations", href: "/operations/meetings/" },
  Knowledge: { department: "Operations", href: "/operations/knowledge/" },
};

function agent(
  name: string,
  tasks: number,
  completedPct: number,
  medianMinutes: number,
  approvalsSent: number,
  approvedAsDraftedPct: number,
  hoursSaved: number,
  trendPct: number,
): AgentStat {
  return {
    agent: name,
    ...AGENT_META[name],
    tasks,
    completedPct,
    medianMinutes,
    approvalsSent,
    approvedAsDraftedPct,
    hoursSaved,
    trendPct,
  };
}

// Weekday-heavy pattern with a slow upward drift, shaped per workspace
// by its base volume. Deterministic on purpose: the same workspace
// always shows the same demo month.
function dailySeries(base: number, seed: number): number[] {
  const week = [0.45, 1.05, 1.15, 1.1, 1.2, 0.95, 0.55];
  return Array.from({ length: 30 }, (_, i) => {
    const drift = 1 + i * 0.008;
    const wobble = 1 + (((i * seed) % 7) - 3) * 0.045;
    return Math.max(1, Math.round(base * week[i % 7] * drift * wobble));
  });
}

const CEDAR: TenantAnalytics = {
  dailyTasks: dailySeries(26, 3),
  agents: [
    agent("Lead", 118, 94, 4, 0, 0, 11.5, 12),
    agent("Content", 64, 91, 9, 41, 68, 14.0, 8),
    agent("Campaign", 0, 0, 0, 0, 0, 0, 0),
    agent("Proposal", 47, 96, 12, 38, 74, 16.5, 18),
    agent("Inbox", 186, 89, 3, 132, 71, 19.0, 6),
    agent("Meeting", 0, 0, 0, 0, 0, 0, 0),
    agent("Knowledge", 142, 97, 1, 0, 0, 8.5, 21),
  ],
  channels: [
    { channel: "WhatsApp", inbound: 214, outbound: 168, firstResponse: "6 min" },
    { channel: "Instagram", inbound: 96, outbound: 71, firstResponse: "14 min" },
    { channel: "Email", inbound: 58, outbound: 64, firstResponse: "48 min" },
  ],
  approvals: {
    sent: 211,
    approvedAsDrafted: 149,
    approvedAfterEdit: 44,
    rejected: 9,
    stillWaiting: 9,
    medianWait: "22 min",
    approvers: [
      { name: "Husnain Sattar", decisions: 96 },
      { name: "Rana Umer Hassan", decisions: 61 },
      { name: "Abdul Moeed", decisions: 45 },
    ],
  },
  usage: {
    plan: "Growth",
    tasksUsed: 557,
    tasksAllowance: 1000,
    seatsUsed: 6,
    seatsAllowance: 10,
    channelsUsed: 3,
    channelsAllowance: 4,
    knowledgeDocs: 5,
    knowledgeChunks: 118,
  },
};

const BLOOM: TenantAnalytics = {
  dailyTasks: dailySeries(15, 5),
  agents: [
    agent("Lead", 0, 0, 0, 0, 0, 0, 0),
    agent("Content", 0, 0, 0, 0, 0, 0, 0),
    agent("Campaign", 0, 0, 0, 0, 0, 0, 0),
    agent("Proposal", 0, 0, 0, 0, 0, 0, 0),
    agent("Inbox", 124, 92, 4, 88, 76, 12.5, 9),
    agent("Meeting", 18, 100, 6, 11, 82, 7.0, 4),
    agent("Knowledge", 96, 95, 1, 0, 0, 6.0, 15),
  ],
  channels: [
    { channel: "WhatsApp", inbound: 141, outbound: 118, firstResponse: "9 min" },
    { channel: "Email", inbound: 44, outbound: 39, firstResponse: "1 h 5 min" },
  ],
  approvals: {
    sent: 99,
    approvedAsDrafted: 76,
    approvedAfterEdit: 15,
    rejected: 3,
    stillWaiting: 5,
    medianWait: "31 min",
    approvers: [
      { name: "Husnain Sattar", decisions: 52 },
      { name: "Rana Umer Hassan", decisions: 27 },
      { name: "Abdul Moeed", decisions: 15 },
    ],
  },
  usage: {
    plan: "Starter",
    tasksUsed: 238,
    tasksAllowance: 300,
    seatsUsed: 4,
    seatsAllowance: 5,
    channelsUsed: 2,
    channelsAllowance: 2,
    knowledgeDocs: 4,
    knowledgeChunks: 86,
  },
};

const ATLAS: TenantAnalytics = {
  dailyTasks: dailySeries(41, 4),
  agents: [
    agent("Lead", 203, 93, 4, 0, 0, 19.0, 16),
    agent("Content", 112, 90, 8, 74, 63, 23.5, 11),
    agent("Campaign", 26, 88, 21, 19, 58, 15.0, 24),
    agent("Proposal", 0, 0, 0, 0, 0, 0, 0),
    agent("Inbox", 264, 88, 3, 181, 69, 26.0, 7),
    agent("Meeting", 31, 97, 6, 18, 78, 11.5, 5),
    agent("Knowledge", 178, 96, 1, 0, 0, 10.5, 19),
  ],
  channels: [
    { channel: "WhatsApp", inbound: 318, outbound: 271, firstResponse: "5 min" },
    { channel: "Instagram", inbound: 176, outbound: 139, firstResponse: "11 min" },
    { channel: "Messenger", inbound: 88, outbound: 64, firstResponse: "17 min" },
    { channel: "Email", inbound: 52, outbound: 41, firstResponse: "52 min" },
  ],
  approvals: {
    sent: 292,
    approvedAsDrafted: 193,
    approvedAfterEdit: 68,
    rejected: 14,
    stillWaiting: 17,
    medianWait: "18 min",
    approvers: [
      { name: "Husnain Sattar", decisions: 121 },
      { name: "Rana Umer Hassan", decisions: 88 },
      { name: "Abdul Moeed", decisions: 66 },
    ],
  },
  usage: {
    plan: "Scale",
    tasksUsed: 814,
    tasksAllowance: 2500,
    seatsUsed: 12,
    seatsAllowance: 25,
    channelsUsed: 4,
    channelsAllowance: 4,
    knowledgeDocs: 5,
    knowledgeChunks: 142,
  },
};

// A workspace the visitor created themselves: a quiet first fortnight
// on the Starter plan, so the page still has something honest to show.
const GENERIC: TenantAnalytics = {
  dailyTasks: dailySeries(4, 6),
  agents: [
    agent("Lead", 0, 0, 0, 0, 0, 0, 0),
    agent("Content", 0, 0, 0, 0, 0, 0, 0),
    agent("Campaign", 0, 0, 0, 0, 0, 0, 0),
    agent("Proposal", 0, 0, 0, 0, 0, 0, 0),
    agent("Inbox", 23, 91, 5, 14, 71, 2.5, 0),
    agent("Meeting", 0, 0, 0, 0, 0, 0, 0),
    agent("Knowledge", 31, 94, 1, 0, 0, 2.0, 0),
  ],
  channels: [
    { channel: "Email", inbound: 19, outbound: 15, firstResponse: "38 min" },
  ],
  approvals: {
    sent: 14,
    approvedAsDrafted: 10,
    approvedAfterEdit: 3,
    rejected: 0,
    stillWaiting: 1,
    medianWait: "26 min",
    approvers: [{ name: "Husnain Sattar", decisions: 13 }],
  },
  usage: {
    plan: "Starter",
    tasksUsed: 54,
    tasksAllowance: 300,
    seatsUsed: 1,
    seatsAllowance: 5,
    channelsUsed: 1,
    channelsAllowance: 2,
    knowledgeDocs: 2,
    knowledgeChunks: 34,
  },
};

export function seedAnalytics(tenantId: string): TenantAnalytics {
  if (tenantId === "cedar-and-co") return CEDAR;
  if (tenantId === "bloom-dental") return BLOOM;
  if (tenantId === "atlas-fitness") return ATLAS;
  return GENERIC;
}

export function scale(value: number, range: RangeDays): number {
  return Math.round(value * RANGE_FACTOR[range]);
}

export function scaleHours(value: number, range: RangeDays): string {
  const scaled = value * RANGE_FACTOR[range];
  return scaled >= 10 ? scaled.toFixed(0) : scaled.toFixed(1);
}
