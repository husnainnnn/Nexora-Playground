// Meeting agent model for the Nexora Agent Playground (Day 9).
//
// In the real Nexora platform the Operations Meeting agent turns meeting
// recordings, call transcripts and rough notes into a short summary with
// the decisions and action items pulled out — who owns what, and by when.
// Sharing that summary with customers or the whole team is an outbound
// action, so it passes the UC-10 human approval gate first.
//
// This playground version mirrors that shape in the browser: seeded
// meetings per workspace, and a transparent note reader for meetings you
// add yourself — it shows exactly which lines it took as decisions,
// actions and open questions instead of acting as a black box. No API
// keys, no external calls, no real data.

export type MeetingSource = "Recording" | "Call transcript" | "Notes";

export const MEETING_SOURCES: MeetingSource[] = [
  "Recording",
  "Call transcript",
  "Notes",
];

export type MeetingStatus =
  | "Needs review"
  | "Waiting approval"
  | "Shared"
  | "Archived";

export const MEETING_STATUSES: MeetingStatus[] = [
  "Needs review",
  "Waiting approval",
  "Shared",
  "Archived",
];

export interface ActionItem {
  id: string;
  task: string;
  owner: string;
  /** Short label such as "Friday" — demo dates, not real ones. */
  due: string;
  done?: boolean;
}

export interface TranscriptLine {
  speaker: string;
  time: string;
  text: string;
}

export interface Meeting {
  id: string;
  title: string;
  /** Short label such as "Today, 08:30" — demo times, not real ones. */
  when: string;
  duration: string;
  source: MeetingSource;
  attendees: string[];
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
  openQuestions: string[];
  transcript: TranscriptLine[];
  status: MeetingStatus;
  /** True for meetings the visitor added in this browser. */
  mine?: boolean;
}

function line(speaker: string, time: string, text: string): TranscriptLine {
  return { speaker, time, text };
}

function item(
  id: string,
  task: string,
  owner: string,
  due: string,
  done = false,
): ActionItem {
  return { id, task, owner, due, done };
}

// Seeded meetings, one list per workspace. Husnain Sattar is the main
// demo user: he attends first and owns the first action items; the other
// names come after him. Every meeting, person and time is fictional.

