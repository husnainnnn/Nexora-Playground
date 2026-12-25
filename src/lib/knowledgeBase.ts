// Knowledge agent model for the Nexora Agent Playground (Day 10).
//
// In the real Nexora platform the Operations Knowledge agent answers
// customer questions from the business's own documents using retrieval
// (RAG): documents are split into 500-token chunks with 100 tokens of
// overlap, the closest chunks are retrieved for each question, and the
// answer cites the document it came from. If nothing relevant is
// retrieved, the agent flags the question for a human instead of
// guessing.
//
// This playground version mirrors that pipeline in the browser so every
// step is visible: the document library, the chunks each document was
// split into (overlap included), and the retrieval behind each answer.
// Keyword overlap stands in for vector similarity. No API keys, no
// external calls, no real data.

export type DocCategory =
  | "Policy"
  | "Pricing"
  | "Guide"
  | "FAQ"
  | "Hours & location";

export const DOC_CATEGORIES: DocCategory[] = [
  "Policy",
  "Pricing",
  "Guide",
  "FAQ",
  "Hours & location",
];

export type DocStatus = "Indexed" | "Paused" | "Needs review";

export const DOC_STATUSES: DocStatus[] = [
  "Indexed",
  "Paused",
  "Needs review",
];

export interface KnowledgeDoc {
  id: string;
  title: string;
  category: DocCategory;
  /** Where the document came from, e.g. "PDF upload". */
  source: string;
  /** Short label such as "Updated 3 days ago" — demo dates. */
  updated: string;
  /** Days since the last update; drives the stale-document check. */
  updatedDaysAgo: number;
  owner: string;
  status: DocStatus;
  body: string;
  /** True for documents the visitor added in this browser. */
  mine?: boolean;
}

// The platform's chunking settings, from the Nexora build. Tokens are
// estimated at roughly 1.33 tokens per English word in this demo.
export const CHUNK_TOKENS = 500;
export const OVERLAP_TOKENS = 100;
export const TOP_K = 3;

const WORDS_PER_CHUNK = Math.round(CHUNK_TOKENS / 1.33); // ~376 words
const OVERLAP_WORDS = Math.round(OVERLAP_TOKENS / 1.33); // ~75 words

export function estimateTokens(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.ceil(words * 1.33);
}

export interface Chunk {
  docId: string;
  docTitle: string;
  /** 1-based position inside the document. */
  index: number;
  total: number;
  text: string;
  tokens: number;
  /** Words at the start repeated from the previous chunk (the overlap). */
  overlapWords: number;
}

/**
 * Split a document the way the platform does: windows of about 500
 * tokens, each new window repeating the last 100 tokens of the one
 * before it so an answer that straddles a boundary is still found.
 */
export function chunkDocument(doc: KnowledgeDoc): Chunk[] {
  const words = doc.body.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const step = WORDS_PER_CHUNK - OVERLAP_WORDS;
  const slices: string[][] = [];
  for (let start = 0; start < words.length; start += step) {
    slices.push(words.slice(start, start + WORDS_PER_CHUNK));
    if (start + WORDS_PER_CHUNK >= words.length) break;
  }
  return slices.map((slice, i) => ({
    docId: doc.id,
    docTitle: doc.title,
    index: i + 1,
    total: slices.length,
    text: slice.join(" "),
    tokens: estimateTokens(slice.join(" ")),
    overlapWords: i === 0 ? 0 : OVERLAP_WORDS,
  }));
}

const STOPWORDS = new Set([
  "the", "a", "an", "is", "are", "do", "does", "did", "i", "you", "we",
  "my", "your", "our", "me", "it", "to", "of", "for", "in", "on", "at",
  "and", "or", "if", "can", "could", "what", "when", "where", "how",
  "much", "many", "long", "please", "tell", "about", "with", "have",
  "has", "will", "would", "there", "this", "that", "be", "am",
]);

/** Crude stemmer so "missed appointments" matches "miss my appointment". */
function stem(word: string): string {
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith("ing") && word.length > 5) return word.slice(0, -3);
  if (word.endsWith("ed") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("es") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3)
    return word.slice(0, -1);
  return word;
}

