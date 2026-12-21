// Campaign agent model for the Nexora Agent Playground (Day 6).
//
// In the real Nexora platform the Marketing Campaign agent turns a goal
// into a short multi-channel plan: which audience, which channels, and
// what goes out on which day. Sending is a critical outbound action, so
// a campaign still passes the UC-10 human approval gate before the
// first message is scheduled.
//
// This playground version mirrors that shape in the browser: seeded
// campaigns per workspace, a planner that lays out touchpoints across
// the connected channels, plan checks, and an upcoming-touches list.
// No API keys, no external calls, no real data.

import type { ContentChannel } from "@/lib/content";

export type CampaignChannel = ContentChannel;
export type CampaignStatus =
  | "Draft"
  | "Waiting approval"
  | "Scheduled"
  | "Paused";
export type CampaignGoal =
  | "Get enquiries"
  | "Fill bookings"
  | "Bring back old customers"
  | "Announce something new";

export const CAMPAIGN_CHANNELS: CampaignChannel[] = [
  "Instagram",
  "WhatsApp",
  "Messenger",
  "Email",
];

export const CAMPAIGN_GOALS: CampaignGoal[] = [
  "Get enquiries",
  "Fill bookings",
  "Bring back old customers",
  "Announce something new",
];

export const CAMPAIGN_DURATIONS = [3, 5, 7, 14] as const;

/** When each channel tends to get read, used for the schedule times. */
export const CHANNEL_TIME: Record<CampaignChannel, string> = {
  Instagram: "19:00",
  WhatsApp: "11:00",
  Messenger: "18:30",
  Email: "09:30",
};

const CHANNEL_FORMAT: Record<CampaignChannel, string> = {
  Instagram: "Caption and photo, written by the Content agent in brand voice.",
  WhatsApp: "Short message to customers who opted in. One clear reply action.",
  Messenger: "Conversational message; replies land in the Sales inbox.",
  Email: "Subject line first, then the offer and one booking link.",
};

export interface CampaignStep {
  /** Days after the campaign starts (0 = launch day). */
  offset: number;
  time: string;
  channel: CampaignChannel;
  title: string;
  detail: string;
}

export interface Campaign {
  id: string;
  name: string;
  goal: CampaignGoal;
  audience: string;
  channels: CampaignChannel[];
  /** Days from today until launch; 0 means it starts today. */
  startsInDays: number;
  durationDays: number;
  status: CampaignStatus;
  owner: string;
  /** Demo estimate of people the plan can reach. */
  reach: number;
  steps: CampaignStep[];
  /** True for campaigns the visitor planned and saved in this browser. */
  mine?: boolean;
}

export interface Audience {
  label: string;
  size: number;
  note: string;
}

export function audiences(tenantId: string): Audience[] {
  if (tenantId === "cedar-and-co") {
    return [
      { label: "Past customers", size: 840, note: "Bought in the last two years" },
      { label: "Showroom enquiries", size: 320, note: "Asked for a price, not yet ordered" },
      { label: "Hotels and cafés", size: 95, note: "Businesses fitting out a space" },
    ];
  }
  if (tenantId === "atlas-fitness") {
    return [
      { label: "Current members", size: 620, note: "Active memberships this month" },
      { label: "Lapsed members", size: 410, note: "Stopped coming in the last six months" },
      { label: "Trial sign-ups", size: 180, note: "Took a free session, not yet joined" },
    ];
  }
  if (tenantId === "bloom-dental") {
    return [
      { label: "Patients due a check-up", size: 260, note: "Six months since the last visit" },
      { label: "Families on the plan", size: 140, note: "Households with a family plan" },
      { label: "New enquiries", size: 75, note: "Asked about treatment, not yet booked" },
    ];
  }
  return [
    { label: "Past customers", size: 300, note: "Bought from you before" },
    { label: "Recent enquiries", size: 120, note: "Asked, not yet bought" },
  ];
}