const BLOOM_MEETINGS: Meeting[] = [
  {
    id: "bloom-meeting-1",
    title: "Morning huddle — appointments and emergencies",
    when: "Today, 08:30",
    duration: "18 min",
    source: "Recording",
    attendees: ["Husnain Sattar", "Rana Umer Hassan", "Abdul Moeed"],
    summary:
      "Thursday is nearly full and two patients asked to move, so the team agreed to protect one emergency slot every day instead of booking it out. The waitlist gets first call on any appointment that frees up.",
    keyPoints: [
      "Thursday has one open slot left; Friday morning is still half empty.",
      "Two reschedule requests came in before 9 AM, both work-related.",
      "Emergency calls are up this week — three pain cases since Monday.",
    ],
    decisions: [
      "Keep the 2:30 PM slot unbooked every day for emergencies.",
      "Offer freed-up appointments to the waitlist before opening them online.",
    ],
    actionItems: [
      item("b1-a1", "Confirm Areeba Noor's new appointment day on WhatsApp", "Husnain Sattar", "Today"),
      item("b1-a2", "Call the waitlist about Thursday's freed slot", "Rana Umer Hassan", "Today"),
      item("b1-a3", "Block 2:30 PM as emergency-only in the diary template", "Abdul Moeed", "Friday"),
    ],
    openQuestions: [
      "Should Saturday get an emergency slot too, or stay fully booked?",
    ],
    transcript: [
      line("Husnain Sattar", "00:42", "Thursday is basically full now. If someone walks in with pain, we have nowhere to put them."),
      line("Rana Umer Hassan", "01:15", "We had three pain cases this week already. Keeping one slot back every day would cover most of it."),
      line("Abdul Moeed", "02:03", "Agreed — 2:30 works, it is after the lunch break and before the evening rush."),
    ],
    status: "Needs review",
  },
  {
    id: "bloom-meeting-2",
    title: "Family plan — pricing and cover review",
    when: "Yesterday, 15:00",
    duration: "32 min",
    source: "Call transcript",
    attendees: ["Husnain Sattar", "Rana Umer Hassan"],
    summary:
      "The family plan questions coming in are mostly about who is covered, not the price. The team agreed the proposal wording should say plainly that children's check-ups are included, so families stop having to ask.",
    keyPoints: [
      "Most family-plan enquiries ask the same two questions: who is covered, and whether children's check-ups cost extra.",
      "Nobody has pushed back on the yearly price itself so far.",
      "The Siddiqui family is waiting on exactly this clarification.",
    ],
    decisions: [
      "Proposal wording will state that two adults and two children are covered, with children's check-ups included.",
      "Treatment beyond check-ups stays quoted-before-we-start, and that line stays in the proposal.",
    ],
    actionItems: [
      item("b2-a1", "Reply to the Siddiqui family with the clarified cover wording", "Husnain Sattar", "Today", true),
      item("b2-a2", "Update the family plan section in the proposal template", "Rana Umer Hassan", "Thursday"),
    ],
    openQuestions: [
      "Do we offer a three-child option, or keep the plan simple at two?",
    ],
    transcript: [
      line("Husnain Sattar", "03:10", "Every family asks the same thing. The price is fine, the cover wording is what is unclear."),
      line("Rana Umer Hassan", "04:02", "Then we say it in one line: two adults, two children, check-ups included. No fine print."),
    ],
    status: "Waiting approval",
  },
  {
    id: "bloom-meeting-3",
    title: "Whitening before wedding season — content plan",
    when: "Monday, 11:00",
    duration: "24 min",
    source: "Notes",
    attendees: ["Husnain Sattar", "Abdul Moeed"],
    summary:
      "Wedding-season whitening enquiries are starting, so the plan is one honest post about timing — check-up first, whitening about a week before — rather than before-and-after photos the clinic cannot back up.",
    keyPoints: [
      "Two whitening enquiries this week both mentioned a wedding date.",
      "Patients keep asking how close to the wedding they can leave it.",
      "Before-and-after photos were ruled out; timing advice is the safer post.",
    ],
    decisions: [
      "Publish a timing guide post: check-up and cleaning first, whitening about a week before the wedding.",
      "No before-and-after photos in any whitening content.",
    ],
    actionItems: [
      item("b3-a1", "Draft the whitening timing post in the Content agent", "Husnain Sattar", "Wednesday"),
      item("b3-a2", "Check the whitening appointment length for the booking diary", "Abdul Moeed", "Friday", true),
    ],
    openQuestions: [],
    transcript: [
      line("Abdul Moeed", "—", "Notes: wedding enquiries starting. Timing question every time."),
      line("Husnain Sattar", "—", "Notes: one honest timing post beats photos we cannot stand behind."),
    ],
    status: "Shared",
  },
  {
    id: "bloom-meeting-4",
    title: "Supplies and sterilisation check",
    when: "Last Friday, 09:15",
    duration: "15 min",
    source: "Recording",
    attendees: ["Husnain Sattar", "Rana Umer Hassan", "Abdul Moeed"],
    summary:
      "Weekly supplies check: gloves and impression material are running low, everything else is fine. The sterilisation log is up to date and the autoclave service is booked.",
    keyPoints: [
      "Gloves and impression material will run out within two weeks.",
      "Sterilisation log signed off for the month.",
      "Autoclave service visit confirmed for next week.",
    ],
    decisions: [
      "Order gloves and impression material in one combined order to save delivery.",
    ],
    actionItems: [
      item("b4-a1", "Place the combined supplies order", "Rana Umer Hassan", "Monday", true),
      item("b4-a2", "Confirm the autoclave service time with the engineer", "Husnain Sattar", "Tuesday", true),
    ],
    openQuestions: [],
    transcript: [
      line("Rana Umer Hassan", "00:31", "Gloves are the urgent one — two weeks at the current rate."),
      line("Husnain Sattar", "01:04", "Combine it with the impression material order, one delivery instead of two."),
    ],
    status: "Shared",
  },
];