function terms(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOPWORDS.has(word))
    .map(stem);
}

export interface RetrievedChunk {
  chunk: Chunk;
  /** Distinct question terms found in the chunk. */
  matched: string[];
  /** 0–100: share of the question's terms the chunk covers. */
  relevance: number;
}

export interface KnowledgeReply {
  answered: boolean;
  text: string;
  retrieved: RetrievedChunk[];
  /** "Document title · chunk 2 of 3" labels, best first. */
  citations: string[];
}

/**
 * Retrieve the closest chunks from the indexed documents and compose a
 * cited answer from the sentences that actually mention the question.
 * Below a relevance floor the agent refuses to guess and flags the
 * question for a human — the same rule as the platform build.
 */
export function askKnowledge(
  question: string,
  docs: KnowledgeDoc[],
): KnowledgeReply {
  const queryTerms = [...new Set(terms(question))];
  const indexed = docs.filter((doc) => doc.status === "Indexed");
  const scored: RetrievedChunk[] = [];

  for (const doc of indexed) {
    for (const chunk of chunkDocument(doc)) {
      const chunkTerms = new Set(terms(chunk.text));
      const matched = queryTerms.filter((term) => chunkTerms.has(term));
      if (matched.length === 0) continue;
      scored.push({
        chunk,
        matched,
        relevance: Math.round((matched.length / queryTerms.length) * 100),
      });
    }
  }

  scored.sort(
    (a, b) =>
      b.relevance - a.relevance || b.matched.length - a.matched.length,
  );
  const retrieved = scored.slice(0, TOP_K);
  const best = retrieved[0];

  // The best chunk must cover a majority of the question's terms.
  // Anything weaker — a single shared word, say — is flagged for a
  // human rather than answered from the wrong document.
  if (!best || best.relevance < 51) {
    return {
      answered: false,
      text: "I could not find that in the indexed documents, so I will not guess. In the full platform this question is flagged for a human, and the gap shows up here as a document worth adding.",
      retrieved,
      citations: [],
    };
  }

  const sentences = best.chunk.text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const useful = sentences.filter((sentence) => {
    const sentenceTerms = new Set(terms(sentence));
    return best.matched.some((term) => sentenceTerms.has(term));
  });
  const picked = (useful.length > 0 ? useful : sentences).slice(0, 3);

  return {
    answered: true,
    text: picked.join(" "),
    retrieved,
    citations: retrieved
      .filter((item) => item.relevance >= 51)
      .map(
        (item) =>
          `${item.chunk.docTitle} · chunk ${item.chunk.index} of ${item.chunk.total}`,
      ),
  };
}

export interface DocCheck {
  label: string;
  ok: boolean;
  detail: string;
}

export function checkDoc(doc: KnowledgeDoc, all: KnowledgeDoc[]): DocCheck[] {
  const chunks = chunkDocument(doc);
  const duplicate = all.some(
    (other) =>
      other.id !== doc.id &&
      other.title.trim().toLowerCase() === doc.title.trim().toLowerCase(),
  );
  return [
    {
      label: "Indexed for retrieval",
      ok: doc.status === "Indexed",
      detail:
        doc.status === "Indexed"
          ? `${chunks.length} chunk${chunks.length === 1 ? "" : "s"} in the index`
          : doc.status === "Paused"
            ? "Paused — answers will not use this document"
            : "Waiting on review before it joins the index",
    },
    {
      label: "Fresh enough to trust",
      ok: doc.updatedDaysAgo <= 90,
      detail:
        doc.updatedDaysAgo <= 90
          ? doc.updated
          : `${doc.updated} — over 90 days, worth a re-read`,
    },
    {
      label: "Enough detail to answer from",
      ok: estimateTokens(doc.body) >= 80,
      detail: `${estimateTokens(doc.body)} tokens of text`,
    },
    {
      label: "No duplicate title",
      ok: !duplicate,
      detail: duplicate
        ? "Another document shares this title — citations get confusing"
        : "Citations point at one document only",
    },
  ];
}

