// Content agent model for the Nexora Agent Playground (Day 5).
//
// In the real Nexora platform the Marketing Content agent drafts posts
// and copy in the business's own brand voice. Drafting is internal, but
// publishing is a critical outbound action, so every draft still passes
// the UC-10 human approval gate before it reaches a channel.
//
// This playground version mirrors that shape in the browser: a saved
// brand voice per workspace, a template-based generator that writes
// three variants for the chosen channel, brand checks on every draft,
// and a draft library. No API keys, no external calls, no real data.

export type ContentChannel = "Instagram" | "WhatsApp" | "Messenger" | "Email";
export type ContentGoal =
  | "Announce"
  | "Promote an offer"
  | "Educate"
  | "Invite"
  | "Thank customers";
export type DraftStatus = "Draft" | "Waiting approval" | "Approved";

export const CONTENT_CHANNELS: ContentChannel[] = [
  "Instagram",
  "WhatsApp",
  "Messenger",
  "Email",
];

export const CONTENT_GOALS: ContentGoal[] = [
  "Announce",
  "Promote an offer",
  "Educate",
  "Invite",
  "Thank customers",
];

export const CTA_OPTIONS = [
  "Message us to book",
  "Visit us in store",
  "Reply to this message",
  "Book your spot today",
  "Ask us for the price list",
  "No call to action",
] as const;

export interface BrandVoice {
  /** Who the business is talking to. */
  audience: string;
  /** How it should sound, in plain words. */
  traits: string[];
  useWords: string[];
  avoidWords: string[];
  signOff: string;
  /** One line that sounds like the business at its best. */
  exampleLine: string;
  /** Phrases the generator weaves in so drafts sound like this business. */
  phrases: string[];
  hashtags: string[];
}

export interface ContentDraft {
  id: string;
  title: string;
  channel: ContentChannel;
  goal: ContentGoal;
  body: string;
  hashtags: string[];
  status: DraftStatus;
  author: string;
  /** "Today", "Yesterday", or a number of days, for seeded drafts. */
  when: string;
  /** True for drafts the visitor generated and saved in this browser. */
  mine?: boolean;
}

export interface GeneratedVariant {
  label: string;
  note: string;
  body: string;
  hashtags: string[];
}

/** Rough length guide per channel, in characters. */
export const CHANNEL_GUIDE: Record<
  ContentChannel,
  { max: number; note: string }
> = {
  Instagram: {
    max: 2200,
    note: "Caption with line breaks and hashtags. The first line has to earn the tap.",
  },
  WhatsApp: {
    max: 700,
    note: "Short and direct, like a message from a person. No hashtags.",
  },
  Messenger: {
    max: 1000,
    note: "Conversational and medium length. No hashtags.",
  },
  Email: {
    max: 1500,
    note: "Subject line first, then a greeting, the message and a sign-off.",
  },
};

// Saved brand voice per workspace. Each tenant is isolated in the real
// platform too, so switching workspace changes the voice, the topic
// ideas and the draft library together.

const CEDAR_VOICE: BrandVoice = {
  audience: "Homeowners and hotels furnishing rooms they will live in for years",
  traits: ["Warm", "Crafted, not mass-produced", "Plain-spoken about price"],
  useWords: ["solid wood", "made to order", "built to last", "in store"],
  avoidWords: ["cheap", "hurry", "limited time!!!", "best in town"],
  signOff: "— Team Cedar & Co.",
  exampleLine:
    "A dining table is where the family ends up every evening. Ours are built for exactly that.",
  phrases: [
    "built in our own workshop",
    "solid wood, finished by hand",
    "made to order in the size your room needs",
  ],
  hashtags: ["#CedarAndCo", "#SolidWood", "#FurnitureLahore", "#MadeToOrder"],
};

const ATLAS_VOICE: BrandVoice = {
  audience: "Members and busy professionals who train before or after work",
  traits: ["Energetic", "Direct", "No guilt trips"],
  useWords: ["train", "show up", "your pace", "first session free"],
  avoidWords: ["no excuses", "beach body", "shredded", "lazy"],
  signOff: "— Team Atlas",
  exampleLine:
    "You do not need a perfect week. You need one good session, then another.",
  phrases: [
    "coaches on the floor at every session",
    "train at your pace, we will keep count",
    "first session is on us",
  ],
  hashtags: ["#AtlasFitness", "#TrainAtYourPace", "#FitnessClub"],
};

