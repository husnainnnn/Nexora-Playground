// Inbox agent model for the Nexora Agent Playground (Day 8).
//
// In the real Nexora platform the Sales Inbox agent keeps every customer
// conversation — WhatsApp, Instagram, Messenger and Email — in one
// unified inbox. It reads each message, works out what the customer is
// asking for, and drafts a reply. Sending that reply is a critical
// outbound action, so it passes the UC-10 human approval gate first.
//
// This playground version mirrors that shape in the browser: seeded
// conversations per workspace, a transparent read of every message
// (intent, confidence, the signals behind it), an editable reply draft
// with checks, and a small classifier for messages you simulate
// yourself. No API keys, no external calls, no real data.

export type InboxChannel = "WhatsApp" | "Instagram" | "Messenger" | "Email";

export const INBOX_CHANNELS: InboxChannel[] = [
  "WhatsApp",
  "Instagram",
  "Messenger",
  "Email",
];

export type ConversationStatus =
  | "Needs reply"
  | "Waiting approval"
  | "Replied"
  | "Closed";

export const CONVERSATION_STATUSES: ConversationStatus[] = [
  "Needs reply",
  "Waiting approval",
  "Replied",
  "Closed",
];

export type Priority = "High" | "Normal" | "Low";

/** What the customer is really asking for, as the agent reads it. */
export type IntentKey =
  | "price"
  | "delivery"
  | "booking"
  | "complaint"
  | "product"
  | "membership"
  | "general";

export const INTENT_LABELS: Record<IntentKey, string> = {
  price: "Price question",
  delivery: "Delivery question",
  booking: "Booking or reschedule",
  complaint: "Complaint",
  product: "Product question",
  membership: "Membership question",
  general: "General enquiry",
};

export interface ThreadMessage {
  from: "customer" | "business";
  text: string;
  time: string;
}

export interface Conversation {
  id: string;
  customer: string;
  channel: InboxChannel;
  subject: string;
  /** Short label such as "Today, 09:12" — demo times, not real ones. */
  time: string;
  unread?: boolean;
  intent: IntentKey;
  /** How sure the agent is about the intent, 0–100. */
  confidence: number;
  /** The words in the message that pointed the agent to that intent. */
  signals: string[];
  priority: Priority;
  priorityReason: string;
  /** What the agent suggests doing next. */
  nextStep: string;
  owner: string;
  status: ConversationStatus;
  messages: ThreadMessage[];
  /** The reply the agent drafted; the human edits and approves it. */
  draft: string;
  /** True for conversations the visitor simulated in this browser. */
  mine?: boolean;
}

function customer(text: string, time: string): ThreadMessage {
  return { from: "customer", text, time };
}

function business(text: string, time: string): ThreadMessage {
  return { from: "business", text, time };
}

// Seeded conversations, one list per workspace, only on the channels that
// workspace has connected. Husnain Sattar is the main demo user and owns
// the first conversations; the other owners come after him. Every
// customer, message and time here is fictional demo data.