export function campaignIdeas(tenantId: string): string[] {
  if (tenantId === "cedar-and-co") {
    return [
      "Walnut dining table launch week",
      "Wardrobes made to measure",
      "Café and hotel fit-out orders",
    ];
  }
  if (tenantId === "atlas-fitness") {
    return [
      "January joining offer",
      "Bring-a-friend week",
      "Restart after a break",
    ];
  }
  if (tenantId === "bloom-dental") {
    return ["Six-month check-up round", "Family dental plan intro"];
  }
  return ["Welcome offer", "This month's special"];
}

// Seeded campaigns, one list per workspace. Husnain Sattar is the main
// demo user and owns the first campaigns; the other owners come after
// him. All names, audiences and numbers are fictional demo data.

function step(
  offset: number,
  channel: CampaignChannel,
  title: string,
  detail: string,
): CampaignStep {
  return { offset, time: CHANNEL_TIME[channel], channel, title, detail };
}

const ATLAS_CAMPAIGNS: Campaign[] = [
  {
    id: "atlas-campaign-1",
    name: "January joining offer",
    goal: "Fill bookings",
    audience: "Trial sign-ups",
    channels: ["Instagram", "WhatsApp"],
    startsInDays: 2,
    durationDays: 7,
    status: "Waiting approval",
    owner: "Husnain Sattar",
    reach: 150,
    steps: [
      step(0, "Instagram", "Launch: January joining offer", "Announce the offer and the first-session-free trial."),
      step(2, "WhatsApp", "Detail: what the first week looks like", "Short message to trial sign-ups who have not joined yet."),
      step(4, "Instagram", "Reminder: class times this week", "Show the 6 AM and evening batches filling up."),
      step(6, "WhatsApp", "Last call before the offer ends", "One reply books the trial session."),
      step(7, "WhatsApp", "Follow-up: did you get a spot?", "Ask anyone who replied but did not book."),
    ],
  },
  {
    id: "atlas-campaign-2",
    name: "Bring-a-friend week",
    goal: "Get enquiries",
    audience: "Current members",
    channels: ["WhatsApp", "Messenger", "Instagram"],
    startsInDays: 0,
    durationDays: 5,
    status: "Scheduled",
    owner: "Husnain Sattar",
    reach: 540,
    steps: [
      step(0, "WhatsApp", "Launch: bring a friend free this week", "Members reply with a friend's name to save a spot."),
      step(1, "Instagram", "Detail: which classes are open to guests", "Caption lists the classes and times."),
      step(3, "Messenger", "Reminder: two guest spots left per class", "Conversational nudge; replies go to the Sales inbox."),
      step(5, "WhatsApp", "Follow-up: invite your guest to join", "Thank members and offer guests a trial week."),
    ],
  },
  {
    id: "atlas-campaign-3",
    name: "Restart after a break",
    goal: "Bring back old customers",
    audience: "Lapsed members",
    channels: ["Email", "WhatsApp"],
    startsInDays: 9,
    durationDays: 14,
    status: "Draft",
    owner: "Abdul Moeed",
    reach: 330,
    steps: [
      step(0, "Email", "Launch: start lighter than you think", "A calm restart plan, no guilt trips."),
      step(5, "WhatsApp", "Detail: two sessions this week is enough", "Short message with a booking reply action."),
      step(13, "Email", "Last call: restart month ends soon", "Offer a coach check-in before the first session."),
    ],
  },
];

