// Approval queue model for the Nexora Agent Playground (Day 11).
//
// UC-10 is the rule the whole platform hangs on: a micro-agent may draft
// anything, but a critical outbound action — a customer message, a
// proposal, a campaign, a shared follow-up — does not leave the business
// until a human approves it. The human can approve as drafted, edit the
// draft first, or reject it with a note. Every decision is written to an
// audit log so the workspace can see who let what out, and when.
//
// This playground version mirrors that queue in the browser: seeded
// requests per workspace, only from agents that workspace has on its
// plan, with the reason each one needs a human and the checks run before
// it reached the queue. No API keys, no external calls, no real data.

export type ApprovalStatus = "Pending" | "Approved" | "Rejected";
export type Department = "Marketing" | "Sales" | "Operations";
export type Risk = "High" | "Normal";

export const APPROVAL_STATUSES: ApprovalStatus[] = [
  "Pending",
  "Approved",
  "Rejected",
];

export const DEPARTMENTS: Department[] = ["Marketing", "Sales", "Operations"];

export interface ApprovalRequest {
  id: string;
  title: string;
  department: Department;
  /** Micro-agent that drafted the action, e.g. "Proposal Agent". */
  agent: string;
  /** Where it would go out: WhatsApp, Instagram, Messenger or Email. */
  channel: string;
  recipient: string;
  /** The exact text a human is being asked to let out. */
  body: string;
  /** Why this needs a human instead of going out on its own. */
  why: string;
  risk: Risk;
  /** Checks the agent ran before queueing it. */
  checks: string[];
  requestedBy: string;
  /** Short label such as "Today, 09:40" — demo times, not real ones. */
  time: string;
  status: ApprovalStatus;
  /** True for requests simulated in this browser. */
  mine?: boolean;
}

export interface ApprovalCheck {
  label: string;
  ok: boolean;
  detail: string;
}

const RISKY_PROMISES = [
  "guarantee",
  "guaranteed",
  "100%",
  "free forever",
  "never expires",
  "lowest price anywhere",
];

// Checks re-run live on the edited draft, so a human sees what their edit
// changed before they approve it.
export function checkDraft(body: string, recipient: string): ApprovalCheck[] {
  const text = body.trim();
  const lower = text.toLowerCase();
  const risky = RISKY_PROMISES.filter((phrase) => lower.includes(phrase));
  const placeholder = /\[[^\]]+\]|TODO|XXX|lorem/i.test(text);
  const firstName = recipient.split(/\s+/)[0]?.toLowerCase() ?? "";
  return [
    {
      label: "Has something to send",
      ok: text.length >= 20,
      detail:
        text.length >= 20
          ? `${text.length} characters drafted.`
          : "Under 20 characters — too thin to send.",
    },
    {
      label: "No placeholders left",
      ok: !placeholder,
      detail: placeholder
        ? "A bracketed placeholder or TODO is still in the text."
        : "No [placeholders] or TODOs in the draft.",
    },
    {
      label: "No promises it cannot keep",
      ok: risky.length === 0,
      detail:
        risky.length === 0
          ? "No guarantees or absolute claims."
          : `Risky wording found: ${risky.join(", ")}.`,
    },
    {
      label: "Reads as written for this recipient",
      ok: firstName.length > 2 && lower.includes(firstName),
      detail:
        firstName.length > 2 && lower.includes(firstName)
          ? `Addresses ${recipient.split(/\s+/)[0]} by name.`
          : "Does not name the recipient — fine for a public post, weak for a direct message.",
    },
  ];
}

// Seeded queues, one per workspace, only from agents on that workspace's
// plan. Husnain Sattar is the main demo user and requested the first
// items; the other names come after him. Every business, customer and
// message here is fictional demo data.