const CEDAR_CONVERSATIONS: Conversation[] = [
  {
    id: "cedar-inbox-1",
    customer: "Mariam Khalid",
    channel: "WhatsApp",
    subject: "Delivery to DHA for the dining set",
    time: "Today, 09:12",
    unread: true,
    intent: "delivery",
    confidence: 94,
    signals: ["deliver", "DHA", "this week"],
    priority: "High",
    priorityReason: "Proposal already waiting approval; she is asking about timing before she commits.",
    nextStep: "Confirm the 3–5 day delivery window once the proposal is approved.",
    owner: "Husnain Sattar",
    status: "Waiting approval",
    messages: [
      customer("Assalamualaikum, I liked the dining set proposal. One thing — can you deliver to DHA this week if I confirm today?", "09:12"),
    ],
    draft:
      "Wa alaikum assalam Mariam, thank you. Yes — once you confirm, we can deliver to DHA within 3 to 5 working days and place and level everything for you. Your proposal is with our team for a final check, and I will send it over as soon as it is approved. Would a morning delivery suit you better?",
  },
  {
    id: "cedar-inbox-2",
    customer: "Fatima Noor",
    channel: "Instagram",
    subject: "Price of the upholstered dining chairs",
    time: "Today, 08:47",
    unread: true,
    intent: "price",
    confidence: 91,
    signals: ["price", "per chair", "set of six"],
    priority: "Normal",
    priorityReason: "Straightforward price question; a fast answer keeps her from asking the next shop.",
    nextStep: "Quote the catalogue price and offer a proposal for six.",
    owner: "Husnain Sattar",
    status: "Needs reply",
    messages: [
      customer("Hi! Saw the walnut dining chairs in your post. What is the price per chair, and is there a better rate for a set of six?", "08:47"),
    ],
    draft:
      "Hi Fatima, thanks for asking. The upholstered dining chair is Rs 28,500 per chair. For a set of six we can put together a proposal with delivery included so you see the full price in one place — shall I send that over?",
  },
  {
    id: "cedar-inbox-3",
    customer: "Ahmed Raza",
    channel: "WhatsApp",
    subject: "Scratch on the delivered desk",
    time: "Today, 08:20",
    unread: true,
    intent: "complaint",
    confidence: 96,
    signals: ["scratch", "delivered yesterday", "not happy"],
    priority: "High",
    priorityReason: "A complaint about a delivered order; left waiting, it turns into a public review.",
    nextStep: "Apologise, ask for a photo, and offer a repair visit this week.",
    owner: "Husnain Sattar",
    status: "Needs reply",
    messages: [
      customer("The study desk was delivered yesterday and there is a scratch across the top. I am not happy — this was meant to be a gift.", "08:20"),
    ],
    draft:
      "Ahmed, I am sorry about that — a scratched desk is not what you paid for. Could you send me a photo of the scratch here? Our finishing team can visit this week to repair it at no cost, or we will replace the top if the repair is not good enough. Which day suits you?",
  },
  {
    id: "cedar-inbox-4",
    customer: "Sana Iqbal",
    channel: "Email",
    subject: "Wardrobe in a custom size",
    time: "Yesterday, 16:40",
    intent: "product",
    confidence: 88,
    signals: ["custom size", "7 feet", "possible"],
    priority: "Normal",
    priorityReason: "Made-to-measure is the workshop's strength; she needs a yes and a measuring visit.",
    nextStep: "Confirm custom sizes and offer a home measuring visit.",
    owner: "Rana Umer Hassan",
    status: "Needs reply",
    messages: [
      customer("Hello, my bedroom wall is just under 7 feet wide. Is a wardrobe in a custom size possible, and how long would it take?", "16:40"),
    ],
    draft:
      "Hello Sana,\n\nThank you for writing to Cedar & Co. Furniture. Yes, our wardrobes are made to measure, so a width just under 7 feet is no problem. We measure at home first, then make and fit it in one visit — usually within three weeks of confirming.\n\nWould you like us to book a measuring visit this week?\n\nBest regards,\nCedar & Co. Furniture",
  },
  {
    id: "cedar-inbox-5",
    customer: "Hilltop Café",
    channel: "Email",
    subject: "Café seating — second branch",
    time: "Yesterday, 11:05",
    intent: "price",
    confidence: 85,
    signals: ["second branch", "same rate", "quote"],
    priority: "Normal",
    priorityReason: "A returning business customer; the first fit-out proposal is already sent.",
    nextStep: "Offer the same rate for the second branch and prepare a fresh proposal.",
    owner: "Rana Umer Hassan",
    status: "Replied",
    messages: [
      customer("The first branch seating is working well. We are opening a second branch — can you quote the same rate for eight more tables?", "11:05"),
      business("Thank you, that is great to hear. Yes, we can hold the same rate for the second branch. I will prepare a proposal for eight tables and chairs and send it for your approval.", "11:42"),
    ],
    draft:
      "Thank you, that is great to hear. Yes, we can hold the same rate for the second branch. I will prepare a proposal for eight tables and chairs and send it for your approval.",
  },
  {
    id: "cedar-inbox-6",
    customer: "Omar Farooq",
    channel: "Instagram",
    subject: "Wardrobe colours",
    time: "Monday, 19:18",
    intent: "product",
    confidence: 82,
    signals: ["colours", "walnut", "lighter"],
    priority: "Low",
    priorityReason: "Browsing question with no date attached; answer well, no rush.",
    nextStep: "Send the finish options and invite him to the workshop.",
    owner: "Abdul Moeed",
    status: "Closed",
    messages: [
      customer("Do the wardrobes come in colours other than walnut? Something lighter for a small room?", "19:18"),
      business("Hi Omar, yes — alongside walnut we do a lighter oak finish that works well in smaller rooms. Happy to share photos of both if that helps.", "19:40"),
      customer("Oak sounds right, thank you. I will visit the workshop this weekend.", "19:52"),
    ],
    draft:
      "Hi Omar, yes — alongside walnut we do a lighter oak finish that works well in smaller rooms. Happy to share photos of both if that helps.",
  },
];

