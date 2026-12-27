// Channels hub model for the Nexora Agent Playground (Day 12).
//
// Nexora agents work on the channels a business already uses: WhatsApp,
// Instagram, Messenger and Email. A channel is connected once per
// workspace; from then on every customer message on it lands in the
// unified inbox, the SuperAgent routes it to the right micro-agent, and
// the reply goes back out on the same channel — but only after UC-10
// approval. Disconnecting or pausing a channel stops that flow, and the
// agents that rely on it say so instead of failing silently.
//
// This playground version mirrors that hub in the browser: seeded
// connections per workspace matching each tenant's plan, a transparent
// message-flow simulator, and connect / pause / disconnect that persist
// in localStorage. No API keys, no external calls, no real accounts —
// every handle below is fictional demo data.

export type ChannelName = "WhatsApp" | "Instagram" | "Messenger" | "Email";
export type ChannelStatus = "Connected" | "Paused" | "Not connected";

export const CHANNELS: ChannelName[] = [
  "WhatsApp",
  "Instagram",
  "Messenger",
  "Email",
];

export interface ChannelConnection {
  channel: ChannelName;
  status: ChannelStatus;
  /** The business identity on the channel, e.g. "@cedarandco.furniture". */
  handle: string;
  /** How the connection is made in the real platform. */
  method: string;
  /** Who connected it (demo user first, then the team). */
  connectedBy: string;
  /** Short label such as "12 Dec" — demo dates, not real ones. */
  since: string;
  /** Micro-agents that read or send on this channel. */
  agents: string[];
  /** Demo traffic for the current week. */
  inboundWeek: number;
  outboundWeek: number;
  /** Median first response, demo figure. */
  firstResponse: string;
  /** Channel-specific health checks shown on the card. */
  checks: { label: string; ok: boolean; detail: string }[];
  /** What happens to the workspace if this channel is off. */
  ifOff: string;
}

// What each channel is for, in the platform's own terms.
export const CHANNEL_BLURBS: Record<ChannelName, string> = {
  WhatsApp:
    "Where most customers write first. Replies inside the 24-hour window are free-form; outside it, an approved template opens the conversation again.",
  Instagram:
    "Direct messages and post enquiries. The Content Agent drafts posts here, and the Inbox Agent answers the DMs they bring in.",
  Messenger:
    "Facebook Page messages, handled by the same agents as Instagram — one Meta connection covers both inboxes.",
  Email:
    "The formal channel: proposals, invoices and follow-ups go out by email, and replies land back in the unified inbox.",
};

// Steps the real platform walks through when a channel is connected.
// The hub plays them back so the flow is visible, not magic.
export const CONNECT_STEPS: Record<ChannelName, string[]> = {
  WhatsApp: [
    "Verify the WhatsApp Business number",
    "Grant message permissions to Nexora",
    "Register the webhook for incoming messages",
    "Send a test message and confirm delivery",
  ],
  Instagram: [
    "Sign in with the business Instagram account",
    "Grant direct-message permissions",
    "Register the webhook for incoming DMs",
    "Send a test DM and confirm delivery",
  ],
  Messenger: [
    "Pick the Facebook Page for this workspace",
    "Grant Page messaging permissions",
    "Register the webhook for Page messages",
    "Send a test message and confirm delivery",
  ],
  Email: [
    "Verify the sending domain (SPF and DKIM)",
    "Connect the mailbox for incoming mail",
    "Register the webhook for new emails",
    "Send a test email and confirm delivery",
  ],
};

// Seeded connections, one set per workspace, matching the channels each
// tenant has on its plan. Husnain Sattar connected the first ones; the
// other names come after him. Every handle is fictional demo data.