const CEDAR_REQUESTS: ApprovalRequest[] = [
  {
    id: "cedar-approval-1",
    title: "Send proposal — 6-seater dining set",
    department: "Sales",
    agent: "Proposal Agent",
    channel: "Email",
    recipient: "Mariam Khalid",
    body: "Assalamualaikum Mariam, thank you for visiting Cedar & Co. Your proposal for the 6-seater sheesham dining set is Rs 284,000 including delivery and assembly in DHA, with a 10% discount applied and prices held for 14 days. Delivery is 3–5 working days once you confirm. Happy to adjust the finish if you would like a lighter stain.",
    why: "A priced proposal with a discount is a commercial commitment, so UC-10 holds it for a human.",
    risk: "High",
    checks: ["Catalogue pricing", "Discount within policy", "Validity stated"],
    requestedBy: "Husnain Sattar",
    time: "Today, 09:40",
    status: "Pending",
  },
  {
    id: "cedar-approval-2",
    title: "Reply — delivery timing question",
    department: "Sales",
    agent: "Inbox Agent",
    channel: "WhatsApp",
    recipient: "Mariam Khalid",
    body: "Hi Mariam, yes — once the proposal is confirmed we can deliver the dining set to DHA within 3–5 working days, and assembly is included. I will confirm the exact day as soon as the workshop slot is booked.",
    why: "An outbound customer message promising a delivery window needs approval before it is sent.",
    risk: "Normal",
    checks: ["Intent read: delivery", "Channel connected", "No date promised"],
    requestedBy: "Husnain Sattar",
    time: "Today, 09:52",
    status: "Pending",
  },
  {
    id: "cedar-approval-3",
    title: "Publish post — winter reading corner",
    department: "Marketing",
    agent: "Content Agent",
    channel: "Instagram",
    recipient: "Cedar & Co. followers",
    body: "A corner, a chair, a lamp, and nowhere else to be. Our reading-corner set pairs the low-back sheesham chair with a side table sized for a book and a cup of chai. Come and sit in it at the showroom this week. #CedarAndCo #Sheesham #ReadingCorner",
    why: "Publishing to a public channel is outbound and hard to take back, so a human signs it off.",
    risk: "Normal",
    checks: ["Brand voice", "Avoid-list clear", "Hashtags present"],
    requestedBy: "Ayesha Rahman",
    time: "Today, 10:15",
    status: "Pending",
  },
  {
    id: "cedar-approval-4",
    title: "Follow up hot lead — office fit-out",
    department: "Marketing",
    agent: "Lead Agent",
    channel: "WhatsApp",
    recipient: "Bilal Ahmed",
    body: "Hello Bilal, following up on the office fit-out enquiry — 12 workstations and a meeting table. I can share a priced layout this week if you send the room measurements. Would Thursday suit for a short call?",
    why: "First contact with a scored hot lead goes out in the business's name, so it waits for approval.",
    risk: "Normal",
    checks: ["Lead score 86 (Hot)", "Channel connected", "One clear ask"],
    requestedBy: "Husnain Sattar",
    time: "Yesterday, 16:20",
    status: "Approved",
  },
];

const BLOOM_REQUESTS: ApprovalRequest[] = [
  {
    id: "bloom-approval-1",
    title: "Reply — reschedule hygiene appointment",
    department: "Sales",
    agent: "Inbox Agent",
    channel: "WhatsApp",
    recipient: "Fatima Noor",
    body: "Hello Fatima, of course — we can move your hygiene appointment from Tuesday to Thursday at 11:30 AM with Dr. Sana. Please reply YES to confirm, and arrive ten minutes early for your updated medical form.",
    why: "Confirming a new appointment time commits the clinic's diary, so a human approves it first.",
    risk: "Normal",
    checks: ["Intent read: booking", "Slot free in diary", "Channel connected"],
    requestedBy: "Husnain Sattar",
    time: "Today, 08:47",
    status: "Pending",
  },
  {
    id: "bloom-approval-2",
    title: "Share meeting follow-up — sterilisation rota",
    department: "Operations",
    agent: "Meeting Agent",
    channel: "Email",
    recipient: "Bloom clinical team",
    body: "Team, from this morning's huddle: the sterilisation rota moves to two named owners per shift from Monday, the autoclave log is checked at close every day, and Husnain Sattar will order the replacement pouches by Friday. Full notes are attached.",
    why: "Sharing decisions and action items with the whole team is an outbound action under UC-10.",
    risk: "Normal",
    checks: ["Decisions listed", "Owners named", "Due days stated"],
    requestedBy: "Husnain Sattar",
    time: "Today, 10:02",
    status: "Pending",
  },
  {
    id: "bloom-approval-3",
    title: "Reply — whitening price question",
    department: "Sales",
    agent: "Inbox Agent",
    channel: "Email",
    recipient: "Omar Sheikh",
    body: "Dear Omar, thank you for asking about teeth whitening. A single in-clinic session is Rs 25,000 and includes a sensitivity check first; results vary, so the dentist will confirm suitability at your visit. Would you like us to book the check?",
    why: "A price quoted to a patient, with a clinical caveat, needs a human eye before it goes out.",
    risk: "High",
    checks: ["Price from fee guide", "Suitability caveat", "No outcome promised"],
    requestedBy: "Dr. Sana Iqbal",
    time: "Yesterday, 15:31",
    status: "Pending",
  },
  {
    id: "bloom-approval-4",
    title: "Reply — aftercare instructions",
    department: "Sales",
    agent: "Inbox Agent",
    channel: "WhatsApp",
    recipient: "Hira Aslam",
    body: "Hi Hira, after today's filling please avoid very hot food until the numbness wears off, and call us if the bite feels high tomorrow. Your review is booked for next week.",
    why: "Clinical aftercare advice is exactly the kind of message UC-10 keeps a human in front of.",
    risk: "High",
    checks: ["Matches aftercare sheet", "Escalation route given"],
    requestedBy: "Husnain Sattar",
    time: "Yesterday, 12:05",
    status: "Approved",
  },
];