const BLOOM_VOICE: BrandVoice = {
  audience: "Families and nervous first-time patients",
  traits: ["Calm", "Reassuring", "Clear about cost before treatment"],
  useWords: ["gentle", "check-up", "we explain first", "no surprises"],
  avoidWords: ["pain-free guaranteed", "miracle", "discount dentistry"],
  signOff: "— Bloom Dental Studio",
  exampleLine:
    "Most people put off the dentist because they expect a lecture. We would rather just take a look.",
  phrases: [
    "we explain everything before we start",
    "gentle, unhurried appointments",
    "cost agreed before treatment, no surprises",
  ],
  hashtags: ["#BloomDental", "#GentleDentistry"],
};

export function brandVoice(
  tenantId: string,
  tenantName: string,
  industry: string,
): BrandVoice {
  if (tenantId === "cedar-and-co") return CEDAR_VOICE;
  if (tenantId === "atlas-fitness") return ATLAS_VOICE;
  if (tenantId === "bloom-dental") return BLOOM_VOICE;
  return {
    audience: `Customers of ${tenantName}`,
    traits: ["Friendly", "Clear", "Honest about price"],
    useWords: ["welcome", "ask us", "in store"],
    avoidWords: ["cheap", "hurry", "best in town"],
    signOff: `— Team ${tenantName}`,
    exampleLine: `A short, honest note from ${tenantName} about what we do best.`,
    phrases: [
      `from the team at ${tenantName}`,
      `what we do best in ${industry.toLowerCase()}`,
    ],
    hashtags: ["#NexoraDemo"],
  };
}

export function topicIdeas(tenantId: string): string[] {
  if (tenantId === "cedar-and-co") {
    return [
      "New walnut dining table in store",
      "Wardrobes made to measure",
      "Hotel and café furniture orders",
      "Care tips for solid wood",
    ];
  }
  if (tenantId === "atlas-fitness") {
    return [
      "6 AM strength class, new batch",
      "Bring-a-friend Fridays",
      "Personal training slots this month",
      "How to restart after a break",
    ];
  }
  if (tenantId === "bloom-dental") {
    return [
      "Six-month check-up reminder",
      "Teeth whitening, explained simply",
      "First visit for children",
      "Family dental plan",
    ];
  }
  return ["New arrival", "This week's offer", "A tip for customers"];
}

// Seeded draft library, one list per workspace. Husnain Sattar is the
// main demo user and wrote the first drafts; the other authors come
// after him. All copy is fictional demo content.

const CEDAR_DRAFTS: ContentDraft[] = [
  {
    id: "cedar-post-1",
    title: "Walnut dining table launch",
    channel: "Instagram",
    goal: "Announce",
    body: "New in store: our walnut dining table, seats six.\n\nSolid wood, finished by hand, and made to order in the size your room needs. Come and sit at it before you decide — that is the real test.\n\nVisit us in store",
    hashtags: CEDAR_VOICE.hashtags,
    status: "Waiting approval",
    author: "Husnain Sattar",
    when: "Today",
  },
  {
    id: "cedar-post-2",
    title: "Café and hotel orders",
    channel: "WhatsApp",
    goal: "Promote an offer",
    body: "Hello, this is Cedar & Co. Furniture. We build tables, chairs and bedroom furniture for cafés and hotels, made to order in our own workshop. If you are fitting out a space this season, reply to this message and we will send the price list.",
    hashtags: [],
    status: "Approved",
    author: "Husnain Sattar",
    when: "Yesterday",
  },
  {
    id: "cedar-post-3",
    title: "Solid wood care tip",
    channel: "Instagram",
    goal: "Educate",
    body: "Solid wood does not need much. A dry cloth most days, a little oil twice a year, and coasters under hot cups.\n\nLook after it that way and a table built to last really will.\n\nAsk us for the price list",
    hashtags: ["#CedarAndCo", "#SolidWood", "#FurnitureCare"],
    status: "Draft",
    author: "Rana Umer Hassan",
    when: "2 days ago",
  },
];

