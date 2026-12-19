// Lead agent model for the Nexora Agent Playground (Day 4).
//
// In the real Nexora platform the Marketing Lead agent collects enquiries
// from the connected channels (WhatsApp, Instagram, Messenger, Email),
// scores each lead on fit and recent activity, and ranks who the team
// should contact first. Scoring itself is internal, so it needs no
// approval; the outbound follow-up it recommends still passes the UC-10
// human approval gate before anything reaches a customer.
//
// This playground version mirrors that shape in the browser: seeded demo
// leads per workspace and a transparent points-based score, so every
// number on screen can be explained signal by signal. No API keys, no
// external calls, no real business data.

export type LeadStatus = "New" | "Qualified" | "Contacted" | "Nurture";
export type LeadGrade = "Hot" | "Warm" | "Cold";

export interface LeadSignal {
  label: string;
  /** Points this signal adds to (or takes from) the score. */
  points: number;
}

export interface Lead {
  id: string;
  name: string;
  /** The lead's business or context, e.g. "Harbour Hotel, 40 rooms". */
  business: string;
  /** Channel the enquiry arrived on. */
  source: "WhatsApp" | "Instagram" | "Messenger" | "Email" | "Website form";
  interest: string;
  status: LeadStatus;
  /** Team member who owns the follow-up. */
  owner: string;
  /** Days since the lead last did something. */
  daysAgo: number;
  signals: LeadSignal[];
}

/** Signals a visitor can tick when adding a lead by hand in the demo. */
export const SCORING_SIGNALS: LeadSignal[] = [
  { label: "Asked for a price or quotation", points: 25 },
  { label: "Budget confirmed", points: 20 },
  { label: "Replied within a day", points: 18 },
  { label: "Repeat enquiry", points: 15 },
  { label: "Matches the target customer profile", points: 14 },
  { label: "Gave a timeline to buy", points: 12 },
  { label: "Just browsing, no clear need yet", points: -12 },
  { label: "No reply for over a week", points: -15 },
];

export function leadScore(lead: Lead): number {
  const total = lead.signals.reduce((sum, signal) => sum + signal.points, 0);
  return Math.max(4, Math.min(98, total));
}

export function leadGrade(score: number): LeadGrade {
  if (score >= 75) return "Hot";
  if (score >= 50) return "Warm";
  return "Cold";
}

/** What the agent recommends doing next, by grade. */
export function recommendedAction(lead: Lead): string {
  const grade = leadGrade(leadScore(lead));
  if (grade === "Hot") {
    return "Hand to Sales now. The follow-up message is drafted by the Inbox agent and waits for a human in the UC-10 approval queue before it is sent.";
  }
  if (grade === "Warm") {
    return "Keep warm: send the price list or a short answer to their question, then re-score when they reply. Outbound messages still pass UC-10 approval.";
  }
  return "Nurture, do not chase. Add to the next campaign audience and let the agent re-score if they engage again.";
}

export function lastActivityLabel(daysAgo: number): string {
  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  return `${daysAgo} days ago`;
}

// Seeded demo leads, one list per workspace so switching tenant shows a
// different pipeline (each tenant is isolated in the real platform too).
// Husnain Sattar is the main demo user and owns the top leads; the other
// owners come after him. All lead names and businesses are fictional.