const CEDAR_CHANNELS: ChannelConnection[] = [
  {
    channel: "WhatsApp",
    status: "Connected",
    handle: "0300-0000000 (demo number)",
    method: "WhatsApp Business Platform",
    connectedBy: "Husnain Sattar",
    since: "12 Dec",
    agents: ["Inbox", "Lead", "Campaign"],
    inboundWeek: 148,
    outboundWeek: 121,
    firstResponse: "6 min",
    checks: [
      { label: "Webhook receiving", ok: true, detail: "Last message 4 minutes ago." },
      { label: "24-hour window", ok: true, detail: "31 open conversations inside the window." },
      { label: "Templates approved", ok: true, detail: "3 templates approved for re-opening chats." },
    ],
    ifOff: "Lead follow-ups and inbox replies on WhatsApp stop; customers writing here get no agent draft.",
  },
  {
    channel: "Instagram",
    status: "Connected",
    handle: "@cedarandco.furniture",
    method: "Meta business login",
    connectedBy: "Husnain Sattar",
    since: "12 Dec",
    agents: ["Content", "Inbox", "Lead"],
    inboundWeek: 64,
    outboundWeek: 39,
    firstResponse: "18 min",
    checks: [
      { label: "Webhook receiving", ok: true, detail: "Last DM 22 minutes ago." },
      { label: "Publishing permission", ok: true, detail: "Content Agent can draft; a human still approves (UC-10)." },
      { label: "Profile linked", ok: true, detail: "Linked to the Cedar & Co. Facebook Page." },
    ],
    ifOff: "Content drafts cannot be published and Instagram DMs stop reaching the inbox.",
  },
  {
    channel: "Messenger",
    status: "Not connected",
    handle: "Cedar & Co. Furniture (Page)",
    method: "Meta business login",
    connectedBy: "—",
    since: "—",
    agents: ["Inbox", "Lead"],
    inboundWeek: 0,
    outboundWeek: 0,
    firstResponse: "—",
    checks: [
      { label: "Page found", ok: true, detail: "The Page exists; messaging permission not granted yet." },
      { label: "Webhook receiving", ok: false, detail: "Nothing arrives until the channel is connected." },
    ],
    ifOff: "Page messages are answered by hand in Meta Business Suite; agents never see them.",
  },
  {
    channel: "Email",
    status: "Connected",
    handle: "hello@cedarandco.example",
    method: "Domain verified (SPF + DKIM)",
    connectedBy: "Rana Umer Hassan",
    since: "13 Dec",
    agents: ["Proposal", "Inbox", "Campaign"],
    inboundWeek: 37,
    outboundWeek: 29,
    firstResponse: "42 min",
    checks: [
      { label: "Domain verified", ok: true, detail: "SPF and DKIM records check out." },
      { label: "Mailbox syncing", ok: true, detail: "Last email 1 hour ago." },
      { label: "Bounce rate", ok: true, detail: "Under 1% this week." },
    ],
    ifOff: "Proposals cannot be emailed and email replies stop reaching the inbox.",
  },
];

