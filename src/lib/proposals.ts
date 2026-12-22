// Proposal agent model for the Nexora Agent Playground (Day 7).
//
// In the real Nexora platform the Sales Proposal agent builds a tailored
// proposal from the business's own services and prices: who it is for,
// what is included, what it costs, and how long the offer stands.
// Sending a proposal is a critical outbound action, so it passes the
// UC-10 human approval gate before it reaches the customer.
//
// This playground version mirrors that shape in the browser: a priced
// catalogue per workspace, a builder with line items and a discount,
// totals worked out in the open, proposal checks, and a board of saved
// proposals. No API keys, no external calls, no real data.

export type ProposalStatus =
  | "Draft"
  | "Waiting approval"
  | "Sent"
  | "Accepted";

export const PROPOSAL_STATUSES: ProposalStatus[] = [
  "Draft",
  "Waiting approval",
  "Sent",
  "Accepted",
];

export const VALIDITY_OPTIONS = [7, 14, 30] as const;
export const DISCOUNT_OPTIONS = [0, 5, 10, 15] as const;

export interface CatalogueItem {
  id: string;
  name: string;
  detail: string;
  /** e.g. "per table", "per month" — shown next to the price. */
  unit: string;
  price: number;
}

export interface ProposalLine {
  itemId: string;
  name: string;
  unit: string;
  unitPrice: number;
  quantity: number;
}

export interface Proposal {
  id: string;
  client: string;
  title: string;
  lines: ProposalLine[];
  discountPercent: number;
  validityDays: number;
  timeline: string;
  status: ProposalStatus;
  owner: string;
  /** True for proposals the visitor built and saved in this browser. */
  mine?: boolean;
}

export interface ProposalTotals {
  subtotal: number;
  discount: number;
  total: number;
}

export function proposalTotals(
  lines: ProposalLine[],
  discountPercent: number,
): ProposalTotals {
  const subtotal = lines.reduce(
    (sum, line) => sum + line.unitPrice * line.quantity,
    0,
  );
  const discount = Math.round((subtotal * discountPercent) / 100);
  return { subtotal, discount, total: subtotal - discount };
}

export function formatRs(amount: number): string {
  return `Rs ${amount.toLocaleString("en-PK")}`;
}

export function catalogue(tenantId: string): CatalogueItem[] {
  if (tenantId === "cedar-and-co") {
    return [
      { id: "cedar-dining", name: "Walnut dining table, seats six", detail: "Solid walnut top, made to order in the workshop.", unit: "per table", price: 185000 },
      { id: "cedar-chair", name: "Dining chair, upholstered", detail: "Matching walnut frame with fabric seat.", unit: "per chair", price: 28500 },
      { id: "cedar-wardrobe", name: "Wardrobe made to measure", detail: "Measured at home, fitted in one visit.", unit: "per wardrobe", price: 240000 },
      { id: "cedar-desk", name: "Study desk with drawers", detail: "Compact desk for a home office corner.", unit: "per desk", price: 92000 },
      { id: "cedar-delivery", name: "Delivery and fitting", detail: "Delivered, placed and levelled by our own team.", unit: "per order", price: 12000 },
    ];
  }
  if (tenantId === "bloom-dental") {
    return [
      { id: "bloom-checkup", name: "Check-up and cleaning", detail: "Examination, scale and polish in one visit.", unit: "per patient", price: 6500 },
      { id: "bloom-whitening", name: "Teeth whitening", detail: "One in-clinic session with shade check.", unit: "per session", price: 38000 },
      { id: "bloom-family", name: "Family dental plan", detail: "Two adults and two children, check-ups included.", unit: "per year", price: 72000 },
      { id: "bloom-aligner", name: "Clear aligner course", detail: "Assessment, trays and review visits included.", unit: "per course", price: 265000 },
    ];
  }
  if (tenantId === "atlas-fitness") {
    return [
      { id: "atlas-monthly", name: "Monthly membership", detail: "Full gym floor and group classes.", unit: "per member / month", price: 9000 },
      { id: "atlas-annual", name: "Annual membership", detail: "Twelve months, two guest passes included.", unit: "per member / year", price: 84000 },
      { id: "atlas-pt", name: "Personal training, 12 sessions", detail: "One-to-one coaching with a written plan.", unit: "per pack", price: 48000 },
      { id: "atlas-corporate", name: "Team membership, 10 seats", detail: "For businesses signing up a whole team.", unit: "per team / month", price: 65000 },
    ];
  }
  return [
    { id: "generic-starter", name: "Starter package", detail: "The basic version of your main service.", unit: "per package", price: 25000 },
    { id: "generic-standard", name: "Standard package", detail: "Your most popular option, with support.", unit: "per package", price: 55000 },
    { id: "generic-support", name: "Monthly support", detail: "Ongoing help after the first delivery.", unit: "per month", price: 15000 },
  ];
}