// Seeded libraries, one per workspace. Husnain Sattar is the main demo
// user and owns the first documents; the other names come after him.
// Every business, document and figure is fictional.

const CEDAR_DOCS: KnowledgeDoc[] = [
  {
    id: "cedar-delivery",
    title: "Delivery Policy",
    category: "Policy",
    source: "PDF upload",
    updated: "Updated 3 days ago",
    updatedDaysAgo: 3,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "Standard delivery takes 3 to 5 working days within the city and 5 to 7 working days nationwide. Delivery is free on orders above Rs 50,000. Below that amount a flat delivery charge of Rs 2,500 applies, and the charge is shown on your invoice before you pay, never added afterwards. Our team calls you a day before dispatch to confirm a delivery slot, and again when the van leaves the warehouse, so you are not waiting at home all day. If nobody is home at the agreed slot we will try once more the next working day at no extra charge. A third attempt is charged at Rs 1,500 because the van has to be routed again. Deliveries run Monday to Saturday between 10 AM and 8 PM. We do not deliver on Sundays or public holidays, although the showroom stays open for visits. Large items such as wardrobes and dining tables are carried in by a two-person team and placed in the room you choose. Please measure your doorways, stair turns and lift before delivery day, because a piece that cannot physically enter the home has to go back to the warehouse and the return trip is charged. If you live above the second floor and there is no lift, tell us when you order so we can send an extra pair of hands. Stair carrying above the second floor costs Rs 1,000 per floor for heavy pieces. Once your order is dispatched you receive an SMS with a tracking link that shows the van's progress on the day. You can also call the showroom with your order number and we will tell you exactly where the order is. If delivery is delayed beyond the promised window because of us, the delivery charge is waived in full, including on orders below the free-delivery threshold. Custom orders follow a different clock. A custom piece takes 3 to 4 weeks to build, and the delivery window starts only after the final quality check, which we photograph and send to you for approval before dispatch. Assembly is free with every delivery. Our team sets the furniture up in the room you choose, levels it, tightens every fitting, and takes all packaging away with them. Wall mounting for shelves and headboards is included where the wall can safely hold it. If the wall is hollow or damaged we will say so on the spot and leave the fixings with you rather than risk a fall. Packaging removal covers cardboard, foam and plastic wrap from our own items only. We cannot take away old furniture unless a removal was booked with the order, which costs Rs 2,000 within the city. Booked removals are donated or recycled, never resold. If anything arrives scratched, dented or incomplete, note it on the delivery slip before signing and tell us within 48 hours. That note is what lets us replace the piece quickly instead of arguing about when the damage happened.",
  },
  {
    id: "cedar-returns",
    title: "Returns & Warranty",
    category: "Policy",
    source: "PDF upload",
    updated: "Updated 2 weeks ago",
    updatedDaysAgo: 14,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "You can return any unused item within 14 days of delivery for a full refund, as long as it is in its original packaging. Refunds go back to the original payment method within 5 working days of the item reaching our warehouse. If an item arrives damaged, tell us within 48 hours and we will replace it or refund you — your choice. Every Cedar & Co. piece comes with a 2-year warranty covering manufacturing defects in the frame and joinery. Upholstery fabric is covered for 1 year against seam failure and fading under normal indoor use. Warranty repairs are free, including pickup within the city. The warranty does not cover damage from water, direct sunlight, pets, or moving the piece yourself. Custom orders cannot be returned unless they arrive damaged or different from the approved design.",
  },
  {
    id: "cedar-pricing",
    title: "Pricing & Payment",
    category: "Pricing",
    source: "Website page",
    updated: "Updated 5 days ago",
    updatedDaysAgo: 5,
    owner: "Rana Umer Hassan",
    status: "Indexed",
    body: "We accept cash, debit and credit cards, and bank transfer. Orders above Rs 100,000 can be split into 3 monthly installments at no extra cost, with the first installment paid at ordering. Showroom prices include tax, so the price on the tag is the price you pay. The current seasonal offer is 15% off dining sets until the end of the month. For offices, hotels and restaurants we offer bulk pricing on orders of 10 pieces or more, with a dedicated account manager and a quotation within two working days. Price matching applies to identical items sold by authorised dealers in the same city within 7 days of purchase.",
  },
  {
    id: "cedar-hours",
    title: "Opening Hours & Locations",
    category: "Hours & location",
    source: "Website page",
    updated: "Updated 1 month ago",
    updatedDaysAgo: 30,
    owner: "Abdul Moeed",
    status: "Indexed",
    body: "Our showroom is open Monday to Saturday, 10 AM to 9 PM, and Sunday 2 PM to 9 PM. You will find us at 14-B Main Boulevard, Gulberg, Lahore. Walk-ins are welcome and no appointment is needed. Free parking is available behind the showroom, with the entrance on the side street. On public holidays the showroom opens at 2 PM. The warehouse pickup counter follows the same hours, but please call ahead so your order is ready when you arrive.",
  },
  {
    id: "cedar-services",
    title: "Services — Custom Orders & Care",
    category: "Guide",
    source: "Manual entry",
    updated: "Updated 4 months ago",
    updatedDaysAgo: 120,
    owner: "Husnain Sattar",
    status: "Needs review",
    body: "We take custom orders. You can choose the size, wood finish and fabric for most designs, and our designer will sketch the piece for your approval before work starts. Custom pieces take 3 to 4 weeks to build, and we ask for a 40% advance to start work. For solid wood care, dust weekly with a dry cloth and use a wood polish once every few months. Keep pieces out of direct sunlight to prevent fading, and wipe spills straight away so they do not stain. Fabric sofas should be vacuumed weekly with the upholstery attachment.",
  },
];