const ATLAS_MEETINGS: Meeting[] = [
  {
    id: "atlas-meeting-1",
    title: "Weekly operations — peak-hour crowding",
    when: "Today, 10:00",
    duration: "28 min",
    source: "Recording",
    attendees: ["Husnain Sattar", "Rana Umer Hassan", "Abdul Moeed"],
    summary:
      "The 7 PM peak is the club's biggest complaint. A second squat rack is already in, and the team agreed to push the quieter after-8:30 window in member messages instead of capping entries.",
    keyPoints: [
      "7 PM is the busiest hour; machine waits are the top complaint this month.",
      "The second squat rack arrived and is on the floor.",
      "After 8:30 PM the floor is quiet — members just do not know it.",
    ],
    decisions: [
      "No entry cap at peak hour for now; spread demand instead.",
      "Member messages will mention the quieter after-8:30 window.",
    ],
    actionItems: [
      item("a1-a1", "Add the after-8:30 note to the peak-hour reply draft", "Husnain Sattar", "Today"),
      item("a1-a2", "Count floor occupancy at 7 PM for the rest of the week", "Abdul Moeed", "Friday"),
      item("a1-a3", "Price a third bench for the free-weights area", "Rana Umer Hassan", "Next Monday"),
    ],
    openQuestions: [
      "If crowding complaints keep rising, do we trial booked peak slots?",
    ],
    transcript: [
      line("Husnain Sattar", "01:20", "Zainab's message said it plainly — she waits for every machine at 7. She is not the only one."),
      line("Abdul Moeed", "02:11", "The rack helped. The real fix is spreading people out; half of them would come at 8:30 if they knew it was empty."),
    ],
    status: "Needs review",
  },
  {
    id: "atlas-meeting-2",
    title: "Evening class timetable review",
    when: "Yesterday, 16:30",
    duration: "21 min",
    source: "Call transcript",
    attendees: ["Husnain Sattar", "Rana Umer Hassan"],
    summary:
      "Evening classes at 6:30 and 7:45 are both filling, and members finishing work at 6 keep asking about timings. The timetable stays as it is for this month; a third later class is the open question.",
    keyPoints: [
      "Both evening classes are near capacity on weekdays.",
      "Timing questions are the most common Instagram message this week.",
      "A 9 PM class would need a second coach on the rota.",
    ],
    decisions: [
      "Keep the 6:30 PM and 7:45 PM evening classes unchanged this month.",
      "Guest passes stay the answer for people unsure about timings.",
    ],
    actionItems: [
      item("a2-a1", "Reply to Mahnoor Aslam with the evening timings and a guest pass", "Husnain Sattar", "Today", true),
      item("a2-a2", "Ask both evening coaches about a 9 PM class", "Rana Umer Hassan", "Thursday"),
    ],
    openQuestions: [
      "Is there enough demand for a 9 PM class, or would it just split the 7:45 crowd?",
    ],
    transcript: [
      line("Rana Umer Hassan", "02:44", "Both classes fill. The question is whether a third one grows the club or just spreads the same people thinner."),
      line("Husnain Sattar", "03:30", "Ask the coaches first. No point promising a class we cannot staff."),
    ],
    status: "Waiting approval",
  },
  {
    id: "atlas-meeting-3",
    title: "Team memberships — onboarding five new seats",
    when: "Monday, 12:00",
    duration: "19 min",
    source: "Notes",
    attendees: ["Husnain Sattar", "Abdul Moeed"],
    summary:
      "Northwind Traders wants five more team seats on one invoice. The team agreed to hold the same team rate and send an updated proposal showing the new monthly total before anything changes.",
    keyPoints: [
      "Northwind Traders is expanding from ten seats to fifteen.",
      "They asked for one invoice covering all seats.",
      "The same team rate applies to the added seats.",
    ],
    decisions: [
      "Added seats stay at the existing team rate.",
      "One combined invoice for all fifteen seats.",
    ],
    actionItems: [
      item("a3-a1", "Send the updated fifteen-seat proposal for UC-10 approval", "Husnain Sattar", "Tuesday"),
      item("a3-a2", "Prepare the combined invoice format for team accounts", "Abdul Moeed", "Friday"),
    ],
    openQuestions: [],
    transcript: [
      line("Husnain Sattar", "—", "Notes: Northwind expanding, same rate, one invoice. Proposal first, changes after they approve."),
    ],
    status: "Needs review",
  },
  {
    id: "atlas-meeting-4",
    title: "Equipment maintenance plan",
    when: "Last Friday, 14:00",
    duration: "26 min",
    source: "Recording",
    attendees: ["Husnain Sattar", "Rana Umer Hassan", "Abdul Moeed"],
    summary:
      "Monthly equipment walk-through: two treadmills need belt work, cables are fine, and the maintenance log moves to a shared sheet so nothing depends on one person's notebook.",
    keyPoints: [
      "Two treadmills need belt adjustment before they get worse.",
      "Cable machines passed inspection.",
      "The paper maintenance notebook has gaps from busy weeks.",
    ],
    decisions: [
      "Maintenance log moves to a shared sheet, updated the same day.",
      "Treadmill belt work happens on a weekday morning, not peak hours.",
    ],
    actionItems: [
      item("a4-a1", "Book the treadmill belt service for a weekday morning", "Abdul Moeed", "Wednesday", true),
      item("a4-a2", "Set up the shared maintenance sheet", "Husnain Sattar", "Friday", true),
    ],
    openQuestions: [],
    transcript: [
      line("Abdul Moeed", "04:12", "Treadmills three and five — belts are drifting. Morning job, not an evening one."),
      line("Husnain Sattar", "05:01", "And the log goes on a shared sheet. The notebook only works when one person remembers."),
    ],
    status: "Shared",
  },
  {
    id: "atlas-meeting-5",
    title: "Coach rota — holiday cover",
    when: "Last Wednesday, 17:30",
    duration: "17 min",
    source: "Notes",
    attendees: ["Husnain Sattar", "Rana Umer Hassan"],
    summary:
      "Holiday cover for the coaching rota is sorted for the next two weeks, with personal-training packs paused rather than lost when a coach is away.",
    keyPoints: [
      "Two coaches are away in the next two weeks, not at the same time.",
      "Personal-training sessions move, they do not expire, during coach leave.",
    ],
    decisions: [
      "Personal-training packs pause during coach leave instead of expiring.",
    ],
    actionItems: [
      item("a5-a1", "Tell affected personal-training members their new session dates", "Rana Umer Hassan", "Friday", true),
    ],
    openQuestions: [],
    transcript: [
      line("Rana Umer Hassan", "—", "Notes: cover sorted, packs pause, members told before the weekend."),
    ],
    status: "Archived",
  },
];