export function proposalIdeas(tenantId: string): string[] {
  if (tenantId === "cedar-and-co") {
    return [
      "Dining set for a new home",
      "Wardrobes for two bedrooms",
      "Café seating fit-out",
    ];
  }
  if (tenantId === "bloom-dental") {
    return ["Family plan for four", "Whitening before a wedding"];
  }
  if (tenantId === "atlas-fitness") {
    return ["Team membership for an office", "Annual plan with coaching"];
  }
  return ["Starter package proposal", "Standard package proposal"];
}

export function timelineOptions(tenantId: string): string[] {
  if (tenantId === "cedar-and-co") {
    return ["Ready in 3 weeks", "Ready in 5 weeks", "Fitted before Eid"];
  }
  if (tenantId === "bloom-dental") {
    return ["First visit this week", "Course over 6 months"];
  }
  if (tenantId === "atlas-fitness") {
    return ["Starts Monday", "Starts next month"];
  }
  return ["Starts within a week", "Starts next month"];
}

function line(
  tenantId: string,
  itemId: string,
  quantity: number,
): ProposalLine {
  const item = catalogue(tenantId).find((entry) => entry.id === itemId);
  if (!item) throw new Error(`Unknown catalogue item ${itemId}`);
  return {
    itemId: item.id,
    name: item.name,
    unit: item.unit,
    unitPrice: item.price,
    quantity,
  };
}

// Seeded proposals, one list per workspace. Husnain Sattar is the main
// demo user and owns the first proposals; the other owners come after
// him. All clients, prices and numbers are fictional demo data.

const CEDAR_PROPOSALS: Proposal[] = [
  {
    id: "cedar-proposal-1",
    client: "Mariam Khalid",
    title: "Dining set for a new home",
    lines: [line("cedar-and-co", "cedar-dining", 1), line("cedar-and-co", "cedar-chair", 6), line("cedar-and-co", "cedar-delivery", 1)],
    discountPercent: 5,
    validityDays: 14,
    timeline: "Ready in 3 weeks",
    status: "Waiting approval",
    owner: "Husnain Sattar",
  },
  {
    id: "cedar-proposal-2",
    client: "Hilltop Café",
    title: "Café seating fit-out",
    lines: [line("cedar-and-co", "cedar-dining", 8), line("cedar-and-co", "cedar-chair", 32), line("cedar-and-co", "cedar-delivery", 1)],
    discountPercent: 10,
    validityDays: 30,
    timeline: "Ready in 5 weeks",
    status: "Sent",
    owner: "Husnain Sattar",
  },
  {
    id: "cedar-proposal-3",
    client: "Omar Farooq",
    title: "Wardrobes for two bedrooms",
    lines: [line("cedar-and-co", "cedar-wardrobe", 2), line("cedar-and-co", "cedar-delivery", 1)],
    discountPercent: 0,
    validityDays: 14,
    timeline: "Fitted before Eid",
    status: "Draft",
    owner: "Rana Umer Hassan",
  },
];

const ATLAS_PROPOSALS: Proposal[] = [
  {
    id: "atlas-proposal-1",
    client: "Northwind Traders",
    title: "Team membership for an office",
    lines: [line("atlas-fitness", "atlas-corporate", 1)],
    discountPercent: 10,
    validityDays: 14,
    timeline: "Starts Monday",
    status: "Sent",
    owner: "Husnain Sattar",
  },
  {
    id: "atlas-proposal-2",
    client: "Bilal Ahmed",
    title: "Annual plan with coaching",
    lines: [line("atlas-fitness", "atlas-annual", 1), line("atlas-fitness", "atlas-pt", 1)],
    discountPercent: 5,
    validityDays: 7,
    timeline: "Starts Monday",
    status: "Accepted",
    owner: "Abdul Moeed",
  },
];

