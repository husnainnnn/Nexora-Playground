// SuperAgent orchestrator model for the Nexora Agent Playground.
//
// In the real Nexora platform the SuperAgent is the orchestrator: every
// request that arrives (from a channel, a schedule, or a team member) is
// classified by intent and routed to one department micro-agent. Critical
// outbound actions then wait for a human in the approval queue (UC-10).
//
// This playground version mirrors that shape in the browser: a small
// keyword router over the seven micro-agents, plus seeded demo activity.
// No API keys, no external calls, no real business data.

export type Department = "Marketing" | "Sales" | "Operations";

export interface MicroAgent {
  /** Matches the names used in tenant.agents, e.g. "Lead". */
  name: string;
  department: Department;
  href: string;
  /** One line: what this agent is for. */
  job: string;
  /** Words that point a request at this agent. */
  keywords: string[];
  /** True when the agent's output goes out to customers and must pass UC-10. */
  needsApproval: boolean;
  /** What the agent hands back once routed a task. */
  output: string;
}

export const MICRO_AGENTS: MicroAgent[] = [
  {
    name: "Lead",
    department: "Marketing",
    href: "/marketing/leads/",
    job: "Finds and scores new leads, then ranks who to contact first.",
    keywords: ["lead", "leads", "prospect", "prospects", "score", "scoring", "find customers", "new customers", "enquiry list"],
    needsApproval: false,
    output: "a scored lead list, ranked by fit and recent activity",
  },
  {
    name: "Content",
    department: "Marketing",
    href: "/marketing/content/",
    job: "Drafts posts and copy in the business's brand voice.",
    keywords: ["post", "caption", "content", "write", "draft a post", "instagram post", "blog", "copy", "announce", "promotion post"],
    needsApproval: true,
    output: "a ready-to-review draft in the brand voice",
  },
  {
    name: "Campaign",
    department: "Marketing",
    href: "/marketing/campaigns/",
    job: "Plans campaigns and schedules them across channels.",
    keywords: ["campaign", "schedule", "advert", "ads", "launch", "offer blast", "seasonal", "sale campaign", "promote"],
    needsApproval: true,
    output: "a campaign plan with dates, channels and draft messages",
  },
  {
    name: "Proposal",
    department: "Sales",
    href: "/sales/proposals/",
    job: "Builds priced proposals and quotations for clients.",
    keywords: ["proposal", "quotation", "quote", "estimate", "pricing for", "bid", "tender", "send a price"],
    needsApproval: true,
    output: "a priced proposal document, ready for sign-off",
  },
  {
    name: "Inbox",
    department: "Sales",
    href: "/sales/inbox/",
    job: "Keeps WhatsApp, Instagram, Messenger and Email in one inbox, with reply drafts.",
    keywords: ["reply", "message", "inbox", "whatsapp", "customer asked", "respond", "chat", "dm", "email from", "follow up"],
    needsApproval: true,
    output: "a reply draft in the unified inbox, waiting for approval",
  },
  {
    name: "Meeting",
    department: "Operations",
    href: "/operations/meetings/",
    job: "Summarises meetings and pulls out action items with owners.",
    keywords: ["meeting", "summary", "summarise", "summarize", "action items", "minutes", "standup", "call notes", "transcript"],
    needsApproval: false,
    output: "a meeting summary with action items and owners",
  },
  {
    name: "Knowledge",
    department: "Operations",
    href: "/operations/knowledge/",
    job: "Answers questions from the business's own documents, with citations.",
    keywords: ["policy", "delivery time", "return", "warranty", "opening hours", "document", "what do we say", "faq", "price list", "how long"],
    needsApproval: false,
    output: "an answer grounded in the business's documents, with citations",
  },
];

export interface RoutingDecision {
  agent: MicroAgent;
  /** 0–100, how sure the router is. */
  confidence: number;
  /** Keyword hits that decided it, shown to the user. */
  matched: string[];
  /** Runner-up agent, when the request was ambiguous. */
  runnerUp: MicroAgent | null;
}

/**
 * Classify a free-text request and pick the micro-agent for it.
 * Longer keyword phrases count for more than single words, so
 * "draft a post about the sale campaign" lands on Content, not Campaign.
 */
export function routeRequest(text: string): RoutingDecision {
  const input = ` ${text.toLowerCase().replace(/\s+/g, " ").trim()} `;
  const scored = MICRO_AGENTS.map((agent) => {
    const matched = agent.keywords.filter((keyword) =>
      input.includes(keyword),
    );
    const score = matched.reduce(
      (total, keyword) => total + (keyword.includes(" ") ? 3 : 1),
      0,
    );
    return { agent, matched, score };
  }).sort((a, b) => b.score - a.score);

  const [best, second] = scored;
  if (best.score === 0) {
    // Nothing matched: the SuperAgent falls back to the Knowledge agent,
    // which is the safe default — it answers from documents and never
    // sends anything to a customer on its own.
    const knowledge = MICRO_AGENTS.find((agent) => agent.name === "Knowledge")!;
    return { agent: knowledge, confidence: 38, matched: [], runnerUp: null };
  }
  const confidence = Math.min(
    97,
    58 + best.score * 9 - (second.score > 0 ? second.score * 4 : 0),
  );
  return {
    agent: best.agent,
    confidence,
    matched: best.matched,
    runnerUp: second.score > 0 ? second.agent : null,
  };
}