const CEDAR_CAMPAIGNS: Campaign[] = [
  {
    id: "cedar-campaign-1",
    name: "Walnut dining table launch week",
    goal: "Announce something new",
    audience: "Past customers",
    channels: ["Instagram", "Email"],
    startsInDays: 3,
    durationDays: 7,
    status: "Waiting approval",
    owner: "Husnain Sattar",
    reach: 690,
    steps: [
      step(0, "Instagram", "Launch: walnut dining table in store", "Photo of the table set for six, seats and finishes noted."),
      step(2, "Email", "Detail: sizes, finishes and lead time", "Price list attached for past customers."),
      step(6, "Instagram", "Last call: launch week ends Sunday", "Invite people in to sit at it before deciding."),
    ],
  },
  {
    id: "cedar-campaign-2",
    name: "Café and hotel fit-out orders",
    goal: "Get enquiries",
    audience: "Hotels and cafés",
    channels: ["WhatsApp", "Email"],
    startsInDays: 1,
    durationDays: 14,
    status: "Scheduled",
    owner: "Husnain Sattar",
    reach: 80,
    steps: [
      step(0, "WhatsApp", "Launch: made-to-order fit-out furniture", "Short intro to businesses fitting out a space."),
      step(5, "Email", "Detail: recent café fit-out, with photos", "Case note and the trade price list."),
      step(13, "WhatsApp", "Follow-up: want a quote for your space?", "One reply starts the conversation."),
    ],
  },
  {
    id: "cedar-campaign-3",
    name: "Wardrobes made to measure",
    goal: "Get enquiries",
    audience: "Showroom enquiries",
    channels: ["Instagram", "WhatsApp"],
    startsInDays: 12,
    durationDays: 5,
    status: "Draft",
    owner: "Rana Umer Hassan",
    reach: 260,
    steps: [
      step(0, "Instagram", "Launch: wardrobes built to your wall", "Before-and-after photos from the workshop."),
      step(4, "WhatsApp", "Last call: measuring slots this week", "Reply to book a home measurement."),
    ],
  },
];

const BLOOM_CAMPAIGNS: Campaign[] = [
  {
    id: "bloom-campaign-1",
    name: "Six-month check-up round",
    goal: "Fill bookings",
    audience: "Patients due a check-up",
    channels: ["WhatsApp", "Email"],
    startsInDays: 4,
    durationDays: 7,
    status: "Draft",
    owner: "Husnain Sattar",
    reach: 220,
    steps: [
      step(0, "WhatsApp", "Launch: gentle check-up reminder", "Cost agreed before treatment, no surprises."),
      step(4, "Email", "Reminder: morning slots this week", "Explain what the check-up covers, simply."),
    ],
  },
  {
    id: "bloom-campaign-2",
    name: "Family dental plan intro",
    goal: "Announce something new",
    audience: "Families on the plan",
    channels: ["Email"],
    startsInDays: 8,
    durationDays: 5,
    status: "Waiting approval",
    owner: "Husnain Sattar",
    reach: 120,
    steps: [
      step(0, "Email", "Launch: one plan for the whole family", "What is covered, in plain words."),
      step(4, "Email", "Last call: enrol before the new term", "Reply to add children to the plan."),
    ],
  },
];

const GENERIC_CAMPAIGNS: Campaign[] = [
  {
    id: "generic-campaign-1",
    name: "Welcome offer",
    goal: "Get enquiries",
    audience: "Past customers",
    channels: ["Instagram", "WhatsApp"],
    startsInDays: 2,
    durationDays: 5,
    status: "Draft",
    owner: "Husnain Sattar",
    reach: 240,
    steps: [
      step(0, "Instagram", "Launch: welcome offer", "Announce the offer and how to claim it."),
      step(4, "WhatsApp", "Last call before it ends", "One reply claims the offer."),
    ],
  },
];

export function seedCampaigns(tenantId: string): Campaign[] {
  if (tenantId === "atlas-fitness") return ATLAS_CAMPAIGNS;
  if (tenantId === "cedar-and-co") return CEDAR_CAMPAIGNS;
  if (tenantId === "bloom-dental") return BLOOM_CAMPAIGNS;
  return GENERIC_CAMPAIGNS;
}

export interface PlanInput {
  name: string;
  goal: CampaignGoal;
  audience: Audience;
  channels: CampaignChannel[];
  durationDays: number;
}

export interface CampaignPlan {
  steps: CampaignStep[];
  reach: number;
}

const OFFSETS: Record<number, number[]> = {
  3: [0, 1, 2],
  5: [0, 1, 3, 4],
  7: [0, 2, 4, 6],
  14: [0, 2, 5, 9, 13],
};