const CEDAR_LEADS: Lead[] = [
  {
    id: "cedar-1",
    name: "Mariam Tariq",
    business: "Harbour Hotel — 40 rooms",
    source: "WhatsApp",
    interest: "Bedroom furniture for a full floor refit",
    status: "Qualified",
    owner: "Husnain Sattar",
    daysAgo: 0,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Budget confirmed", points: 20 },
      { label: "Replied within a day", points: 18 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Gave a timeline to buy", points: 12 },
    ],
  },
  {
    id: "cedar-2",
    name: "Danish Iqbal",
    business: "New café on Canal Road",
    source: "Instagram",
    interest: "12 dining tables and chairs",
    status: "New",
    owner: "Husnain Sattar",
    daysAgo: 1,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Replied within a day", points: 18 },
      { label: "Repeat enquiry", points: 15 },
      { label: "Matches the target customer profile", points: 14 },
    ],
  },
  {
    id: "cedar-3",
    name: "Sarah Emmanuel",
    business: "Home buyer, DHA",
    source: "Website form",
    interest: "Three-seater sofa, fabric options",
    status: "Contacted",
    owner: "Rana Umer Hassan",
    daysAgo: 2,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Gave a timeline to buy", points: 12 },
      { label: "Replied within a day", points: 18 },
      { label: "No reply for over a week", points: -15 },
    ],
  },
  {
    id: "cedar-4",
    name: "Bilal Ahmed",
    business: "Office manager, logistics firm",
    source: "Email",
    interest: "Workstations for 8 staff",
    status: "New",
    owner: "Husnain Sattar",
    daysAgo: 3,
    signals: [
      { label: "Matches the target customer profile", points: 14 },
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Just browsing, no clear need yet", points: -12 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
  {
    id: "cedar-5",
    name: "Fatima Noor",
    business: "Home buyer, Johar Town",
    source: "Messenger",
    interest: "Wardrobe prices",
    status: "Nurture",
    owner: "Abdul Moeed",
    daysAgo: 9,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Just browsing, no clear need yet", points: -12 },
      { label: "No reply for over a week", points: -15 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
  {
    id: "cedar-6",
    name: "Usman Khalid",
    business: "Student, hostel room",
    source: "Instagram",
    interest: "Single bed frame",
    status: "Nurture",
    owner: "Rana Umer Hassan",
    daysAgo: 6,
    signals: [
      { label: "Matches the target customer profile", points: 14 },
      { label: "Just browsing, no clear need yet", points: -12 },
      { label: "Asked for a price or quotation", points: 25 },
      { label: "No reply for over a week", points: -15 },
    ],
  },
];

const ATLAS_LEADS: Lead[] = [
  {
    id: "atlas-1",
    name: "Areeba Shah",
    business: "Corporate wellness, tech firm (60 staff)",
    source: "Email",
    interest: "Group membership for the whole office",
    status: "Qualified",
    owner: "Husnain Sattar",
    daysAgo: 0,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Budget confirmed", points: 20 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Gave a timeline to buy", points: 12 },
      { label: "Replied within a day", points: 18 },
    ],
  },
  {
    id: "atlas-2",
    name: "Hamza Raza",
    business: "Individual, near the club",
    source: "WhatsApp",
    interest: "Personal training package",
    status: "New",
    owner: "Husnain Sattar",
    daysAgo: 1,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Replied within a day", points: 18 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
  {
    id: "atlas-3",
    name: "Noor Fatima",
    business: "Individual, student discount query",
    source: "Instagram",
    interest: "Monthly membership",
    status: "Contacted",
    owner: "Abdul Moeed",
    daysAgo: 2,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Replied within a day", points: 18 },
      { label: "Just browsing, no clear need yet", points: -12 },
    ],
  },
  {
    id: "atlas-4",
    name: "Ali Hassan",
    business: "School sports department",
    source: "Messenger",
    interest: "Off-peak hall hire",
    status: "New",
    owner: "Rana Umer Hassan",
    daysAgo: 4,
    signals: [
      { label: "Matches the target customer profile", points: 14 },
      { label: "Gave a timeline to buy", points: 12 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
  {
    id: "atlas-5",
    name: "Zainab Tariq",
    business: "Individual",
    source: "Website form",
    interest: "Trial session",
    status: "Nurture",
    owner: "Husnain Sattar",
    daysAgo: 8,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "No reply for over a week", points: -15 },
      { label: "Just browsing, no clear need yet", points: -12 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
];

const BLOOM_LEADS: Lead[] = [
  {
    id: "bloom-1",
    name: "Imran Sheikh",
    business: "Family of five, regular check-ups",
    source: "WhatsApp",
    interest: "Family dental plan",
    status: "Qualified",
    owner: "Husnain Sattar",
    daysAgo: 0,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Replied within a day", points: 18 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Gave a timeline to buy", points: 12 },
    ],
  },
  {
    id: "bloom-2",
    name: "Hira Aslam",
    business: "Individual",
    source: "Instagram",
    interest: "Teeth whitening",
    status: "New",
    owner: "Husnain Sattar",
    daysAgo: 1,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
  {
    id: "bloom-3",
    name: "Omar Farooq",
    business: "Company HR, staff cover",
    source: "Email",
    interest: "Annual staff dental cover",
    status: "Contacted",
    owner: "Rana Umer Hassan",
    daysAgo: 5,
    signals: [
      { label: "Budget confirmed", points: 20 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "No reply for over a week", points: -15 },
      { label: "Asked for a price or quotation", points: 25 },
    ],
  },
  {
    id: "bloom-4",
    name: "Mahnoor Ali",
    business: "Individual",
    source: "Messenger",
    interest: "Braces consultation",
    status: "Nurture",
    owner: "Abdul Moeed",
    daysAgo: 10,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Just browsing, no clear need yet", points: -12 },
      { label: "No reply for over a week", points: -15 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
];

// A workspace created on the sign-up screen has no seeded pipeline yet, so
// it gets a small generic list to try the scoring with.
const GENERIC_LEADS: Lead[] = [
  {
    id: "generic-1",
    name: "Example Lead",
    business: "A business like yours",
    source: "WhatsApp",
    interest: "Asked about your main service",
    status: "New",
    owner: "Husnain Sattar",
    daysAgo: 0,
    signals: [
      { label: "Asked for a price or quotation", points: 25 },
      { label: "Replied within a day", points: 18 },
      { label: "Matches the target customer profile", points: 14 },
    ],
  },
  {
    id: "generic-2",
    name: "Second Example",
    business: "Another enquiry",
    source: "Email",
    interest: "General question, no timeline yet",
    status: "Nurture",
    owner: "Husnain Sattar",
    daysAgo: 7,
    signals: [
      { label: "Just browsing, no clear need yet", points: -12 },
      { label: "Matches the target customer profile", points: 14 },
      { label: "Repeat enquiry", points: 15 },
    ],
  },
];

export function seedLeads(tenantId: string): Lead[] {
  if (tenantId === "cedar-and-co") return CEDAR_LEADS;
  if (tenantId === "atlas-fitness") return ATLAS_LEADS;
  if (tenantId === "bloom-dental") return BLOOM_LEADS;
  return GENERIC_LEADS;
}