export const ROUTING_EXAMPLES = [
  "A customer on WhatsApp is asking where their order is — reply to them",
  "Write an Instagram post announcing our weekend offer",
  "Score this week's new leads and tell me who to call first",
  "Prepare a quotation for a 40-seat office fit-out",
  "Summarise yesterday's team meeting and list the action items",
  "What does our policy say about returns after 14 days?",
  "Plan a seasonal campaign across WhatsApp and Instagram",
];

export type ActivityStatus = "Completed" | "Awaiting approval" | "Routed";

export interface ActivityItem {
  id: string;
  time: string;
  agent: string;
  department: Department;
  channel: string;
  summary: string;
  status: ActivityStatus;
}

// One seeded task per agent, per workspace flavour. The dashboard only
// shows rows for agents the active workspace has switched on, so switching
// tenant changes the feed — each tenant's activity is isolated.
const ACTIVITY_SEED: Record<string, ActivityItem[]> = {
  "cedar-and-co": [
    { id: "c1", time: "09:12", agent: "Inbox", department: "Sales", channel: "WhatsApp", summary: "Customer asked about delivery to DHA — reply drafted with the 3–5 day window.", status: "Awaiting approval" },
    { id: "c2", time: "08:47", agent: "Lead", department: "Marketing", channel: "Instagram", summary: "14 new leads scored from this week's enquiries; 3 marked hot.", status: "Completed" },
    { id: "c3", time: "08:20", agent: "Knowledge", department: "Operations", channel: "Email", summary: "Answered a warranty question from Returns & Warranty, with citation.", status: "Completed" },
    { id: "c4", time: "Yesterday", agent: "Content", department: "Marketing", channel: "Instagram", summary: "Drafted a post for the dining-set offer in the brand voice.", status: "Awaiting approval" },
    { id: "c5", time: "Yesterday", agent: "Proposal", department: "Sales", channel: "Email", summary: "Quotation built for a cafe fit-out: 12 tables, delivery included.", status: "Awaiting approval" },
  ],
  "bloom-dental": [
    { id: "b1", time: "09:05", agent: "Inbox", department: "Sales", channel: "WhatsApp", summary: "Patient asked to move Thursday's appointment — two slots offered in the draft.", status: "Awaiting approval" },
    { id: "b2", time: "08:31", agent: "Meeting", department: "Operations", channel: "Internal", summary: "Morning huddle summarised; 4 action items assigned.", status: "Completed" },
    { id: "b3", time: "Yesterday", agent: "Knowledge", department: "Operations", channel: "Email", summary: "Answered a teeth-whitening aftercare question from the clinic guide.", status: "Completed" },
  ],
  "atlas-fitness": [
    { id: "a1", time: "09:18", agent: "Campaign", department: "Marketing", channel: "Instagram", summary: "January joining-offer campaign planned across Instagram and WhatsApp.", status: "Awaiting approval" },
    { id: "a2", time: "08:52", agent: "Lead", department: "Marketing", channel: "Messenger", summary: "22 trial-pass leads scored; follow-up list ranked.", status: "Completed" },
    { id: "a3", time: "08:15", agent: "Inbox", department: "Sales", channel: "WhatsApp", summary: "Member asked about freezing a membership — reply drafted.", status: "Awaiting approval" },
    { id: "a4", time: "Yesterday", agent: "Content", department: "Marketing", channel: "Instagram", summary: "Drafted three class-spotlight posts for the week.", status: "Completed" },
    { id: "a5", time: "Yesterday", agent: "Meeting", department: "Operations", channel: "Internal", summary: "Trainers' meeting summarised; timetable changes noted.", status: "Completed" },
    { id: "a6", time: "Yesterday", agent: "Knowledge", department: "Operations", channel: "Email", summary: "Answered a question on guest passes from the member handbook.", status: "Completed" },
  ],
};

export function seedActivity(tenantId: string, enabledAgents: string[]): ActivityItem[] {
  const rows = ACTIVITY_SEED[tenantId] ?? [
    {
      id: "new-1",
      time: "Just now",
      agent: "Knowledge",
      department: "Operations" as Department,
      channel: "Email",
      summary: "Workspace created. The Knowledge agent is on; add documents to teach it your policies.",
      status: "Completed" as ActivityStatus,
    },
  ];
  return rows.filter((row) => enabledAgents.includes(row.agent));
}