const BLOOM_CONVERSATIONS: Conversation[] = [
  {
    id: "bloom-inbox-1",
    customer: "Areeba Noor",
    channel: "WhatsApp",
    subject: "Move Thursday's appointment",
    time: "Today, 09:05",
    unread: true,
    intent: "booking",
    confidence: 93,
    signals: ["move", "Thursday", "appointment"],
    priority: "High",
    priorityReason: "Thursday is close; the slot can still be given to someone else if she moves.",
    nextStep: "Offer the two open slots and hold her choice.",
    owner: "Husnain Sattar",
    status: "Waiting approval",
    messages: [
      customer("Assalamualaikum, something has come up at work. Can I move Thursday's appointment to another day this week?", "09:05"),
    ],
    draft:
      "Wa alaikum assalam Areeba, of course. We have Friday at 11:30 AM or Saturday at 4:00 PM open this week — would either of those suit you? I will hold the one you pick and move your appointment straight away.",
  },
  {
    id: "bloom-inbox-2",
    customer: "Usman Tariq",
    channel: "WhatsApp",
    subject: "Tooth pain since last night",
    time: "Today, 07:58",
    unread: true,
    intent: "complaint",
    confidence: 89,
    signals: ["pain", "since last night", "urgent"],
    priority: "High",
    priorityReason: "Pain plus the word urgent — this one should not wait behind routine messages.",
    nextStep: "Offer the earliest emergency slot today and basic advice until then.",
    owner: "Husnain Sattar",
    status: "Needs reply",
    messages: [
      customer("I have had pain in a back tooth since last night and it is getting worse. Is there any urgent slot today?", "07:58"),
    ],
    draft:
      "Usman, I am sorry you are in pain. We keep an emergency slot each day — today at 2:30 PM is open, and we can see you then. Until your visit, avoid very hot or cold drinks on that side. Shall I book the 2:30 PM slot for you?",
  },
  {
    id: "bloom-inbox-3",
    customer: "The Siddiqui family",
    channel: "Email",
    subject: "Family plan — who is covered?",
    time: "Yesterday, 15:22",
    intent: "price",
    confidence: 87,
    signals: ["family plan", "covered", "children"],
    priority: "Normal",
    priorityReason: "They already have a draft proposal; this question is the last step before deciding.",
    nextStep: "Explain who the plan covers and what the check-ups include.",
    owner: "Rana Umer Hassan",
    status: "Needs reply",
    messages: [
      customer("Hello, about the family dental plan — who exactly is covered, and do the children's check-ups cost extra?", "15:22"),
    ],
    draft:
      "Hello, thank you for asking about the family plan. It covers two adults and two children for a year, and the children's check-ups are included in the plan price — there is no extra charge for those visits. Treatment beyond check-ups is quoted before we start, so there are no surprises.\n\nWould you like us to book the first check-ups for the family?\n\nBest regards,\nBloom Dental Studio",
  },
  {
    id: "bloom-inbox-4",
    customer: "Hira Shahid",
    channel: "WhatsApp",
    subject: "Whitening before a wedding",
    time: "Yesterday, 12:10",
    intent: "booking",
    confidence: 84,
    signals: ["whitening", "wedding", "next month"],
    priority: "Normal",
    priorityReason: "A fixed wedding date means she will book with whoever answers clearly first.",
    nextStep: "Suggest a check-up first, then the whitening session a week before.",
    owner: "Abdul Moeed",
    status: "Replied",
    messages: [
      customer("Hi, my wedding is next month. How soon before it should I get whitening done?", "12:10"),
      business("Congratulations, Hira. We usually suggest a check-up and cleaning first, then the whitening session about a week before the wedding so the result is fresh. Shall I look at dates for the check-up?", "12:31"),
    ],
    draft:
      "Congratulations, Hira. We usually suggest a check-up and cleaning first, then the whitening session about a week before the wedding so the result is fresh. Shall I look at dates for the check-up?",
  },
];