const BLOOM_PROPOSALS: Proposal[] = [
  {
    id: "bloom-proposal-1",
    client: "The Siddiqui family",
    title: "Family plan for four",
    lines: [line("bloom-dental", "bloom-family", 1)],
    discountPercent: 0,
    validityDays: 30,
    timeline: "First visit this week",
    status: "Draft",
    owner: "Husnain Sattar",
  },
  {
    id: "bloom-proposal-2",
    client: "Areeba Noor",
    title: "Whitening before a wedding",
    lines: [line("bloom-dental", "bloom-checkup", 1), line("bloom-dental", "bloom-whitening", 1)],
    discountPercent: 5,
    validityDays: 14,
    timeline: "First visit this week",
    status: "Waiting approval",
    owner: "Rana Umer Hassan",
  },
];

export function seedProposals(tenantId: string): Proposal[] {
  if (tenantId === "cedar-and-co") return CEDAR_PROPOSALS;
  if (tenantId === "atlas-fitness") return ATLAS_PROPOSALS;
  if (tenantId === "bloom-dental") return BLOOM_PROPOSALS;
  return [
    {
      id: "generic-proposal-1",
      client: "Your first client",
      title: "Standard package proposal",
      lines: [line(tenantId, "generic-standard", 1), line(tenantId, "generic-support", 3)],
      discountPercent: 0,
      validityDays: 14,
      timeline: "Starts within a week",
      status: "Draft",
      owner: "Husnain Sattar",
    },
  ];
}

export interface ProposalCheck {
  label: string;
  ok: boolean;
  note: string;
}

export function checkProposal(proposal: {
  client: string;
  lines: ProposalLine[];
  discountPercent: number;
  validityDays: number;
}): ProposalCheck[] {
  const totals = proposalTotals(proposal.lines, proposal.discountPercent);
  return [
    {
      label: "Named client",
      ok: proposal.client.trim().length > 0,
      note: proposal.client.trim()
        ? `Addressed to ${proposal.client.trim()}.`
        : "Add who this proposal is for before sending.",
    },
    {
      label: "Priced from the catalogue",
      ok: proposal.lines.length > 0 && totals.total > 0,
      note:
        proposal.lines.length > 0
          ? `${proposal.lines.length} line item${proposal.lines.length === 1 ? "" : "s"} at catalogue prices, total ${formatRs(totals.total)}.`
          : "Pick at least one item so the price comes from the catalogue, not a guess.",
    },
    {
      label: "Discount within policy",
      ok: proposal.discountPercent <= 10,
      note:
        proposal.discountPercent <= 10
          ? `${proposal.discountPercent}% is inside the usual limit.`
          : `${proposal.discountPercent}% is above the usual 10% limit — the approver will see it flagged.`,
    },
    {
      label: "Offer window stated",
      ok: proposal.validityDays > 0,
      note: `Prices held for ${proposal.validityDays} days, then the proposal is re-quoted.`,
    },
    {
      label: "UC-10 approval",
      ok: true,
      note: "A human approves the proposal before it is sent to the customer.",
    },
  ];
}

/** The plain-text proposal the customer would receive after approval. */
export function proposalText(
  businessName: string,
  proposal: Omit<Proposal, "id" | "status" | "owner" | "mine">,
): string {
  const totals = proposalTotals(proposal.lines, proposal.discountPercent);
  const items = proposal.lines
    .map(
      (entry) =>
        `- ${entry.name} x ${entry.quantity} (${formatRs(entry.unitPrice)} ${entry.unit}) = ${formatRs(entry.unitPrice * entry.quantity)}`,
    )
    .join("\n");
  const discountLine =
    proposal.discountPercent > 0
      ? `\nDiscount (${proposal.discountPercent}%): -${formatRs(totals.discount)}`
      : "";
  return [
    `${businessName} — proposal for ${proposal.client}`,
    proposal.title,
    "",
    `Dear ${proposal.client},`,
    `Thank you for asking ${businessName} for a quote. Here is what we propose:`,
    "",
    items,
    "",
    `Subtotal: ${formatRs(totals.subtotal)}${discountLine}`,
    `Total: ${formatRs(totals.total)}`,
    "",
    `Timeline: ${proposal.timeline}.`,
    `This proposal is valid for ${proposal.validityDays} days.`,
    "",
    "Reply to this message to accept, or tell us what you would like changed.",
  ].join("\n");
}