const ATLAS_DRAFTS: ContentDraft[] = [
  {
    id: "atlas-post-1",
    title: "6 AM strength class",
    channel: "Instagram",
    goal: "Invite",
    body: "New 6 AM strength class starts Monday.\n\nTrain before work, coaches on the floor at every session, and your first session is on us. Book your spot today.",
    hashtags: ATLAS_VOICE.hashtags,
    status: "Waiting approval",
    author: "Husnain Sattar",
    when: "Today",
  },
  {
    id: "atlas-post-2",
    title: "Restart after a break",
    channel: "Messenger",
    goal: "Educate",
    body: "Been away from training for a while? Start lighter than you think: two sessions this week, weights you can finish, and a walk on the days between. Train at your pace, we will keep count. Message us to book a restart session.",
    hashtags: [],
    status: "Draft",
    author: "Husnain Sattar",
    when: "Yesterday",
  },
  {
    id: "atlas-post-3",
    title: "Bring-a-friend Friday",
    channel: "WhatsApp",
    goal: "Promote an offer",
    body: "This Friday at Atlas Fitness Club, members can bring a friend to any class, free. Reply to this message with their name and we will save them a spot.",
    hashtags: [],
    status: "Approved",
    author: "Abdul Moeed",
    when: "3 days ago",
  },
];

const BLOOM_DRAFTS: ContentDraft[] = [
  {
    id: "bloom-post-1",
    title: "Check-up reminder",
    channel: "WhatsApp",
    goal: "Invite",
    body: "Hello from Bloom Dental Studio. If it has been six months since your last check-up, this is a gentle reminder to book one. We explain everything before we start, and the cost is agreed before treatment. Reply to this message to book.",
    hashtags: [],
    status: "Draft",
    author: "Husnain Sattar",
    when: "Today",
  },
  {
    id: "bloom-post-2",
    title: "First visit for children",
    channel: "Email",
    goal: "Educate",
    body: "Subject: A first dental visit does not have to be scary\n\nHello,\n\nFor a child's first visit we keep it short: a look around, a count of the teeth, and time to ask questions. Gentle, unhurried appointments, and no treatment on day one unless you ask.\n\nMessage us to book\n\n— Bloom Dental Studio",
    hashtags: [],
    status: "Waiting approval",
    author: "Husnain Sattar",
    when: "Yesterday",
  },
];

const GENERIC_DRAFTS: ContentDraft[] = [
  {
    id: "generic-post-1",
    title: "Welcome post",
    channel: "Instagram",
    goal: "Announce",
    body: "Hello, and welcome. This is where we will share new arrivals, offers and useful tips. Ask us anything in the comments.",
    hashtags: ["#NexoraDemo"],
    status: "Draft",
    author: "Husnain Sattar",
    when: "Today",
  },
];

export function seedDrafts(tenantId: string): ContentDraft[] {
  if (tenantId === "cedar-and-co") return CEDAR_DRAFTS;
  if (tenantId === "atlas-fitness") return ATLAS_DRAFTS;
  if (tenantId === "bloom-dental") return BLOOM_DRAFTS;
  return GENERIC_DRAFTS;
}

export interface GenerateInput {
  tenantName: string;
  voice: BrandVoice;
  topic: string;
  detail: string;
  channel: ContentChannel;
  goal: ContentGoal;
  cta: string;
}