const BLOOM_DOCS: KnowledgeDoc[] = [
  {
    id: "bloom-appointments",
    title: "Appointments & Rescheduling",
    category: "Policy",
    source: "PDF upload",
    updated: "Updated 2 days ago",
    updatedDaysAgo: 2,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "Appointments can be booked on WhatsApp, by phone, or at the front desk. Please arrive 10 minutes early for your first visit so we can complete your medical history form. If you need to reschedule, tell us at least 4 hours before your appointment and there is no charge. Missed appointments without notice are charged a Rs 1,000 no-show fee, which is waived the first time. One slot every day at 2:30 PM is kept unbooked for dental emergencies such as severe pain, swelling or a broken tooth. Emergency patients are seen the same day where possible, in order of arrival. The clinic is open Monday to Saturday, 9 AM to 8 PM, and closed on Sundays.",
  },
  {
    id: "bloom-prices",
    title: "Treatments & Prices",
    category: "Pricing",
    source: "Website page",
    updated: "Updated 1 week ago",
    updatedDaysAgo: 7,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "A first consultation with X-rays costs Rs 2,500, and the amount is adjusted against treatment started within 30 days. Scaling and polishing is Rs 6,000. Tooth-coloured fillings start at Rs 5,000 depending on size. Root canal treatment ranges from Rs 18,000 to Rs 28,000 depending on the tooth, and a crown is quoted separately after the canal is complete. Teeth whitening is Rs 25,000 for both arches. Braces and clear aligners are quoted after an assessment because every case is different. We accept cash, cards and bank transfer, and treatment above Rs 50,000 can be split into monthly installments.",
  },
  {
    id: "bloom-aftercare",
    title: "Aftercare Guide",
    category: "Guide",
    source: "PDF upload",
    updated: "Updated 3 weeks ago",
    updatedDaysAgo: 21,
    owner: "Rana Umer Hassan",
    status: "Indexed",
    body: "After an extraction, bite gently on the gauze for 30 minutes and avoid hot food, smoking and vigorous rinsing for 24 hours. Mild swelling is normal for two days and a cold pack helps. After a filling, wait until the numbness wears off before eating so you do not bite your cheek. Sensitivity to cold for a few days after scaling or whitening is common and settles on its own. Call the clinic the same day if you have bleeding that does not stop, swelling that keeps growing after 48 hours, fever, or pain that painkillers do not touch. Keep brushing twice a day with a soft brush, including around the treated area, unless we told you otherwise.",
  },
  {
    id: "bloom-faq",
    title: "Patient FAQ",
    category: "FAQ",
    source: "Manual entry",
    updated: "Updated 2 months ago",
    updatedDaysAgo: 60,
    owner: "Abdul Moeed",
    status: "Indexed",
    body: "Children are welcome from age 3, and a parent stays in the room during treatment. We use single-use instruments where possible and sterilise everything else between patients. If you are nervous about pain, tell us before we start — we can numb slowly and take breaks. Pregnant patients should tell us at booking so we can plan X-rays and medication safely. We keep your records and X-rays for 5 years, and you can ask for a copy at any time. Parking is available in front of the clinic, and the nearest bus stop is a two-minute walk away.",
  },
];