const CEDAR_MEETINGS: Meeting[] = [
  {
    id: "cedar-meeting-1",
    title: "Workshop production review",
    when: "Today, 09:00",
    duration: "30 min",
    source: "Recording",
    attendees: ["Husnain Sattar", "Rana Umer Hassan", "Abdul Moeed"],
    summary:
      "The dining-set order is on track and the wardrobe queue is the bottleneck. The team agreed to finish the two wardrobes already measured before taking new made-to-measure bookings.",
    keyPoints: [
      "Dining set for the DHA delivery is finished and awaiting its slot.",
      "Two measured wardrobes are waiting on workshop time.",
      "New custom-size enquiries are still coming in weekly.",
    ],
    decisions: [
      "Finish the two measured wardrobes before booking new measuring visits.",
      "Dining-set delivery stays inside the 3–5 working day promise.",
    ],
    actionItems: [
      item("c1-a1", "Confirm the DHA delivery day with Mariam Khalid once the proposal is approved", "Husnain Sattar", "Today"),
      item("c1-a2", "Sequence the two wardrobe builds on the workshop board", "Abdul Moeed", "Thursday"),
    ],
    openQuestions: [
      "Do we hire a second finisher, or keep the queue and the quality?",
    ],
    transcript: [
      line("Husnain Sattar", "01:05", "The dining set is ready. Wardrobes are where we are slow, and rushing them is how scratches happen."),
      line("Abdul Moeed", "01:58", "Two measured, both waiting. Clear those before we promise anyone else a date."),
    ],
    status: "Needs review",
  },
  {
    id: "cedar-meeting-2",
    title: "Delivery schedule and repair visits",
    when: "Yesterday, 13:30",
    duration: "22 min",
    source: "Call transcript",
    attendees: ["Husnain Sattar", "Rana Umer Hassan"],
    summary:
      "One scratched desk needs a repair visit this week, and deliveries cluster on the same two days. The team agreed repair visits ride along with nearby deliveries where possible.",
    keyPoints: [
      "Ahmed Raza's desk has a scratch across the top; a photo is on its way.",
      "Deliveries bunch on Tuesday and Thursday.",
      "Repair visits currently go out as separate trips.",
    ],
    decisions: [
      "Repair visits are paired with nearby deliveries on the same run.",
      "A scratched top is repaired free, or replaced if the repair is not good enough.",
    ],
    actionItems: [
      item("c2-a1", "Book Ahmed Raza's repair visit once his photo arrives", "Husnain Sattar", "Wednesday"),
      item("c2-a2", "Map this week's deliveries and repairs onto shared runs", "Rana Umer Hassan", "Thursday"),
    ],
    openQuestions: [],
    transcript: [
      line("Rana Umer Hassan", "02:20", "We drove past his street twice this week. Pairing repairs with deliveries saves a trip every time."),
      line("Husnain Sattar", "03:02", "Agreed. And the repair is free — he paid for an unmarked desk."),
    ],
    status: "Waiting approval",
  },
  {
    id: "cedar-meeting-3",
    title: "Dining range pricing review",
    when: "Monday, 15:00",
    duration: "25 min",
    source: "Notes",
    attendees: ["Husnain Sattar", "Abdul Moeed"],
    summary:
      "Chair pricing holds, and sets of six get a proposal with delivery included rather than a per-chair discount, so customers see one honest total.",
    keyPoints: [
      "Per-chair price questions are the most common Instagram message.",
      "Set-of-six buyers care about the delivered total, not the unit price.",
    ],
    decisions: [
      "Sets of six are quoted as one proposal with delivery included.",
      "No per-chair discounting in chat replies.",
    ],
    actionItems: [
      item("c3-a1", "Reply to Fatima Noor with the set-of-six proposal offer", "Husnain Sattar", "Tuesday", true),
    ],
    openQuestions: [
      "Should the café seating rate be published, or stay quote-only?",
    ],
    transcript: [
      line("Husnain Sattar", "—", "Notes: one delivered total beats a discounted chair and a surprise delivery charge."),
    ],
    status: "Shared",
  },
  {
    id: "cedar-meeting-4",
    title: "Showroom display refresh",
    when: "Last Thursday, 11:30",
    duration: "16 min",
    source: "Notes",
    attendees: ["Husnain Sattar", "Rana Umer Hassan"],
    summary:
      "The showroom's lighter oak finish moves to the front display, since small-room customers keep asking for it, and walnut stays as the second display.",
    keyPoints: [
      "Lighter finishes are what small-room customers ask about.",
      "Walnut still photographs best for Instagram posts.",
    ],
    decisions: [
      "Oak finish takes the front display; walnut stays second.",
    ],
    actionItems: [
      item("c4-a1", "Swap the front display to the oak wardrobe", "Rana Umer Hassan", "Saturday", true),
    ],
    openQuestions: [],
    transcript: [
      line("Rana Umer Hassan", "—", "Notes: oak to the front, walnut second, photos unchanged."),
    ],
    status: "Archived",
  },
];