function sentence(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (!trimmed) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

function goalLine(goal: ContentGoal, topic: string): string {
  const subject = lowerFirst(sentence(topic).replace(/\.$/, ""));
  switch (goal) {
    case "Announce":
      return `We have news: ${subject}.`;
    case "Promote an offer":
      return `Worth knowing about: ${subject}.`;
    case "Educate":
      return `A short note on ${subject}.`;
    case "Invite":
      return `You are invited: ${subject}.`;
    case "Thank customers":
      return `Thank you — this one is about ${subject}.`;
  }
}

/**
 * Writes three variants of the same post: a direct one, a story-led
 * one and a question-led one, each formatted for the chosen channel
 * and written with the workspace's saved brand voice phrases.
 */
export function generateDrafts(input: GenerateInput): GeneratedVariant[] {
  const { tenantName, voice, topic, detail, channel, goal, cta } = input;
  const detailLine = sentence(detail);
  const phrase = voice.phrases[0] ?? "";
  const secondPhrase = voice.phrases[1] ?? phrase;
  const ctaLine = cta === "No call to action" ? "" : sentence(cta);
  const hashtags = channel === "Instagram" ? voice.hashtags : [];

  const openings = [
    {
      label: "Direct",
      note: "Says the thing first. Best when people are scrolling fast.",
      lines: [goalLine(goal, topic), detailLine, sentence(phrase)],
    },
    {
      label: "Story",
      note: "Starts from the customer's side, then brings in the news.",
      lines: [
        voice.exampleLine,
        goalLine(goal, topic),
        detailLine || sentence(secondPhrase),
      ],
    },
    {
      label: "Question",
      note: "Opens with a question to earn replies and comments.",
      lines: [
        `Thinking about ${lowerFirst(sentence(topic).replace(/\.$/, ""))}?`,
        detailLine,
        sentence(secondPhrase),
      ],
    },
  ];

  return openings.map((variant) => {
    const parts = variant.lines.filter(Boolean);
    let body: string;
    if (channel === "Email") {
      body = [
        `Subject: ${sentence(topic).replace(/\.$/, "")}`,
        "",
        "Hello,",
        "",
        parts.join(" "),
        ...(ctaLine ? ["", ctaLine] : []),
        "",
        voice.signOff,
      ].join("\n");
    } else if (channel === "WhatsApp") {
      body = [
        `Hello, this is ${tenantName}.`,
        ...parts,
        ...(ctaLine ? [ctaLine] : []),
      ].join(" ");
    } else if (channel === "Instagram") {
      body = [...parts, ...(ctaLine ? [ctaLine] : [])].join("\n\n");
    } else {
      body = [...parts, ...(ctaLine ? [ctaLine] : [])].join(" ");
    }
    return { label: variant.label, note: variant.note, body, hashtags };
  });
}

export interface BrandCheck {
  label: string;
  ok: boolean;
  note: string;
}

/** The checks the agent runs before a draft can go for approval. */
export function checkDraft(
  body: string,
  hashtags: string[],
  channel: ContentChannel,
  voice: BrandVoice,
  cta: string,
): BrandCheck[] {
  const guide = CHANNEL_GUIDE[channel];
  const lower = body.toLowerCase();
  const avoided = voice.avoidWords.filter((word) =>
    lower.includes(word.toLowerCase().replace(/!+$/, "")),
  );
  const exclamations = (body.match(/!/g) ?? []).length;
  const checks: BrandCheck[] = [
    {
      label: `Length for ${channel}`,
      ok: body.length > 0 && body.length <= guide.max,
      note: `${body.length} of about ${guide.max} characters`,
    },
    {
      label: "Sounds like the brand",
      ok: avoided.length === 0,
      note:
        avoided.length === 0
          ? "No words from the avoid list"
          : `Avoid list found: ${avoided.join(", ")}`,
    },
    {
      label: "Calm punctuation",
      ok: exclamations <= 2,
      note:
        exclamations <= 2
          ? `${exclamations} exclamation mark${exclamations === 1 ? "" : "s"}`
          : `${exclamations} exclamation marks is shouting`,
    },
  ];
  if (channel === "Instagram") {
    checks.push({
      label: "Hashtags",
      ok: hashtags.length >= 3 && hashtags.length <= 8,
      note: `${hashtags.length} hashtags (3–8 works well)`,
    });
  } else {
    checks.push({
      label: "Hashtags",
      ok: hashtags.length === 0,
      note:
        hashtags.length === 0
          ? `None — right for ${channel}`
          : `Hashtags do not belong on ${channel}`,
    });
  }
  if (cta !== "No call to action") {
    checks.push({
      label: "Call to action",
      ok: lower.includes(cta.toLowerCase()),
      note: lower.includes(cta.toLowerCase())
        ? `"${cta}" is in the draft`
        : `"${cta}" is missing — add it back or pick another`,
    });
  }
  return checks;
}