const ATLAS_DOCS: KnowledgeDoc[] = [
  {
    id: "atlas-membership",
    title: "Membership Plans",
    category: "Pricing",
    source: "Website page",
    updated: "Updated 4 days ago",
    updatedDaysAgo: 4,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "The monthly plan is Rs 6,500 with no joining fee during the current promotion. The quarterly plan is Rs 17,000 and the annual plan is Rs 55,000, which works out cheapest per month. Every plan includes the full gym floor, all group classes, lockers and showers. Student membership is Rs 4,500 a month with a valid student card. Couples joining together save 15% on the second membership. Corporate plans for teams of 10 or more are quoted per company and include a monthly fitness report for HR. Payment is by card, bank transfer or cash at the front desk. Memberships are personal and cannot be shared or transferred to another person.",
  },
  {
    id: "atlas-classes",
    title: "Class Schedule & Booking",
    category: "Guide",
    source: "PDF upload",
    updated: "Updated 6 days ago",
    updatedDaysAgo: 6,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "Group classes run every day from 6 AM. Strength training is at 7 AM and 6 PM, spinning at 8 AM and 7 PM, yoga at 9 AM and 5 PM, and HIIT at 6:30 PM on weekdays. Saturday has a single morning block of classes and Sunday is open gym only. Book your spot in the member app or at the front desk up to 24 hours ahead. Classes are capped at 18 people so the coach can watch form. If a class is full you join the waitlist and we message you if a spot opens. Cancel at least 2 hours before the class so someone else can take the spot. Three late cancellations in a month pause class booking for a week.",
  },
  {
    id: "atlas-freeze",
    title: "Freeze & Cancellation Policy",
    category: "Policy",
    source: "PDF upload",
    updated: "Updated 1 month ago",
    updatedDaysAgo: 32,
    owner: "Rana Umer Hassan",
    status: "Indexed",
    body: "You can freeze your membership for travel, exams or medical reasons for up to 60 days a year, in blocks of at least 7 days. Freezing is free with a medical note and costs Rs 500 per block otherwise. Frozen days are added to the end of your membership, so you never lose paid time. Monthly plans can be cancelled any time before the next billing date with no fee. Quarterly and annual plans cancelled early are refunded for whole unused months, minus a Rs 3,000 processing fee. To freeze or cancel, message us on WhatsApp or visit the front desk with your membership card.",
  },
  {
    id: "atlas-pt",
    title: "Personal Training",
    category: "Guide",
    source: "Manual entry",
    updated: "Updated 5 months ago",
    updatedDaysAgo: 150,
    owner: "Abdul Moeed",
    status: "Paused",
    body: "Personal training is Rs 2,500 per session, or Rs 20,000 for a pack of 10 sessions. Your coach builds the programme around your goal, whether that is strength, weight loss or returning after an injury, and reviews progress every four weeks. Sessions are 60 minutes and include a warm-up and mobility work. Unused sessions in a pack expire after 90 days. This document is paused while the new coaching roster is finalised, so the agent should not quote these prices until it is reviewed.",
  },
  {
    id: "atlas-hours",
    title: "Opening Hours & Facilities",
    category: "Hours & location",
    source: "Website page",
    updated: "Updated 2 weeks ago",
    updatedDaysAgo: 14,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "Atlas Fitness Club is open Monday to Saturday from 5 AM to 11 PM, and Sunday from 8 AM to 8 PM. Peak hours are 6 PM to 9 PM on weekdays, when the squat racks and benches are busiest. The facility has a free-weights area, cardio deck, dedicated leg room, sauna and steam room. Lockers are free during your workout; bring your own padlock. Towels are available at the front desk for Rs 200. Guest passes cost Rs 1,500 a day and a member can bring the same guest twice a month.",
  },
];