export function seedMeetings(tenantId: string): Meeting[] {
  if (tenantId === "bloom-dental") return BLOOM_MEETINGS;
  if (tenantId === "atlas-fitness") return ATLAS_MEETINGS;
  if (tenantId === "cedar-and-co") return CEDAR_MEETINGS;
  return [
    {
      id: "generic-meeting-1",
      title: "Weekly team check-in",
      when: "Today, 09:30",
      duration: "20 min",
      source: "Notes",
      attendees: ["Husnain Sattar"],
      summary:
        "A short weekly check-in: this week's customer work is on track, and the one open item is confirming Friday's call with the returning customer.",
      keyPoints: [
        "Customer work for the week is on track.",
        "Friday's rescheduled call still needs its invite sent.",
      ],
      decisions: ["Friday call stays at the moved time."],
      actionItems: [
        item("g1-a1", "Send the fresh invite for Friday's call", "Husnain Sattar", "Today"),
      ],
      openQuestions: [],
      transcript: [
        line("Husnain Sattar", "—", "Notes: week on track, Friday invite is the one open item."),
      ],
      status: "Needs review",
    },
    {
      id: "generic-meeting-2",
      title: "Standard package — what is included",
      when: "Yesterday, 14:00",
      duration: "15 min",
      source: "Call transcript",
      attendees: ["Husnain Sattar"],
      summary:
        "Price questions keep coming with the same follow-up — what is included. The standard package answer now lists the inclusions in the first reply instead of waiting to be asked.",
      keyPoints: [
        "Every price enquiry asks what the package includes.",
        "Answering both in one message shortens the thread.",
      ],
      decisions: [
        "First replies quote the price and the inclusions together.",
      ],
      actionItems: [
        item("g2-a1", "Update the standard package reply with the inclusions list", "Husnain Sattar", "Thursday", true),
      ],
      openQuestions: [],
      transcript: [
        line("Husnain Sattar", "01:12", "Price plus inclusions, first message. Nobody should have to ask twice."),
      ],
      status: "Shared",
    },
  ];
}