const ATLAS_CONVERSATIONS: Conversation[] = [
  {
    id: "atlas-inbox-1",
    customer: "Bilal Ahmed",
    channel: "WhatsApp",
    subject: "Freeze membership for a month",
    time: "Today, 08:15",
    unread: true,
    intent: "membership",
    confidence: 92,
    signals: ["freeze", "membership", "travelling"],
    priority: "High",
    priorityReason: "He is travelling soon; a slow answer reads as a no and risks the renewal.",
    nextStep: "Confirm the one-month freeze and the restart date.",
    owner: "Husnain Sattar",
    status: "Waiting approval",
    messages: [
      customer("Assalamualaikum, I am travelling for work next month. Can I freeze my membership for one month instead of losing it?", "08:15"),
    ],
    draft:
      "Wa alaikum assalam Bilal, yes — annual members can freeze for one month, and your remaining time simply shifts forward. If you confirm the dates you will be away, I will set the freeze up and tell you your new restart date.",
  },
  {
    id: "atlas-inbox-2",
    customer: "Northwind Traders",
    channel: "Email",
    subject: "Team membership — adding five seats",
    time: "Today, 09:31",
    unread: true,
    intent: "membership",
    confidence: 90,
    signals: ["team", "five more seats", "invoice"],
    priority: "High",
    priorityReason: "A business account expanding; the proposal for the first team is already sent.",
    nextStep: "Confirm the added seats at the team rate and send an updated proposal.",
    owner: "Husnain Sattar",
    status: "Needs reply",
    messages: [
      customer("Hello, the team membership is going well. Can we add five more seats at the same rate, and will you send one invoice for all of it?", "09:31"),
    ],
    draft:
      "Hello, great to hear the team is using it. Yes, we can add five seats at the same team rate, and you will get one invoice covering all fifteen seats. I will prepare an updated proposal so you can see the new monthly total before anything changes.\n\nBest regards,\nAtlas Fitness Club",
  },
  {
    id: "atlas-inbox-3",
    customer: "Mahnoor Aslam",
    channel: "Instagram",
    subject: "Evening class timings",
    time: "Today, 07:44",
    unread: true,
    intent: "product",
    confidence: 86,
    signals: ["class", "evening", "timings"],
    priority: "Normal",
    priorityReason: "Simple question, but class timings are what she will compare against other clubs.",
    nextStep: "Share the evening schedule and offer a guest pass.",
    owner: "Rana Umer Hassan",
    status: "Needs reply",
    messages: [
      customer("Hi! What are your evening class timings on weekdays? I finish work at 6.", "07:44"),
    ],
    draft:
      "Hi Mahnoor, weekday evening classes run at 6:30 PM and 7:45 PM, so both work after a 6 PM finish. If you would like, I can set up a guest pass so you can try one this week — which day suits you?",
  },
  {
    id: "atlas-inbox-4",
    customer: "Danish Iqbal",
    channel: "Messenger",
    subject: "Personal training price",
    time: "Yesterday, 20:03",
    intent: "price",
    confidence: 91,
    signals: ["price", "personal training", "12 sessions"],
    priority: "Normal",
    priorityReason: "He named the exact pack; quote it and ask about his goal.",
    nextStep: "Quote the 12-session pack and ask what he is training for.",
    owner: "Abdul Moeed",
    status: "Needs reply",
    messages: [
      customer("Hello, what is the price for personal training? I saw a pack of 12 sessions mentioned.", "20:03"),
    ],
    draft:
      "Hello Danish, the 12-session personal training pack is Rs 48,000, and it includes a written plan from your coach. What are you mainly training for — strength, weight loss, or general fitness? That helps us match you with the right coach.",
  },
  {
    id: "atlas-inbox-5",
    customer: "Zainab Tariq",
    channel: "WhatsApp",
    subject: "Gym too crowded at 7 PM",
    time: "Yesterday, 19:26",
    intent: "complaint",
    confidence: 88,
    signals: ["crowded", "wait", "every evening"],
    priority: "Normal",
    priorityReason: "A regular member frustrated at peak hour; worth a personal answer, not a template.",
    nextStep: "Acknowledge it, suggest quieter hours, and note the feedback for the floor team.",
    owner: "Rana Umer Hassan",
    status: "Replied",
    messages: [
      customer("The gym is too crowded at 7 PM every evening now. I wait for every machine. Is anything being done?", "19:26"),
      business("Zainab, thank you for telling us plainly — 7 PM is our busiest hour and we know it. We have added a second squat rack this month, and the floor is much quieter after 8:30 PM if that ever suits your routine. I have also passed your note to the floor team.", "19:48"),
    ],
    draft:
      "Zainab, thank you for telling us plainly — 7 PM is our busiest hour and we know it. We have added a second squat rack this month, and the floor is much quieter after 8:30 PM if that ever suits your routine. I have also passed your note to the floor team.",
  },
  {
    id: "atlas-inbox-6",
    customer: "Hamza Sheikh",
    channel: "Messenger",
    subject: "Guest pass for a friend",
    time: "Monday, 17:12",
    intent: "general",
    confidence: 80,
    signals: ["guest pass", "friend", "weekend"],
    priority: "Low",
    priorityReason: "No urgency; a friendly yes may bring in a new member.",
    nextStep: "Confirm the guest pass and ask for the friend's name.",
    owner: "Abdul Moeed",
    status: "Closed",
    messages: [
      customer("Can I bring a friend on a guest pass this weekend?", "17:12"),
      business("Hi Hamza, yes — your annual membership includes guest passes. Send me your friend's name and which day, and I will add them at the front desk.", "17:30"),
      customer("Saturday, name is Ali Raza. Thanks!", "17:41"),
    ],
    draft:
      "Hi Hamza, yes — your annual membership includes guest passes. Send me your friend's name and which day, and I will add them at the front desk.",
  },
];