const BLOOM_CHANNELS: ChannelConnection[] = [
  {
    channel: "WhatsApp",
    status: "Connected",
    handle: "0300-0000001 (demo number)",
    method: "WhatsApp Business Platform",
    connectedBy: "Husnain Sattar",
    since: "10 Dec",
    agents: ["Inbox", "Meeting"],
    inboundWeek: 92,
    outboundWeek: 88,
    firstResponse: "9 min",
    checks: [
      { label: "Webhook receiving", ok: true, detail: "Last message 11 minutes ago." },
      { label: "24-hour window", ok: true, detail: "18 open conversations inside the window." },
      { label: "Templates approved", ok: true, detail: "Appointment reminder template approved." },
    ],
    ifOff: "Appointment reminders and patient replies on WhatsApp stop.",
  },
  {
    channel: "Instagram",
    status: "Not connected",
    handle: "@bloomdental.studio",
    method: "Meta business login",
    connectedBy: "—",
    since: "—",
    agents: ["Inbox"],
    inboundWeek: 0,
    outboundWeek: 0,
    firstResponse: "—",
    checks: [
      { label: "Account found", ok: true, detail: "Business account exists; DM permission not granted yet." },
      { label: "Webhook receiving", ok: false, detail: "Nothing arrives until the channel is connected." },
    ],
    ifOff: "Instagram DMs are answered by hand; the Inbox Agent never sees them.",
  },
  {
    channel: "Messenger",
    status: "Not connected",
    handle: "Bloom Dental Studio (Page)",
    method: "Meta business login",
    connectedBy: "—",
    since: "—",
    agents: ["Inbox"],
    inboundWeek: 0,
    outboundWeek: 0,
    firstResponse: "—",
    checks: [
      { label: "Page found", ok: true, detail: "The Page exists; messaging permission not granted yet." },
      { label: "Webhook receiving", ok: false, detail: "Nothing arrives until the channel is connected." },
    ],
    ifOff: "Page messages are answered by hand; agents never see them.",
  },
  {
    channel: "Email",
    status: "Connected",
    handle: "care@bloomdental.example",
    method: "Domain verified (SPF + DKIM)",
    connectedBy: "Abdul Moeed",
    since: "11 Dec",
    agents: ["Inbox", "Meeting"],
    inboundWeek: 21,
    outboundWeek: 24,
    firstResponse: "1 h 5 min",
    checks: [
      { label: "Domain verified", ok: true, detail: "SPF and DKIM records check out." },
      { label: "Mailbox syncing", ok: true, detail: "Last email 3 hours ago." },
      { label: "Bounce rate", ok: true, detail: "Under 1% this week." },
    ],
    ifOff: "Treatment plans and follow-ups cannot be emailed from Nexora.",
  },
];

const ATLAS_CHANNELS: ChannelConnection[] = [
  {
    channel: "WhatsApp",
    status: "Connected",
    handle: "0300-0000002 (demo number)",
    method: "WhatsApp Business Platform",
    connectedBy: "Husnain Sattar",
    since: "8 Dec",
    agents: ["Inbox", "Lead", "Campaign"],
    inboundWeek: 231,
    outboundWeek: 204,
    firstResponse: "4 min",
    checks: [
      { label: "Webhook receiving", ok: true, detail: "Last message 2 minutes ago." },
      { label: "24-hour window", ok: true, detail: "57 open conversations inside the window." },
      { label: "Templates approved", ok: true, detail: "5 templates approved for re-opening chats." },
    ],
    ifOff: "Trial bookings and campaign follow-ups on WhatsApp stop.",
  },
  {
    channel: "Instagram",
    status: "Connected",
    handle: "@atlasfitness.club",
    method: "Meta business login",
    connectedBy: "Husnain Sattar",
    since: "8 Dec",
    agents: ["Content", "Inbox", "Lead", "Campaign"],
    inboundWeek: 118,
    outboundWeek: 76,
    firstResponse: "12 min",
    checks: [
      { label: "Webhook receiving", ok: true, detail: "Last DM 9 minutes ago." },
      { label: "Publishing permission", ok: true, detail: "Content Agent can draft; a human still approves (UC-10)." },
      { label: "Profile linked", ok: true, detail: "Linked to the Atlas Fitness Club Facebook Page." },
    ],
    ifOff: "Content drafts cannot be published and Instagram DMs stop reaching the inbox.",
  },
  {
    channel: "Messenger",
    status: "Connected",
    handle: "Atlas Fitness Club (Page)",
    method: "Meta business login",
    connectedBy: "Rana Umer Hassan",
    since: "9 Dec",
    agents: ["Inbox", "Lead"],
    inboundWeek: 54,
    outboundWeek: 41,
    firstResponse: "15 min",
    checks: [
      { label: "Webhook receiving", ok: true, detail: "Last message 31 minutes ago." },
      { label: "Page permission", ok: true, detail: "Messaging permission granted for this Page." },
    ],
    ifOff: "Page messages stop reaching the inbox and are answered by hand.",
  },
  {
    channel: "Email",
    status: "Paused",
    handle: "team@atlasfitness.example",
    method: "Domain verified (SPF + DKIM)",
    connectedBy: "Abdul Moeed",
    since: "9 Dec",
    agents: ["Campaign", "Inbox"],
    inboundWeek: 12,
    outboundWeek: 0,
    firstResponse: "—",
    checks: [
      { label: "Domain verified", ok: true, detail: "SPF and DKIM records check out." },
      { label: "Sending paused", ok: false, detail: "Paused by the workspace while the January campaign is reworked." },
      { label: "Mailbox syncing", ok: true, detail: "Incoming mail still lands in the inbox." },
    ],
    ifOff: "Campaign email stays on hold; incoming mail still arrives.",
  },
];