// ---------------------------------------------------------------------------
// Reading rough notes: the same transparent approach as the other agents.
// Lines that say "decided / agreed" become decisions, "Name will … by
// Friday" becomes an action item with an owner and a due day, questions
// stay open questions, and the rest becomes key points. The visitor can
// see exactly why each line landed where it did.
// ---------------------------------------------------------------------------

export interface ParsedNotes {
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
  openQuestions: string[];
  /** How many lines the reader classified each way — shown to the visitor. */
  counts: { decisions: number; actions: number; questions: number; points: number };
}

const DUE_PATTERN =
  /\b(?:by|before|on)\s+(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next week|end of (?:the )?week)\b/i;

function tidy(sentence: string): string {
  const cleaned = sentence.replace(/\s+/g, " ").trim();
  if (!cleaned) return cleaned;
  return cleaned[0].toUpperCase() + cleaned.slice(1);
}

function withPeriod(sentence: string): string {
  const cleaned = tidy(sentence).replace(/[.\s]+$/, "");
  return cleaned ? `${cleaned}.` : cleaned;
}

/** Match a spoken first name ("Rana will …") to a full attendee name. */
function matchOwner(name: string, attendees: string[]): string | null {
  const lower = name.toLowerCase();
  return (
    attendees.find((attendee) => attendee.toLowerCase() === lower) ??
    attendees.find(
      (attendee) => attendee.split(/\s+/)[0]?.toLowerCase() === lower,
    ) ??
    null
  );
}

