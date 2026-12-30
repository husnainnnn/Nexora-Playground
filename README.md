# Nexora Agent Playground

A public, day-by-day replica of **Nexora** — a multi-tenant AI
micro-agent platform for businesses. A SuperAgent orchestrator routes
work to specialised department micro-agents (Marketing, Sales,
Operations), and a human approves every critical outbound action
before it goes out (UC-10).

This playground is a front-end demo: everything runs in the browser on
seeded demo data. No API keys, no backend, no real business data.

**Live:** https://husnainnnn.github.io/Nexora-Playground/

Built one feature a day over fifteen days (16–30 Dec 2026), the replica
is now complete: every section below is live. A good first tour is the
SuperAgent dashboard, one agent from each department, then the UC-10
approval queue — the human gate the whole platform hangs on.

## What's live

- **Landing page** — what Nexora is, the three departments, and how the
  SuperAgent + human-approval flow works.
- **Knowledge Base chat demo** (`/knowledge-base/`, also under
  Operations → Knowledge Agent) — ask questions about a fictional demo
  business, Cedar & Co. Furniture. Answers come from seeded demo
  documents with source citations, mirroring the real Knowledge Base
  agent's cited-answer behaviour.
- **Sign-in, sign-up and tenant workspaces** (`/login/`, `/signup/`) —
  demo-account sign-in with the platform's password rules and
  5-attempt / 30-second lock, workspace creation, and a sidebar
  workspace switcher across three seeded fictional businesses (Cedar &
  Co. Furniture, Bloom Dental Studio, Atlas Fitness Club), each with
  its own plan, role, agents and channels. State persists in
  `localStorage`; nothing leaves the browser.
- **SuperAgent dashboard** (`/dashboard/`) — the orchestrator view: type
  a request and watch it get classified and routed to one of the seven
  micro-agents, with matched keywords, routing confidence, runner-up,
  and the UC-10 approval gate explained. Includes a per-workspace agent
  map (Marketing / Sales / Operations, agents on or off by plan) and an
  activity feed filterable by department; requests you route are kept
  in `localStorage` per tenant.
- **Marketing Lead Agent** (`/marketing/leads/`) — enquiries from
  WhatsApp, Instagram, Messenger and Email scored on fit and recent
  activity, ranked who to contact first (Hot / Warm / Cold), with the
  points behind every score shown signal by signal. Filter by grade,
  change a lead's status, or add a lead and tick what you know about
  them to watch the agent score it live. Each workspace has its own
  pipeline; changes persist in `localStorage`. Workspaces without the
  Lead agent on their plan see it as a preview.
- **Marketing Content Agent** (`/marketing/content/`) — a saved brand
  voice per workspace (audience, traits, words to use and avoid,
  sign-off) and a post generator: pick a topic, channel (Instagram,
  WhatsApp, Messenger, Email), goal and call to action, and the agent
  writes three variants (Direct, Story, Question) formatted for that
  channel, each with live brand checks. Edit, copy, save to the draft
  library, or send for UC-10 approval — nothing is published until a
  human approves it. Drafts and status changes persist in
  `localStorage` per tenant; workspaces without the Content agent on
  their plan see it as a preview.
- **Marketing Campaign Agent** (`/marketing/campaigns/`) — a goal
  turned into a day-by-day plan: pick an audience, channels (WhatsApp,
  Instagram, Messenger, Email), duration and start, and the agent
  spreads the touches over the run at the times each channel tends to
  get read, ending with a follow-up, with plan checks (connected
  channels, spacing, UC-10) and a demo reach estimate. Save as a draft
  or send for UC-10 approval — nothing is scheduled until a human
  approves. Includes an upcoming-touches list and a campaign board
  (Draft / Waiting approval / Scheduled / Paused) with the full
  schedule per campaign; changes persist in `localStorage` per tenant.
  Workspaces without the Campaign agent on their plan see it as a
  preview.
- **Sales Proposal Agent** (`/sales/proposals/`) — a tailored proposal
  built from the workspace's own catalogue and prices: pick a client,
  add line items with quantities, set a discount, timeline and how long
  the prices are held, and the agent writes the proposal with subtotal,
  discount and total in the open, plus checks (named client, catalogue
  pricing, discount within policy, offer window, UC-10). Save as a
  draft, copy the proposal text, or send for UC-10 approval — nothing
  is sent to the customer until a human approves. Includes a proposal
  board (Draft / Waiting approval / Sent / Accepted) with the full text
  per proposal; changes persist in `localStorage` per tenant.
  Workspaces without the Proposal agent on their plan see it as a
  preview.
- **Sales Inbox Agent** (`/sales/inbox/`) — every customer conversation
  in one unified inbox across the workspace's connected channels
  (WhatsApp, Instagram, Messenger, Email), with a connected-channel
  strip, search, and status/channel filters. Each conversation shows
  the thread and how the agent read it: intent, confidence, the
  signals in the message, priority with its reason, and a suggested
  next step. The reply draft is editable, can be rewritten in a
  Friendly, Formal or Short tone, and runs checks (personal, fits the
  channel, no promises it cannot keep, channel connected, UC-10)
  before it is sent for approval. You can also simulate an incoming
  message and watch the agent classify it and draft the reply.
  Drafts, statuses and simulated messages persist in `localStorage`
  per tenant; workspaces without the Inbox agent on their plan see it
  as a preview.