function stepTitle(kind: string, name: string, goal: CampaignGoal): string {
  const subject = name.trim();
  switch (kind) {
    case "Launch":
      return goal === "Bring back old customers"
        ? `Launch: ${subject} — a gentle way back`
        : `Launch: ${subject}`;
    case "Detail":
      return `Detail: what ${subject} includes`;
    case "Reminder":
      return goal === "Fill bookings"
        ? "Reminder: slots are filling this week"
        : `Reminder: ${subject} is still on`;
    case "Last call":
      return `Last call: ${subject} ends soon`;
    default:
      return "Follow-up: still thinking it over?";
  }
}

/**
 * Lays out a campaign: touchpoints spread over the chosen duration,
 * rotating through the chosen channels, each at the time that channel
 * tends to get read, plus a follow-up the day after it ends.
 */
export function planCampaign(input: PlanInput): CampaignPlan {
  const offsets = OFFSETS[input.durationDays] ?? OFFSETS[7];
  const kinds = offsets.map((_, index) => {
    if (index === 0) return "Launch";
    if (index === offsets.length - 1) return "Last call";
    return index % 2 === 1 ? "Detail" : "Reminder";
  });
  const steps = offsets.map((offset, index) => {
    const channel = input.channels[index % input.channels.length];
    return step(
      offset,
      channel,
      stepTitle(kinds[index], input.name, input.goal),
      `${CHANNEL_FORMAT[channel]} Audience: ${input.audience.label.toLowerCase()}.`,
    );
  });
  // Follow-up the day after the campaign ends, on the most personal
  // channel chosen — replies there are easiest to answer.
  const followUpChannel =
    input.channels.find((channel) => channel === "WhatsApp") ??
    input.channels.find((channel) => channel === "Messenger") ??
    input.channels[0];
  steps.push(
    step(
      input.durationDays,
      followUpChannel,
      stepTitle("Follow-up", input.name, input.goal),
      "Ask anyone who replied but did not act. Replies land in the Sales inbox.",
    ),
  );
  // Demo reach estimate: more channels cover more of the audience, but
  // never more than the audience itself.
  const coverage = Math.min(0.95, 0.55 + 0.15 * input.channels.length);
  const reach = Math.round((input.audience.size * coverage) / 10) * 10;
  return { steps, reach };
}

export interface PlanCheck {
  label: string;
  ok: boolean;
  note: string;
}

/** The checks the agent runs before a plan can go for approval. */
export function checkPlan(
  plan: CampaignPlan,
  channels: CampaignChannel[],
  connectedChannels: string[],
  durationDays: number,
): PlanCheck[] {
  const disconnected = channels.filter(
    (channel) => !connectedChannels.includes(channel),
  );
  const gaps = plan.steps
    .slice(1)
    .map((current, index) => current.offset - plan.steps[index].offset);
  const tightest = gaps.length ? Math.min(...gaps) : durationDays;
  return [
    {
      label: "Channels connected",
      ok: disconnected.length === 0,
      note:
        disconnected.length === 0
          ? "Every channel in the plan is connected for this workspace"
          : `${disconnected.join(", ")} not connected — those touches stay drafts`,
    },
    {
      label: "Not too frequent",
      ok: tightest >= 1,
      note: `${plan.steps.length} touches over ${durationDays} days, closest gap ${tightest} day${tightest === 1 ? "" : "s"}`,
    },
    {
      label: "Follow-up included",
      ok: plan.steps.some((item) => item.offset === durationDays),
      note: "One follow-up the day after the campaign ends",
    },
    {
      label: "Human approval (UC-10)",
      ok: true,
      note: "Nothing is scheduled until a human approves the plan",
    },
  ];
}

export function startsLabel(startsInDays: number): string {
  if (startsInDays <= 0) return "Starts today";
  if (startsInDays === 1) return "Starts tomorrow";
  return `Starts in ${startsInDays} days`;
}