export function parseNotes(
  title: string,
  attendees: string[],
  notes: string,
): ParsedNotes {
  // One thought per line or sentence; speaker labels ("Husnain: …") are
  // kept for the transcript but stripped before classifying.
  const thoughts = notes
    .split(/\n+/)
    .flatMap((rawLine) => {
      // Strip a speaker label, but never an "Action:" / "Todo:" tag —
      // those are action items, not people.
      const withoutSpeaker = rawLine.replace(
        /^\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s*:\s*/,
        (match, label: string) =>
          /^(action|todo|task|decision|note)$/i.test(label) ? match : "",
      );
      return withoutSpeaker
        .split(/(?<=[.!?])\s+/)
        .map((part) => part.trim())
        .filter((part) => part.length > 2);
    });

  const decisions: string[] = [];
  const actionItems: ActionItem[] = [];
  const openQuestions: string[] = [];
  const keyPoints: string[] = [];

  for (const thought of thoughts) {
    const lower = thought.toLowerCase();

    if (thought.endsWith("?")) {
      openQuestions.push(tidy(thought));
      continue;
    }

    if (
      /\b(decided|agreed|decision|approved|we will go with|confirmed that)\b/.test(
        lower,
      )
    ) {
      decisions.push(
        withPeriod(
          thought.replace(
            /^(?:we\s+)?(?:decided|agreed|approved)(?:\s+that|\s+to)?\s+/i,
            "",
          ),
        ),
      );
      continue;
    }

    const tagged = thought.match(/^(?:action|todo|task)\s*[:\-]\s*(.+)$/i);
    const owned = thought.match(
      /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)\s+(?:will|should|needs to|is to|to)\s+(.+)$/,
    );
    const collective = thought.match(/^we\s+(?:need to|should|must)\s+(.+)$/i);

    if (tagged || owned || collective) {
      const rawTask = (tagged?.[1] ?? owned?.[2] ?? collective?.[1] ?? "")
        .replace(/[.\s]+$/, "");
      const dueMatch = rawTask.match(DUE_PATTERN);
      const due = dueMatch
        ? tidy(dueMatch[1].toLowerCase())
        : "No date set";
      const task = tidy(
        rawTask.replace(DUE_PATTERN, "").replace(/\s+/g, " ").trim(),
      );
      const owner = owned
        ? (matchOwner(owned[1], attendees) ?? tidy(owned[1]))
        : "Unassigned";
      if (task.length > 2) {
        actionItems.push(
          item(`parsed-${actionItems.length + 1}`, task, owner, due),
        );
        continue;
      }
    }

    if (thought.length >= 30) {
      keyPoints.push(withPeriod(thought));
    }
  }

  const trimmedPoints = keyPoints.slice(0, 5);
  const summaryParts = trimmedPoints.slice(0, 2);
  const summary =
    summaryParts.length > 0
      ? summaryParts.join(" ")
      : `${tidy(title)} covered ${decisions.length} decision${
          decisions.length === 1 ? "" : "s"
        } and ${actionItems.length} action item${
          actionItems.length === 1 ? "" : "s"
        }${openQuestions.length ? `, with ${openQuestions.length} question${openQuestions.length === 1 ? "" : "s"} left open` : ""}.`;

  return {
    summary,
    keyPoints: trimmedPoints,
    decisions,
    actionItems,
    openQuestions,
    counts: {
      decisions: decisions.length,
      actions: actionItems.length,
      questions: openQuestions.length,
      points: trimmedPoints.length,
    },
  };
}

/** Sample notes a visitor can drop in to see the reader work. */
export function sampleNotes(tenantId: string): {
  title: string;
  attendees: string;
  notes: string;
} {
  if (tenantId === "bloom-dental") {
    return {
      title: "Saturday clinic hours — trial review",
      attendees: "Husnain Sattar, Rana Umer Hassan, Abdul Moeed",
      notes: [
        "Saturday mornings filled faster than expected and three patients asked for evening slots.",
        "We decided to keep Saturday hours for another month and review the numbers again.",
        "Husnain will share the Saturday booking numbers with the team by Friday.",
        "Rana will call the Saturday waitlist before Thursday.",
        "Should we add one late evening a week, or protect the team's rest days?",
      ].join("\n"),
    };
  }
  if (tenantId === "atlas-fitness") {
    return {
      title: "New member onboarding — first-week check-ins",
      attendees: "Husnain Sattar, Rana Umer Hassan, Abdul Moeed",
      notes: [
        "New members who get a check-in message in week one are far more likely to stay past month two.",
        "We agreed every new member gets a coach check-in inside their first week.",
        "Husnain will draft the check-in message for UC-10 approval by Wednesday.",
        "Abdul will list this week's new members before Friday.",
        "Do guest-pass visitors get the same check-in, or members only?",
      ].join("\n"),
    };
  }
  if (tenantId === "cedar-and-co") {
    return {
      title: "Café seating — second branch order",
      attendees: "Husnain Sattar, Rana Umer Hassan",
      notes: [
        "Hilltop Café wants eight more tables for the second branch at the same rate as the first.",
        "We decided to hold the first-branch rate for the second branch order.",
        "Husnain will prepare the eight-table proposal by Thursday.",
        "Rana will check walnut stock for eight tables before Monday.",
        "Can the workshop finish eight tables before their opening date?",
      ].join("\n"),
    };
  }
  return {
    title: "Weekly planning",
    attendees: "Husnain Sattar",
    notes: [
      "Customer replies are going out faster since the inbox was unified in one place.",
      "We decided to review open action items every Monday morning.",
      "Husnain will send the weekly summary to the team by Friday.",
      "Which channel brings the most new enquiries this month?",
    ].join("\n"),
  };
}

