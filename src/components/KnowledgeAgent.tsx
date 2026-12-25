"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useTenant } from "@/components/TenantProvider";
import {
  CHUNK_TOKENS,
  DOC_CATEGORIES,
  DOC_STATUSES,
  OVERLAP_TOKENS,
  TOP_K,
  askKnowledge,
  checkDoc,
  chunkDocument,
  estimateTokens,
  sampleDoc,
  seedDocs,
  suggestedQuestions,
  type DocCategory,
  type DocStatus,
  type KnowledgeDoc,
  type KnowledgeReply,
} from "@/lib/knowledgeBase";

// Operations Knowledge agent (Day 10).
//
// The document library behind the agent: every document is split into
// 500-token chunks with 100 tokens of overlap, questions retrieve the
// closest chunks, and answers cite the document and chunk they came
// from. If retrieval finds nothing relevant, the agent flags the
// question for a human instead of guessing. Documents you add, pause or
// resume, and the questions you ask, are kept in localStorage per
// workspace.

interface AskedQuestion {
  question: string;
  answered: boolean;
  citations: string[];
}

interface KnowledgeState {
  added: KnowledgeDoc[];
  status: Record<string, DocStatus>;
  asked: AskedQuestion[];
}

const EMPTY_STATE: KnowledgeState = { added: [], status: {}, asked: [] };

function storageKey(tenantId: string) {
  return `nexora-playground:knowledge:${tenantId}`;
}

// Tiny external store over localStorage, one library per workspace (same
// pattern as the other agents): static prerender shows the seeded
// documents, then persisted changes swap in on the client.
const knowledgeCache = new Map<string, KnowledgeState>();
const knowledgeListeners = new Set<() => void>();

function readState(tenantId: string): KnowledgeState {
  const cached = knowledgeCache.get(tenantId);
  if (cached) return cached;
  let state = EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(storageKey(tenantId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<KnowledgeState>;
      state = {
        added: Array.isArray(parsed.added) ? parsed.added : [],
        status: parsed.status ?? {},
        asked: Array.isArray(parsed.asked) ? parsed.asked : [],
      };
    }
  } catch {
    state = EMPTY_STATE;
  }
  knowledgeCache.set(tenantId, state);
  return state;
}

function writeState(tenantId: string, state: KnowledgeState) {
  knowledgeCache.set(tenantId, state);
  try {
    window.localStorage.setItem(storageKey(tenantId), JSON.stringify(state));
  } catch {
    // Storage unavailable (private mode); the library still works now.
  }
  knowledgeListeners.forEach((listener) => listener());
}

function statusClasses(status: DocStatus) {
  if (status === "Indexed") return "bg-emerald-100 text-emerald-800";
  if (status === "Needs review") return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-600";
}

function newDocId(): string {
  return `mine-${Date.now()}`;
}

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-nexora-500 focus:outline-none focus:ring-2 focus:ring-nexora-200";

export default function KnowledgeAgent() {
  const { tenant } = useTenant();
  // Keyed by workspace so switching tenant resets the library.
  return <Library key={tenant.id} />;
}