- **Operations Meeting Agent** (`/operations/meetings/`) — recordings,
  call transcripts and rough notes turned into a short summary with
  key points, decisions, action items (owner and due day each) and the
  questions left open, plus the transcript the agent read. Tick actions
  off, edit the summary, copy the follow-up, or send it for UC-10
  approval — nothing is shared until a human approves. Paste your own
  notes and watch the reader classify each line in the open: "decided"
  lines become decisions, "Name will … by Friday" becomes an action
  item, questions stay open. An open-action-items list gathers what is
  still outstanding across meetings. Changes persist in `localStorage`
  per tenant; workspaces without the Meeting agent on their plan see it
  as a preview.
- **Operations Knowledge Agent** (`/operations/knowledge/`) — the
  document library behind the cited answers: per-workspace documents
  (policies, pricing, guides, FAQ) split into 500-token chunks with
  100 tokens of overlap, exactly as in the Nexora build, with a chunk
  viewer that shades the overlap, document checks (indexed, fresh,
  enough detail, no duplicate titles), and RAG stats (documents,
  indexed chunks and tokens, average chunk size, questions answered
  vs flagged). Ask a question and see the top-3 retrieved chunks with
  their relevance and matched terms before the cited answer; below the
  relevance floor the agent refuses to guess and flags the question
  for a human. Pause a document to watch answers change, or paste your
  own document and watch it chunk live before indexing. Changes
  persist in `localStorage` per tenant.
- **Approval queue — UC-10** (`/approvals/`) — the human-in-the-loop
  gate: every critical outbound action an agent drafts (customer
  replies, priced proposals, campaigns, shared follow-ups) waits here
  with the exact text that would go out, why it needs a human, and the
  checks the agent ran. Edit the draft and watch the checks re-run,
  then approve or reject with a note; only an approval lets it out, and
  every decision is written to an audit log. Filter by status or
  department, or simulate a fresh agent request hitting the gate.
  Decisions, edits and the audit log persist in `localStorage` per
  tenant.
- **Channels hub** (`/channels/`) — WhatsApp, Instagram, Messenger and
  Email connected once per workspace: each card shows the business
  identity on the channel, which agents use it, demo traffic, first
  response time and health checks (webhook receiving, WhatsApp 24-hour
  window, domain verification). Connect plays back the real setup steps
  (verify, grant permissions, register the webhook, test message);
  pause or disconnect and the hub says exactly what stops. A message
  flow simulator follows one incoming customer message through the
  webhook, SuperAgent routing, the micro-agent draft and the UC-10
  approval gate — including where the flow stops when a channel is not
  connected. Connection changes and the connection log persist in
  `localStorage` per tenant.
- **Analytics** (`/analytics/`) — agent performance, usage and outcomes
  per workspace: headline stats (tasks routed, staff time saved, drafts
  sent to UC-10, median approval wait), a tasks-per-day bar chart and
  department split over a 7 / 14 / 30-day range, a performance table for
  all seven micro-agents (tasks, finished clean, median draft time,
  approved-as-drafted rate, time saved, trend; agents outside the
  workspace's plan show as not on plan), UC-10 outcomes (approved as
  drafted / after edit / rejected / waiting, decisions by approver),
  channel traffic in and out with first-response times, and usage
  against the plan (tasks, seats, channels, knowledge chunks). The
  chosen range and department filter persist in `localStorage` per
  tenant; figures are seeded demo data per workspace.
- **Settings, team and billing** (`/settings/`) — the control room for
  one tenant: the business profile the agents introduce themselves with
  (name, industry, timezone, currency, customer language, working
  hours), the approval policy around UC-10 (reminder and escalation
  timing, the discount size that needs the Owner — the UC-10 gate
  itself can never be switched off), notification preferences, and
  checks that run before anything saves. The team tab lists every
  member with Husnain Sattar first, their role, department and UC-10
  decisions, a permissions table for Owner / Admin / Member, invites
  that hold a seat until accepted or revoked, and role changes with a
  last-Owner guard. The billing tab compares the Starter, Growth and
  Scale plans (seats, micro-agents, channels, monthly task allowance)
  on monthly or annual pricing, blocks a downgrade the workspace has
  outgrown and says why, and shows the billing email, payment method
  and past invoices. What can be changed depends on Husnain's role in
  the workspace — Owner at Cedar & Co., Admin at Bloom Dental, Member
  (read-only) at Atlas Fitness. Settings can be exported as JSON or
  reset to the seeded demo state, with a recent-activity log; changes
  persist in `localStorage` per tenant and no payment is ever taken.
- **Platform shell** (the sidebar sections) — the full platform
  navigation: Dashboard (SuperAgent), Marketing (Lead, Content and
  Campaign), Sales (Proposal and Inbox), Operations (Meeting and
  Knowledge), Approvals (UC-10), Channels, Analytics and Settings.
  Every section of the platform replica is built and live; the
  homepage links to all of them in one tour list.

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Production build (static export, as deployed to GitHub Pages):

```bash
npm run build
```

## Tech

- Next.js (App Router) + TypeScript + Tailwind CSS
- Static export (`output: "export"`), deployed to GitHub Pages under
  `/Nexora-Playground/` via the workflow in `.github/workflows/`
- Demo data only — see `src/lib/knowledge.ts` for the seeded documents

## About Nexora

Nexora is a final-year project at FAST NUCES, Chiniot-Faisalabad
Campus, by Husnain Sattar, Rana Umer Hassan and Abdul Moeed,
supervised by Dr Ch. Usman Ghous.