const ATLAS_REQUESTS: ApprovalRequest[] = [
  {
    id: "atlas-approval-1",
    title: "Schedule campaign — January restart",
    department: "Marketing",
    agent: "Campaign Agent",
    channel: "WhatsApp, Instagram, Email",
    recipient: "Lapsed members (412 people)",
    body: "January restart at Atlas: returning members get their first month at half price when they rejoin before the 15th, with a free fitness assessment included. Five touches over seven days across WhatsApp, Instagram and Email, ending with a follow-up on day 7.",
    why: "A multi-channel campaign to 412 people with a price offer is the highest-blast-radius action an agent can take.",
    risk: "High",
    checks: ["Channels connected", "Touches spaced", "Follow-up included"],
    requestedBy: "Husnain Sattar",
    time: "Today, 09:18",
    status: "Pending",
  },
  {
    id: "atlas-approval-2",
    title: "Publish post — 6 AM strength class",
    department: "Marketing",
    agent: "Content Agent",
    channel: "Instagram",
    recipient: "Atlas Fitness followers",
    body: "The 6 AM crew does not negotiate with the snooze button. Strength foundations, coached in small groups, Monday to Friday. First session is on us — book at the front desk. #AtlasFitness #StrengthTraining",
    why: "A public post offering a free session needs sign-off before it is published.",
    risk: "Normal",
    checks: ["Brand voice", "Avoid-list clear", "Call to action present"],
    requestedBy: "Mahnoor Tariq",
    time: "Today, 10:44",
    status: "Pending",
  },
  {
    id: "atlas-approval-3",
    title: "Reply — membership freeze request",
    department: "Sales",
    agent: "Inbox Agent",
    channel: "Messenger",
    recipient: "Danish Ali",
    body: "Hi Danish, sorry to hear about the injury. We can freeze your membership for up to two months at no charge while you recover — just reply here and we will apply it from this month. Wishing you a quick recovery.",
    why: "Freezing a membership changes billing, so the reply waits for a human under UC-10.",
    risk: "High",
    checks: ["Intent read: membership", "Freeze policy matched", "Channel connected"],
    requestedBy: "Husnain Sattar",
    time: "Today, 11:07",
    status: "Pending",
  },
  {
    id: "atlas-approval-4",
    title: "Share meeting follow-up — class timetable",
    department: "Operations",
    agent: "Meeting Agent",
    channel: "Email",
    recipient: "Atlas coaching team",
    body: "Coaches, from today's planning meeting: the evening spin class moves to 7 PM from next week, Husnain Sattar will confirm cover for Saturday's open mat by Thursday, and the new timetable goes to members once approved.",
    why: "Sharing timetable changes with the coaching team is outbound and affects members, so it is queued.",
    risk: "Normal",
    checks: ["Decisions listed", "Owners named", "Due days stated"],
    requestedBy: "Husnain Sattar",
    time: "Yesterday, 17:40",
    status: "Rejected",
  },
  {
    id: "atlas-approval-5",
    title: "Follow up hot lead — corporate membership",
    department: "Marketing",
    agent: "Lead Agent",
    channel: "Email",
    recipient: "Zainab Qureshi",
    body: "Hello Zainab, following up on corporate memberships for your team of 18. I can put together per-person pricing with off-peak and full-access options this week — would a short call on Wednesday help?",
    why: "First contact with a scored hot lead goes out in the business's name, so it waits for approval.",
    risk: "Normal",
    checks: ["Lead score 91 (Hot)", "Channel connected", "One clear ask"],
    requestedBy: "Ali Hamza",
    time: "Yesterday, 14:12",
    status: "Approved",
  },
];