function Library() {
  const { tenant, user } = useTenant();
  const state = useSyncExternalStore(
    (listener) => {
      knowledgeListeners.add(listener);
      return () => knowledgeListeners.delete(listener);
    },
    () => readState(tenant.id),
    () => EMPTY_STATE,
  );

  const docs = useMemo(
    () =>
      [...state.added, ...seedDocs(tenant.id)].map((doc) => ({
        ...doc,
        status: state.status[doc.id] ?? doc.status,
      })),
    [state, tenant.id],
  );

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | DocCategory>(
    "All",
  );
  const [statusFilter, setStatusFilter] = useState<"All" | DocStatus>("All");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<KnowledgeReply | null>(null);
  const [askedText, setAskedText] = useState("");

  // Add-a-document form.
  const [formTitle, setFormTitle] = useState("");
  const [formCategory, setFormCategory] = useState<DocCategory>("Policy");
  const [formBody, setFormBody] = useState("");

  const indexedDocs = docs.filter((doc) => doc.status === "Indexed");
  const indexedChunks = indexedDocs.flatMap((doc) => chunkDocument(doc));
  const indexedTokens = indexedChunks.reduce(
    (sum, chunk) => sum + chunk.tokens,
    0,
  );
  const answeredCount = state.asked.filter((item) => item.answered).length;
  const flaggedCount = state.asked.length - answeredCount;

  const visible = docs.filter((doc) => {
    if (categoryFilter !== "All" && doc.category !== categoryFilter)
      return false;
    if (statusFilter !== "All" && doc.status !== statusFilter) return false;
    const haystack = `${doc.title} ${doc.category} ${doc.body}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase());
  });

  const selected = docs.find((doc) => doc.id === selectedId) ?? null;
  const formPreview: KnowledgeDoc | null =
    formBody.trim().length > 0
      ? {
          id: "preview",
          title: formTitle.trim() || "Untitled document",
          category: formCategory,
          source: "Manual entry",
          updated: "Updated today",
          updatedDaysAgo: 0,
          owner: user?.name ?? "Husnain Sattar",
          status: "Indexed",
          body: formBody.trim(),
        }
      : null;
  const previewChunks = formPreview ? chunkDocument(formPreview) : [];

  function setDocStatus(doc: KnowledgeDoc, status: DocStatus) {
    writeState(tenant.id, {
      ...state,
      status: { ...state.status, [doc.id]: status },
    });
    setNotice(
      status === "Indexed"
        ? `"${doc.title}" is indexed again — answers can use it.`
        : status === "Paused"
          ? `"${doc.title}" is paused — retrieval will skip it until you resume it.`
          : `"${doc.title}" is marked for review and out of the index.`,
    );
  }

  function deleteDoc(doc: KnowledgeDoc) {
    writeState(tenant.id, {
      ...state,
      added: state.added.filter((item) => item.id !== doc.id),
    });
    if (selectedId === doc.id) setSelectedId(null);
    setNotice(`"${doc.title}" deleted from this workspace's library.`);
  }

  function ask(raw: string) {
    const text = raw.trim();
    if (!text) return;
    const result = askKnowledge(text, docs);
    setAskedText(text);
    setReply(result);
    setQuestion("");
    writeState(tenant.id, {
      ...state,
      asked: [
        {
          question: text,
          answered: result.answered,
          citations: result.citations,
        },
        ...state.asked,
      ].slice(0, 20),
    });
  }

  function addDoc() {
    if (!formPreview || !formTitle.trim()) return;
    const doc: KnowledgeDoc = {
      ...formPreview,
      id: newDocId(),
      mine: true,
    };
    writeState(tenant.id, { ...state, added: [doc, ...state.added] });
    setSelectedId(doc.id);
    setFormTitle("");
    setFormBody("");
    setNotice(
      `"${doc.title}" indexed: ${chunkDocument(doc).length} chunk(s), ${estimateTokens(doc.body)} tokens. Ask a question against it above.`,
    );
  }

  const stats: Array<[string, string]> = [
    ["Documents", String(docs.length)],
    ["Indexed chunks", String(indexedChunks.length)],
    ["Tokens indexed", indexedTokens.toLocaleString()],
    [
      "Avg chunk size",
      indexedChunks.length
        ? `${Math.round(indexedTokens / indexedChunks.length)} tokens`
        : "—",
    ],
    [
      "Questions answered",
      state.asked.length ? `${answeredCount} of ${state.asked.length}` : "None yet",
    ],
    ["Flagged for a human", String(flaggedCount)],
  ];

  return (
    <div className="space-y-6">
      {/* RAG stats */}
      <section
        aria-label="Knowledge base statistics"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {stats.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3"
          >
            <p className="text-lg font-bold text-nexora-900">{value}</p>
            <p className="text-xs font-medium text-slate-500">{label}</p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white px-5 py-4">
        <h2 className="text-sm font-semibold text-nexora-900">
          How retrieval is set up
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Documents are split into {CHUNK_TOKENS}-token chunks with{" "}
          {OVERLAP_TOKENS} tokens of overlap, the top {TOP_K} closest
          chunks are retrieved per question, and every answer must cite
          its document. Below the relevance floor the agent refuses to
          guess and flags the question for a human. In the Nexora build
          this pipeline was evaluated on 8 questions: faithfulness 100%,
          recall@5 100%, answer F1 84.6%, citation accuracy 91.7%. Here,
          keyword overlap stands in for vector similarity so you can see
          exactly why a chunk was picked.
        </p>
      </section>

      {/* Ask the agent */}
      <section
        aria-label="Ask the Knowledge agent"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4"
      >
        <h2 className="text-base font-semibold text-nexora-900">
          Ask {tenant.name}&apos;s documents
        </h2>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {suggestedQuestions(tenant.id).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => ask(item)}
              className="rounded-full border border-nexora-200 bg-white px-3 py-1.5 text-xs font-medium text-nexora-800 transition-colors hover:bg-nexora-50"
            >
              {item}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(question);
          }}
          className="mt-3 flex gap-2"
        >
          <label htmlFor="knowledge-question" className="sr-only">
            Ask a question against the indexed documents
          </label>
          <input
            id="knowledge-question"
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about prices, policies, hours…"
            className={inputClasses}
          />
          <button
            type="submit"
            disabled={!question.trim()}
            className="shrink-0 rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Ask
          </button>
        </form>

        {reply && (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-500">
              You asked:{" "}
              <span className="font-medium text-slate-800">{askedText}</span>
            </p>
            <div
              className={
                reply.answered
                  ? "rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
                  : "rounded-lg border border-amber-200 bg-amber-50 px-4 py-3"
              }
            >
              <p className="text-sm leading-relaxed text-slate-800">
                {reply.text}
              </p>
              {reply.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {reply.citations.map((citation) => (
                    <span
                      key={citation}
                      className="rounded-full bg-nexora-50 px-2 py-0.5 text-xs font-medium text-nexora-800"
                    >
                      Source: {citation}
                    </span>
                  ))}
                </div>
              )}
              {!reply.answered && (
                <p className="mt-2 text-xs font-medium text-amber-800">
                  Flagged for a human — no citation, no guess.
                </p>
              )}
            </div>

            {reply.retrieved.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                  Retrieved chunks (top {TOP_K})
                </h3>
                <ul className="mt-2 space-y-2">
                  {reply.retrieved.map((item) => (
                    <li
                      key={`${item.chunk.docId}-${item.chunk.index}`}
                      className="rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-nexora-900">
                          {item.chunk.docTitle} · chunk {item.chunk.index} of{" "}
                          {item.chunk.total}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          {item.relevance}% of question terms · matched:{" "}
                          {item.matched.join(", ")}
                        </p>
                      </div>
                      <div
                        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-nexora-teal"
                          style={{ width: `${item.relevance}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {state.asked.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <h3 className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
              Recent questions in this workspace
            </h3>
            <ul className="mt-2 space-y-1.5">
              {state.asked.slice(0, 5).map((item, index) => (
                <li
                  key={`${item.question}-${index}`}
                  className="flex flex-wrap items-baseline gap-x-2 text-sm"
                >
                  <span
                    className={
                      item.answered
                        ? "rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800"
                        : "rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
                    }
                  >
                    {item.answered ? "Answered" : "Flagged"}
                  </span>
                  <span className="text-slate-700">{item.question}</span>
                  {item.citations[0] && (
                    <span className="text-xs text-slate-400">
                      {item.citations[0]}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {notice && (
        <p
          role="status"
          className="rounded-lg border border-nexora-200 bg-nexora-50 px-4 py-2.5 text-sm text-nexora-900"
        >
          {notice}
        </p>
      )}

      {/* Document library */}
      <section
        aria-label="Document library"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4"
      >
        <h2 className="text-base font-semibold text-nexora-900">
          Document library — {tenant.name}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Only Indexed documents answer questions. Pause one and ask again
          to watch the answer change — or get flagged.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <div>
            <label htmlFor="doc-search" className="sr-only">
              Search documents
            </label>
            <input
              id="doc-search"
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search documents…"
              className={inputClasses}
            />
          </div>
          <div>
            <label htmlFor="doc-category" className="sr-only">
              Filter by category
            </label>
            <select
              id="doc-category"
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value as "All" | DocCategory)
              }
              className={inputClasses}
            >
              <option value="All">All categories</option>
              {DOC_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="doc-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="doc-status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as "All" | DocStatus)
              }
              className={inputClasses}
            >
              <option value="All">All statuses</option>
              {DOC_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No documents match that filter.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {visible.map((doc) => {
              const chunks = chunkDocument(doc);
              const isSelected = selectedId === doc.id;
              return (
                <li key={doc.id} className="py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-nexora-900">
                        {doc.title}
                        {doc.mine && (
                          <span className="ml-2 rounded-full bg-nexora-50 px-2 py-0.5 text-xs font-medium text-nexora-800">
                            Added by you
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {doc.category} · {doc.source} · {doc.updated} ·
                        owner {doc.owner} · {chunks.length} chunk
                        {chunks.length === 1 ? "" : "s"} ·{" "}
                        {estimateTokens(doc.body)} tokens
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClasses(doc.status)}`}
                    >
                      {doc.status}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedId(isSelected ? null : doc.id)
                      }
                      className="rounded-lg border border-nexora-200 px-3 py-1.5 text-xs font-semibold text-nexora-800 transition-colors hover:bg-nexora-50"
                    >
                      {isSelected ? "Hide chunks" : "View chunks"}
                    </button>
                    {doc.status === "Indexed" ? (
                      <button
                        type="button"
                        onClick={() => setDocStatus(doc, "Paused")}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        Pause indexing
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDocStatus(doc, "Indexed")}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        {doc.status === "Paused"
                          ? "Resume indexing"
                          : "Approve & index"}
                      </button>
                    )}
                    {doc.mine && (
                      <button
                        type="button"
                        onClick={() => deleteDoc(doc)}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Chunk viewer */}
      {selected && (
        <section
          aria-label={`Chunks of ${selected.title}`}
          className="rounded-xl border border-slate-200 bg-white px-5 py-4"
        >
          <h2 className="text-base font-semibold text-nexora-900">
            {selected.title} — chunk viewer
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Split into {chunkDocument(selected).length} chunk(s) of about{" "}
            {CHUNK_TOKENS} tokens. The shaded opening of each later chunk
            is the {OVERLAP_TOKENS}-token overlap repeated from the chunk
            before it, so answers that straddle a boundary are not lost.
          </p>

          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {checkDoc(selected, docs).map((check) => (
              <li
                key={check.label}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <span
                  className={
                    check.ok
                      ? "font-semibold text-emerald-700"
                      : "font-semibold text-amber-700"
                  }
                >
                  {check.ok ? "Pass" : "Check"} — {check.label}
                </span>
                <span className="block text-xs text-slate-500">
                  {check.detail}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-3">
            {chunkDocument(selected).map((chunk) => {
              const words = chunk.text.split(/\s+/);
              const overlap = words.slice(0, chunk.overlapWords).join(" ");
              const rest = words.slice(chunk.overlapWords).join(" ");
              return (
                <article
                  key={chunk.index}
                  className="rounded-lg border border-slate-200 px-4 py-3"
                >
                  <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                    Chunk {chunk.index} of {chunk.total} · {chunk.tokens}{" "}
                    tokens
                    {chunk.overlapWords > 0 &&
                      ` · ${OVERLAP_TOKENS} tokens overlap`}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {overlap && (
                      <span className="rounded bg-amber-100 px-0.5">
                        {overlap}{" "}
                      </span>
                    )}
                    {rest}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Add a document */}
      <section
        aria-label="Add a document"
        className="rounded-xl border border-slate-200 bg-white px-5 py-4"
      >
        <h2 className="text-base font-semibold text-nexora-900">
          Add a document
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Paste policy or price text and watch it chunk live. Once indexed
          it answers questions straight away — try asking about something
          only your new document mentions.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="new-doc-title"
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Title
            </label>
            <input
              id="new-doc-title"
              type="text"
              value={formTitle}
              onChange={(event) => setFormTitle(event.target.value)}
              placeholder="e.g. Delivery Policy"
              className={inputClasses}
            />
          </div>
          <div>
            <label
              htmlFor="new-doc-category"
              className="mb-1 block text-xs font-semibold text-slate-600"
            >
              Category
            </label>
            <select
              id="new-doc-category"
              value={formCategory}
              onChange={(event) =>
                setFormCategory(event.target.value as DocCategory)
              }
              className={inputClasses}
            >
              {DOC_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3">
          <label
            htmlFor="new-doc-body"
            className="mb-1 block text-xs font-semibold text-slate-600"
          >
            Document text
          </label>
          <textarea
            id="new-doc-body"
            value={formBody}
            onChange={(event) => setFormBody(event.target.value)}
            rows={6}
            placeholder="Paste the document text here…"
            className={inputClasses}
          />
        </div>

        {formPreview && (
          <p className="mt-2 text-sm text-slate-600">
            Live preview: {estimateTokens(formPreview.body)} tokens →{" "}
            {previewChunks.length} chunk
            {previewChunks.length === 1 ? "" : "s"}
            {previewChunks.length > 1 &&
              ` (${previewChunks.map((chunk) => chunk.tokens).join(" + ")} tokens, ${OVERLAP_TOKENS}-token overlap)`}
            .
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={addDoc}
            disabled={!formTitle.trim() || !formBody.trim()}
            className="rounded-lg bg-nexora-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Index document
          </button>
          <button
            type="button"
            onClick={() => {
              const sample = sampleDoc(tenant.id);
              setFormTitle(sample.title);
              setFormBody(sample.body);
            }}
            className="rounded-lg border border-nexora-200 px-4 py-2 text-sm font-semibold text-nexora-800 transition-colors hover:bg-nexora-50"
          >
            Use sample document
          </button>
        </div>
      </section>
    </div>
  );
}