const GENERIC_DOCS: KnowledgeDoc[] = [
  {
    id: "generic-hours",
    title: "Opening Hours",
    category: "Hours & location",
    source: "Manual entry",
    updated: "Updated today",
    updatedDaysAgo: 0,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "We are open Monday to Saturday, 9 AM to 9 PM, and closed on Sundays. On public holidays we open at 12 PM. Walk-ins are welcome, and appointments get priority during busy hours. You can reach us on WhatsApp during opening hours for quick questions.",
  },
  {
    id: "generic-services",
    title: "Services & Prices",
    category: "Pricing",
    source: "Manual entry",
    updated: "Updated today",
    updatedDaysAgo: 0,
    owner: "Husnain Sattar",
    status: "Indexed",
    body: "This starter document is a placeholder for your own services and prices. Replace it with your real price list, delivery or booking policy, and frequently asked questions. The Knowledge agent answers only from documents like this one, so the more complete the library, the fewer questions get flagged for a human. Add a document below and ask a question against it to see retrieval and citations working.",
  },
];

export function seedDocs(tenantId: string): KnowledgeDoc[] {
  if (tenantId === "cedar-and-co") return CEDAR_DOCS;
  if (tenantId === "bloom-dental") return BLOOM_DOCS;
  if (tenantId === "atlas-fitness") return ATLAS_DOCS;
  return GENERIC_DOCS;
}

export function suggestedQuestions(tenantId: string): string[] {
  if (tenantId === "bloom-dental")
    return [
      "How much is scaling and polishing?",
      "What happens if I miss my appointment?",
      "Do you keep a slot for dental emergencies?",
      "What should I avoid after an extraction?",
    ];
  if (tenantId === "atlas-fitness")
    return [
      "How much is the annual membership?",
      "Can I freeze my membership for exams?",
      "When is yoga class?",
      "How much is personal training?",
    ];
  if (tenantId === "cedar-and-co")
    return [
      "How long does delivery take and what does it cost?",
      "What does the warranty cover?",
      "Can I pay in installments?",
      "What happens if nobody is home for delivery?",
    ];
  return [
    "What are your opening hours?",
    "How do I add my own documents?",
  ];
}

export function sampleDoc(tenantId: string): { title: string; body: string } {
  if (tenantId === "bloom-dental")
    return {
      title: "Insurance & Panel Patients",
      body: "We accept panel patients from listed insurance companies. Bring your insurance card and ID copy on the first visit so we can open your panel file. Consultations and X-rays are covered by most panels. Fillings, root canals and crowns need pre-approval, which usually takes one working day, so book those treatments after approval comes through. Cosmetic treatment such as whitening is not covered by insurance and is paid directly. If your panel limit is exhausted, the remaining amount is payable at the front desk and we give you the documents for reimbursement.",
    };
  if (tenantId === "atlas-fitness")
    return {
      title: "Referral Programme",
      body: "Members who refer a friend get one free month when the friend joins on a quarterly or annual plan. The free month is added automatically once the friend's first payment clears. There is no limit on referrals, and five successful referrals in a year upgrade you to a free annual plan. Referral credit cannot be exchanged for cash or transferred to another member. To refer someone, share your member code from the app or give their name at the front desk before they join.",
    };
  return {
    title: "Ramadan & Holiday Hours",
    body: "During Ramadan the showroom opens at 11 AM and closes at 5 PM, then reopens after Iftar from 8 PM to 11 PM. Deliveries run in the morning only during Ramadan so the team can be home by Iftar. On Eid holidays we close for three days and reopen on the fourth. Orders placed just before the Eid break are dispatched on the first working day after reopening, in the order they were received. The seasonal offer does not apply to clearance items during holiday sales.",
  };
}