function genericChannels(businessName: string): ChannelConnection[] {
  const handle = businessName.toLowerCase().replace(/[^a-z0-9]+/g, "");
  return CHANNELS.map((channel) => ({
    channel,
    status: channel === "Email" ? "Connected" : "Not connected",
    handle:
      channel === "Email"
        ? `hello@${handle || "mybusiness"}.example`
        : channel === "WhatsApp"
          ? "0300-0000003 (demo number)"
          : channel === "Instagram"
            ? `@${handle || "mybusiness"}`
            : `${businessName} (Page)`,
    method:
      channel === "WhatsApp"
        ? "WhatsApp Business Platform"
        : channel === "Email"
          ? "Domain verified (SPF + DKIM)"
          : "Meta business login",
    connectedBy: channel === "Email" ? "Husnain Sattar" : "—",
    since: channel === "Email" ? "Today" : "—",
    agents: channel === "Email" ? ["Inbox", "Knowledge"] : ["Inbox"],
    inboundWeek: channel === "Email" ? 3 : 0,
    outboundWeek: channel === "Email" ? 2 : 0,
    firstResponse: channel === "Email" ? "38 min" : "—",
    checks:
      channel === "Email"
        ? [
            { label: "Domain verified", ok: true, detail: "SPF and DKIM records check out." },
            { label: "Mailbox syncing", ok: true, detail: "Last email today." },
          ]
        : [
            { label: "Webhook receiving", ok: false, detail: "Nothing arrives until the channel is connected." },
          ],
    ifOff:
      channel === "Email"
        ? "Email replies stop reaching the inbox."
        : `${channel} messages are answered by hand; agents never see them.`,
  }));
}

export function seedChannels(
  tenantId: string,
  businessName: string,
): ChannelConnection[] {
  if (tenantId === "cedar-and-co") return CEDAR_CHANNELS;
  if (tenantId === "bloom-dental") return BLOOM_CHANNELS;
  if (tenantId === "atlas-fitness") return ATLAS_CHANNELS;
  return genericChannels(businessName);
}

// ---- Message flow simulation -------------------------------------------
//
// One incoming customer message, walked through the platform in the open:
// channel webhook → SuperAgent routing → micro-agent draft → UC-10
// approval → reply out on the same channel. The routing is a transparent
// keyword read, the same idea as the dashboard classifier.

export interface FlowStep {
  title: string;
  detail: string;
  state: "done" | "waiting" | "blocked";
}

export interface FlowResult {
  intent: string;
  agent: string;
  matched: string[];
  steps: FlowStep[];
}

const ROUTES: { intent: string; agent: string; keywords: string[] }[] = [
  {
    intent: "Price or quote request",
    agent: "Proposal Agent",
    keywords: ["price", "cost", "quote", "quotation", "discount", "how much", "rate"],
  },
  {
    intent: "Booking or appointment",
    agent: "Inbox Agent",
    keywords: ["book", "booking", "appointment", "slot", "reserve", "trial", "visit"],
  },
  {
    intent: "Delivery or order status",
    agent: "Inbox Agent",
    keywords: ["delivery", "deliver", "order", "arrive", "shipped", "tracking"],
  },
  {
    intent: "New lead enquiry",
    agent: "Lead Agent",
    keywords: ["interested", "details", "info", "information", "join", "membership", "package"],
  },
  {
    intent: "Question about the business",
    agent: "Knowledge Agent",
    keywords: ["timing", "timings", "open", "hours", "location", "where", "policy", "warranty", "refund"],
  },
];

