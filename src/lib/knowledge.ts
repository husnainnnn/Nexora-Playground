// Demo knowledge base for the Nexora Agent Playground.
//
// In the real Nexora platform, the Knowledge Base agent answers from a
// business's own documents using retrieval (RAG) and cites its sources.
// This playground version runs entirely in the browser over the seeded
// demo documents below — no API keys, no external calls. The demo
// business, "Cedar & Co. Furniture", is fictional.

export interface KnowledgeEntry {
  /** Source document the answer comes from (shown as a citation chip). */
  doc: string;
  /** Keywords that should match this entry. */
  keywords: string[];
  answer: string;
}

export interface KnowledgeAnswer {
  text: string;
  /** Source document names cited for the answer. */
  citations: string[];
}

export const DEMO_BUSINESS = "Cedar & Co. Furniture";

export const SUGGESTED_QUESTIONS = [
  "How long does delivery take?",
  "What is your return policy?",
  "Do you offer a warranty?",
  "What payment methods do you accept?",
  "What are your opening hours?",
  "Do you do custom orders?",
];

const ENTRIES: KnowledgeEntry[] = [
  {
    doc: "Delivery Policy",
    keywords: ["delivery", "deliver", "shipping", "ship", "long", "arrive", "dispatch", "charges", "fee"],
    answer:
      "Standard delivery takes 3–5 working days within the city and 5–7 working days nationwide. Delivery is free on orders above Rs 50,000; below that a flat Rs 2,500 charge applies. Our team calls you a day before dispatch to confirm a delivery slot.",
  },
  {
    doc: "Returns & Warranty",
    keywords: ["return", "refund", "exchange", "money back", "send back", "damaged", "broken"],
    answer:
      "You can return any unused item within 14 days of delivery for a full refund, as long as it is in its original packaging. If an item arrives damaged, tell us within 48 hours and we will replace it or refund you — your choice.",
  },
  {
    doc: "Returns & Warranty",
    keywords: ["warranty", "guarantee", "repair", "defect", "faulty", "cover"],
    answer:
      "Every Cedar & Co. piece comes with a 2-year warranty covering manufacturing defects in the frame and joinery. Upholstery fabric is covered for 1 year. Warranty repairs are free, including pickup within the city.",
  },
  {
    doc: "Pricing & Payment",
    keywords: ["payment", "pay", "card", "cash", "installment", "instalment", "bank", "transfer", "price", "cost", "discount", "offer"],
    answer:
      "We accept cash, debit and credit cards, and bank transfer. Orders above Rs 100,000 can be split into 3 monthly installments at no extra cost. Showroom prices include tax; the current seasonal offer is 15% off dining sets.",
  },
  {
    doc: "Opening Hours & Locations",
    keywords: ["open", "hours", "timing", "time", "close", "sunday", "location", "address", "showroom", "visit", "where"],
    answer:
      "Our showroom is open Monday to Saturday, 10 AM to 9 PM, and Sunday 2 PM to 9 PM. You will find us at 14-B Main Boulevard, Gulberg, Lahore. Walk-ins are welcome; no appointment needed.",
  },
  {
    doc: "Services",
    keywords: ["custom", "order", "made", "design", "size", "colour", "color", "fabric", "bespoke"],
    answer:
      "Yes, we take custom orders. You can choose the size, wood finish and fabric for most designs. Custom pieces take 3–4 weeks to build, and we ask for a 40% advance to start work.",
  },
  {
    doc: "Services",
    keywords: ["assembly", "assemble", "install", "setup", "fit", "fitting"],
    answer:
      "Assembly is free with every delivery. Our team sets the furniture up in the room you choose and takes all packaging away with them.",
  },
  {
    doc: "Delivery Policy",
    keywords: ["track", "tracking", "order status", "where is my", "update"],
    answer:
      "Once your order is dispatched you get an SMS with a tracking link. You can also call the showroom with your order number and we will tell you exactly where it is.",
  },
  {
    doc: "Pricing & Payment",
    keywords: ["bulk", "office", "corporate", "hotel", "restaurant", "quantity", "wholesale"],
    answer:
      "For offices, hotels and restaurants we offer bulk pricing on orders of 10 pieces or more, with a dedicated account manager. Share your requirements and we will send a quotation within two working days.",
  },
  {
    doc: "Services",
    keywords: ["clean", "care", "maintain", "polish", "wood care", "stain"],
    answer:
      "For solid wood, dust weekly with a dry cloth and use a wood polish once every few months. Keep pieces out of direct sunlight to prevent fading, and wipe spills straight away so they do not stain.",
  },
];

const FALLBACK =
  "I could not find that in Cedar & Co.'s documents. In the full Nexora platform, the agent would flag the question for a human instead of guessing. Try asking about delivery, returns, warranty, payment, opening hours or custom orders.";

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Keyword-matching stand-in for retrieval: score every seeded entry by
 * how many of its keywords appear in the question, answer from the best
 * match, and cite the document it came from.
 */
export function answerQuestion(question: string): KnowledgeAnswer {
  const q = question.toLowerCase();
  const tokens = new Set(tokenize(question));

  let best: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of ENTRIES) {
    let score = 0;
    for (const keyword of entry.keywords) {
      if (keyword.includes(" ")) {
        if (q.includes(keyword)) score += 2;
      } else if (tokens.has(keyword)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  if (!best || bestScore === 0) {
    return { text: FALLBACK, citations: [] };
  }
  return { text: best.answer, citations: [best.doc] };
}