export function seedConversations(tenantId: string): Conversation[] {
  if (tenantId === "cedar-and-co") return CEDAR_CONVERSATIONS;
  if (tenantId === "bloom-dental") return BLOOM_CONVERSATIONS;
  if (tenantId === "atlas-fitness") return ATLAS_CONVERSATIONS;
  return [
    {
      id: "generic-inbox-1",
      customer: "Your first customer",
      channel: "Email",
      subject: "How much does the standard package cost?",
      time: "Today, 09:00",
      unread: true,
      intent: "price",
      confidence: 90,
      signals: ["how much", "cost"],
      priority: "Normal",
      priorityReason: "A direct price question is the easiest kind to answer well and quickly.",
      nextStep: "Quote the standard package and offer a short call.",
      owner: "Husnain Sattar",
      status: "Needs reply",
      messages: [
        customer("Hello, how much does your standard package cost, and what is included?", "09:00"),
      ],
      draft:
        "Hello, thank you for asking. Our standard package is Rs 55,000 and includes the full service with support after delivery. If you tell me a little about what you need it for, I can confirm it is the right fit before you decide.\n\nBest regards",
    },
    {
      id: "generic-inbox-2",
      customer: "A returning customer",
      channel: "Email",
      subject: "Can we move our call to Friday?",
      time: "Yesterday, 14:15",
      intent: "booking",
      confidence: 87,
      signals: ["move", "call", "Friday"],
      priority: "Low",
      priorityReason: "A simple reschedule with days to spare.",
      nextStep: "Confirm Friday and send a new invite.",
      owner: "Husnain Sattar",
      status: "Replied",
      messages: [
        customer("Something has come up — can we move our call to Friday instead?", "14:15"),
        business("Of course, Friday works. I have moved the call and sent a fresh invite — see you then.", "14:32"),
      ],
      draft:
        "Of course, Friday works. I have moved the call and sent a fresh invite — see you then.",
    },
  ];
}