export function simulateFlow(
  channel: ChannelName,
  status: ChannelStatus,
  message: string,
  businessName: string,
): FlowResult {
  const lower = message.toLowerCase();
  let best = ROUTES[ROUTES.length - 1];
  let matched: string[] = [];
  for (const route of ROUTES) {
    const hits = route.keywords.filter((word) => lower.includes(word));
    if (hits.length > matched.length) {
      best = route;
      matched = hits;
    }
  }
  if (matched.length === 0) {
    best = { intent: "General message", agent: "Inbox Agent", keywords: [] };
  }

  if (status !== "Connected") {
    return {
      intent: best.intent,
      agent: best.agent,
      matched,
      steps: [
        {
          title: `Customer writes on ${channel}`,
          detail: `The message exists on ${channel}, but ${businessName} has not connected it to Nexora${status === "Paused" ? " (it is paused)" : ""}.`,
          state: "done",
        },
        {
          title: "No webhook, no message",
          detail:
            "Without the connection there is no webhook, so the SuperAgent never sees it and no agent drafts a reply. Someone has to answer by hand in the channel's own app.",
          state: "blocked",
        },
        {
          title: "Connect the channel to fix this",
          detail: `Connect ${channel} above and the same message flows into the unified inbox automatically.`,
          state: "waiting",
        },
      ],
    };
  }

  return {
    intent: best.intent,
    agent: best.agent,
    matched,
    steps: [
      {
        title: `Customer writes on ${channel}`,
        detail: `The ${channel} webhook delivers the message to Nexora within seconds, tagged with this workspace so tenants never mix.`,
        state: "done",
      },
      {
        title: "SuperAgent routes it",
        detail:
          matched.length > 0
            ? `Read as “${best.intent.toLowerCase()}” (matched: ${matched.join(", ")}), so it goes to the ${best.agent}.`
            : `No strong keyword signal, so it goes to the ${best.agent} as a general message.`,
        state: "done",
      },
      {
        title: `${best.agent} drafts the reply`,
        detail:
          best.agent === "Knowledge Agent"
            ? "The draft is grounded in the workspace documents, with the source chunk cited."
            : "The draft uses the conversation history and the workspace's own data — prices, slots, policies.",
        state: "done",
      },
      {
        title: "UC-10 approval gate",
        detail:
          "A critical outbound reply waits in the approval queue. A human reads the exact text, edits if needed, and approves.",
        state: "waiting",
      },
      {
        title: `Reply sent on ${channel}`,
        detail: `Only after approval does the reply leave, on the same ${channel} thread the customer wrote on. The decision is written to the audit log.`,
        state: "waiting",
      },
    ],
  };
}

// Sample incoming messages per workspace for the simulator.
export function sampleMessages(tenantId: string): { channel: ChannelName; text: string }[] {
  if (tenantId === "bloom-dental") {
    return [
      { channel: "WhatsApp", text: "Assalamualaikum, I want to book an appointment for a cleaning this week. Any slot on Friday?" },
      { channel: "Email", text: "Hello, how much does a root canal cost, and is the first consultation included?" },
      { channel: "Instagram", text: "Hi, what are your clinic timings on Sunday?" },
    ];
  }
  if (tenantId === "atlas-fitness") {
    return [
      { channel: "WhatsApp", text: "Hi, I am interested in membership. Can I book a free trial first?" },
      { channel: "Instagram", text: "What is the price of the personal training package?" },
      { channel: "Email", text: "Hello, where are you located and what are the opening hours?" },
    ];
  }
  if (tenantId === "cedar-and-co") {
    return [
      { channel: "WhatsApp", text: "Assalamualaikum, how much is the 6-seater dining set, and when can you deliver to DHA?" },
      { channel: "Instagram", text: "Hi, is the walnut bookshelf still available? Please share details." },
      { channel: "Messenger", text: "Hello, what are your showroom timings on Sunday?" },
    ];
  }
  return [
    { channel: "Email", text: "Hello, I am interested in your services. Please share details and prices." },
    { channel: "WhatsApp", text: "Hi, what are your opening hours?" },
  ];
}