const GENERIC_REQUESTS: ApprovalRequest[] = [
  {
    id: "generic-approval-1",
    title: "Reply — opening hours question",
    department: "Sales",
    agent: "Inbox Agent",
    channel: "WhatsApp",
    recipient: "First customer",
    body: "Hello, thanks for messaging us. We are open Monday to Saturday, 10 AM to 8 PM, and closed on Sundays. Is there anything specific you would like us to prepare for your visit?",
    why: "Even a simple outbound reply passes UC-10 until the workspace trusts the agent with more.",
    risk: "Normal",
    checks: ["Hours from knowledge base", "Channel connected"],
    requestedBy: "Husnain Sattar",
    time: "Today, 09:05",
    status: "Pending",
  },
  {
    id: "generic-approval-2",
    title: "Publish post — welcome to the workspace",
    department: "Marketing",
    agent: "Content Agent",
    channel: "Instagram",
    recipient: "Your followers",
    body: "We are open, and this space is ours to build in public. Follow along for what we are making, who it is for, and how to reach us. Questions welcome in the comments.",
    why: "Publishing to a public channel is outbound and hard to take back, so a human signs it off.",
    risk: "Normal",
    checks: ["Brand voice", "Call to action present"],
    requestedBy: "Husnain Sattar",
    time: "Yesterday, 18:22",
    status: "Pending",
  },
];

export function seedRequests(tenantId: string): ApprovalRequest[] {
  if (tenantId === "cedar-and-co") return CEDAR_REQUESTS;
  if (tenantId === "bloom-dental") return BLOOM_REQUESTS;
  if (tenantId === "atlas-fitness") return ATLAS_REQUESTS;
  return GENERIC_REQUESTS;
}

// One-tap simulated requests, so the queue can be refilled after it is
// cleared. They rotate; each arrives Pending, exactly like a real agent
// action hitting the UC-10 gate.
const SIMULATED: Array<Omit<ApprovalRequest, "id" | "status" | "mine">> = [
  {
    title: "Reply — price question from a new enquiry",
    department: "Sales",
    agent: "Inbox Agent",
    channel: "WhatsApp",
    recipient: "New enquiry",
    body: "Hello, thanks for asking. The option you mentioned starts at the price listed on our page, and I can confirm the exact figure once I know which size you need. Which one were you looking at?",
    why: "A price-related reply to a customer is held for approval under UC-10.",
    risk: "Normal",
    checks: ["Intent read: price", "No figure invented", "Channel connected"],
    requestedBy: "Husnain Sattar",
    time: "Just now",
  },
  {
    title: "Publish post — behind the scenes",
    department: "Marketing",
    agent: "Content Agent",
    channel: "Instagram",
    recipient: "Your followers",
    body: "A quiet look at the work before the doors open — the part customers rarely see and the part we are proudest of. More of this, every week.",
    why: "Publishing to a public channel is outbound and hard to take back, so a human signs it off.",
    risk: "Normal",
    checks: ["Brand voice", "Avoid-list clear"],
    requestedBy: "Husnain Sattar",
    time: "Just now",
  },
  {
    title: "Share meeting follow-up — weekly sync",
    department: "Operations",
    agent: "Meeting Agent",
    channel: "Email",
    recipient: "The team",
    body: "Team, from today's sync: priorities for the week are agreed, owners are named against each action, and anything blocked gets raised by Wednesday. Full notes are attached.",
    why: "Sharing decisions and action items with the team is an outbound action under UC-10.",
    risk: "Normal",
    checks: ["Decisions listed", "Owners named"],
    requestedBy: "Husnain Sattar",
    time: "Just now",
  },
];

export function simulatedRequest(index: number): ApprovalRequest {
  const template = SIMULATED[index % SIMULATED.length];
  return {
    ...template,
    id: `mine-${Date.now()}`,
    status: "Pending",
    mine: true,
  };
}