// ---------------------------------------------------------------------------
// Reading a new message: the same transparent keyword read the SuperAgent
// uses, so a simulated message gets an intent, signals and a priority the
// visitor can inspect instead of a black box.
// ---------------------------------------------------------------------------

const INTENT_KEYWORDS: Record<IntentKey, string[]> = {
  complaint: ["complaint", "not happy", "broken", "scratch", "damaged", "pain", "urgent", "crowded", "refund", "worse", "disappointed"],
  price: ["price", "cost", "how much", "rate", "quote", "discount", "charges", "fee"],
  delivery: ["deliver", "delivery", "shipping", "dispatch", "arrive", "courier"],
  booking: ["book", "appointment", "reschedule", "move", "slot", "visit", "schedule", "timing"],
  membership: ["membership", "freeze", "renew", "cancel my", "guest pass", "seats"],
  product: ["size", "colour", "color", "available", "options", "custom", "material", "classes"],
  general: [],
};

export interface MessageRead {
  intent: IntentKey;
  confidence: number;
  signals: string[];
  priority: Priority;
  priorityReason: string;
  nextStep: string;
}

export function readMessage(text: string): MessageRead {
  const lower = text.toLowerCase();
  let best: IntentKey = "general";
  let bestSignals: string[] = [];
  for (const intent of Object.keys(INTENT_KEYWORDS) as IntentKey[]) {
    const matched = INTENT_KEYWORDS[intent].filter((word) =>
      lower.includes(word),
    );
    if (matched.length > bestSignals.length) {
      best = intent;
      bestSignals = matched;
    }
  }

  const urgent = ["urgent", "today", "asap", "pain", "immediately"].some(
    (word) => lower.includes(word),
  );
  const priority: Priority =
    best === "complaint" || urgent ? "High" : best === "general" ? "Low" : "Normal";

  const nextSteps: Record<IntentKey, string> = {
    price: "Quote from the catalogue, then offer a proposal.",
    delivery: "Confirm the delivery window and area before promising a date.",
    booking: "Offer real open slots and hold the one they pick.",
    complaint: "Apologise first, then offer a concrete fix with a date.",
    product: "Answer the question, then invite the next step.",
    membership: "Confirm what their plan allows before changing anything.",
    general: "Answer plainly and ask what they need next.",
  };

  return {
    intent: best,
    confidence:
      best === "general" ? 55 : Math.min(96, 72 + bestSignals.length * 8),
    signals: bestSignals,
    priority,
    priorityReason:
      priority === "High"
        ? "Complaint or urgent wording — this should not wait behind routine messages."
        : priority === "Low"
          ? "No date or buying signal attached; answer well, no rush."
          : "A clear question with intent to act; a prompt answer keeps them with you.",
    nextStep: nextSteps[best],
  };
}

export type ReplyTone = "Friendly" | "Formal" | "Short";

export const REPLY_TONES: ReplyTone[] = ["Friendly", "Formal", "Short"];

function firstName(customer: string): string {
  return customer.replace(/^The\s+/i, "").split(/\s+/)[0] ?? customer;
}

/**
 * A fresh draft in the chosen tone, built from the agent's read of the
 * conversation. Seeded conversations ship with hand-written drafts; this
 * is for rewriting one, or for a message the visitor simulated.
 */