export interface MeetingCheck {
  label: string;
  ok: boolean;
  note: string;
}

/** Checks the agent runs before a summary is shared with anyone. */
export function checkMeeting(meeting: Meeting): MeetingCheck[] {
  const unassigned = meeting.actionItems.filter(
    (action) => action.owner === "Unassigned",
  );
  const undated = meeting.actionItems.filter(
    (action) => action.due === "No date set",
  );
  return [
    {
      label: "Summary written",
      ok: meeting.summary.trim().length >= 60,
      note:
        meeting.summary.trim().length >= 60
          ? "Long enough to stand on its own for someone who was not there."
          : "Very short — check it still says what the meeting was about.",
    },
    {
      label: "Every action has an owner",
      ok: unassigned.length === 0,
      note:
        unassigned.length === 0
          ? meeting.actionItems.length
            ? "Each action item names who is doing it."
            : "No action items came out of this meeting."
          : `${unassigned.length} action item${unassigned.length === 1 ? " has" : "s have"} no owner yet — unowned actions are the ones that slip.`,
    },
    {
      label: "Due dates set",
      ok: undated.length === 0,
      note:
        undated.length === 0
          ? "Every action item has a day attached."
          : `${undated.length} action item${undated.length === 1 ? " has" : "s have"} no due date.`,
    },
    {
      label: "Decisions captured",
      ok: meeting.decisions.length > 0,
      note:
        meeting.decisions.length > 0
          ? `${meeting.decisions.length} decision${meeting.decisions.length === 1 ? "" : "s"} written down, not left in the room.`
          : "No decisions captured — fine for a catch-up, worth checking for a working meeting.",
    },
    {
      label: "Attendees listed",
      ok: meeting.attendees.length > 0,
      note: meeting.attendees.length
        ? `${meeting.attendees.join(", ")} were in the room.`
        : "No attendees recorded, so nobody can be sent the follow-up.",
    },
    {
      label: "UC-10 approval",
      ok: true,
      note: "A human approves the summary before it is shared outside the meeting.",
    },
  ];
}

/** The follow-up message the agent drafts from the meeting. */
export function followUpText(businessName: string, meeting: Meeting): string {
  const lines: string[] = [
    `${meeting.title} — ${meeting.when} (${businessName})`,
    "",
    meeting.summary,
  ];
  if (meeting.decisions.length) {
    lines.push("", "Decisions:");
    meeting.decisions.forEach((decision) => lines.push(`- ${decision}`));
  }
  if (meeting.actionItems.length) {
    lines.push("", "Action items:");
    meeting.actionItems.forEach((action) =>
      lines.push(
        `- [${action.done ? "x" : " "}] ${action.task} — ${action.owner}, due ${action.due}`,
      ),
    );
  }
  if (meeting.openQuestions.length) {
    lines.push("", "Still open:");
    meeting.openQuestions.forEach((question) => lines.push(`- ${question}`));
  }
  return lines.join("\n");
}