export function draftReply(
  businessName: string,
  conversation: Pick<Conversation, "customer" | "channel" | "intent" | "subject">,
  tone: ReplyTone,
): string {
  const name = firstName(conversation.customer);
  const bodies: Record<IntentKey, string> = {
    price:
      "thank you for asking about the price. I will quote you from our current catalogue so the number you see is the number you pay, and I can put it in a short proposal if that helps.",
    delivery:
      "thank you for checking on delivery. We can confirm the delivery window for your area before you commit to anything, and our own team places everything for you.",
    booking:
      "of course, we can arrange that. Tell me which day suits you best and I will hold a slot for you straight away.",
    complaint:
      "I am sorry about this — it is not the experience we want for you. Tell me a little more and I will arrange a fix with a clear date, at no cost to you.",
    product:
      "thank you for asking. Yes, we can help with that, and I am happy to share the options so you can pick what fits.",
    membership:
      "thank you for checking. I will confirm exactly what your plan allows and set it up for you — nothing changes until you say yes.",
    general:
      "thank you for getting in touch. Tell me a little more about what you need and I will point you to the right option.",
  };
  const body = bodies[conversation.intent];

  if (tone === "Short") {
    return `Hi ${name}, ${body} Shall I go ahead?`;
  }
  if (tone === "Formal") {
    const greeting = conversation.channel === "Email" ? `Dear ${name},` : `Assalamualaikum ${name},`;
    const signOff =
      conversation.channel === "Email"
        ? `\n\nBest regards,\n${businessName}`
        : `\n\nRegards,\n${businessName}`;
    return `${greeting}\n\n${body[0].toUpperCase()}${body.slice(1)} Please let me know how you would like to proceed.${signOff}`;
  }
  const signOff =
    conversation.channel === "Email" ? `\n\nBest regards,\n${businessName}` : "";
  return `Hi ${name}, ${body} Just reply here and I will take it from there.${signOff}`;
}

export interface ReplyCheck {
  label: string;
  ok: boolean;
  note: string;
}

/** Checks the agent runs on a draft before a human is asked to approve it. */
export function checkReply(
  conversation: Pick<Conversation, "customer" | "channel">,
  draft: string,
  connectedChannels: string[],
): ReplyCheck[] {
  const text = draft.trim();
  const lower = text.toLowerCase();
  const name = firstName(conversation.customer).toLowerCase();
  const risky = ["guarantee", "guaranteed", "free of cost forever", "100%"].filter(
    (word) => lower.includes(word),
  );
  const chatChannel = conversation.channel !== "Email";
  return [
    {
      label: "Answers the customer",
      ok: text.length >= 40,
      note:
        text.length >= 40
          ? "Long enough to actually answer, not just acknowledge."
          : "Very short — check it answers the question before sending.",
    },
    {
      label: "Personal, not a template",
      ok: lower.includes(name),
      note: lower.includes(name)
        ? `Addresses ${firstName(conversation.customer)} by name.`
        : "No name in the reply; adding one reads far less like a template.",
    },
    {
      label: chatChannel ? "Fits a chat message" : "Email sign-off",
      ok: chatChannel
        ? text.length <= 600
        : lower.includes("regards") || lower.includes("thank you"),
      note: chatChannel
        ? text.length <= 600
          ? `${text.length} characters — readable in one ${conversation.channel} message.`
          : `${text.length} characters is long for ${conversation.channel}; consider trimming.`
        : "Signed off properly for email.",
    },
    {
      label: "No promises it cannot keep",
      ok: risky.length === 0 && !text.includes("["),
      note:
        risky.length > 0
          ? `Contains "${risky[0]}" — the approver will see this flagged.`
          : text.includes("[")
            ? "Still has a bracketed placeholder to fill in."
            : "No guarantees or placeholders the business would have to honour blindly.",
    },
    {
      label: "Channel connected",
      ok: connectedChannels.includes(conversation.channel),
      note: connectedChannels.includes(conversation.channel)
        ? `${conversation.channel} is connected for this workspace, so the reply can go out on it.`
        : `${conversation.channel} is not connected for this workspace yet.`,
    },
    {
      label: "UC-10 approval",
      ok: true,
      note: "A human approves the reply before it is sent to the customer.",
    },
  ];
}
