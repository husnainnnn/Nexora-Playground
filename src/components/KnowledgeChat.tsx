"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEMO_BUSINESS,
  SUGGESTED_QUESTIONS,
  answerQuestion,
} from "@/lib/knowledge";

interface Message {
  role: "user" | "agent";
  text: string;
  citations?: string[];
}

const GREETING: Message = {
  role: "agent",
  text: `Assalam-o-Alaikum! I am the Knowledge Base agent for ${DEMO_BUSINESS}, a demo business. Ask me anything about delivery, returns, warranty, payment or opening hours — I answer from the business's documents and show my sources.`,
};

function BookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5"
      aria-hidden="true"
    >
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="m22 2-7 20-4-9-9-4Z" />
      <path d="M22 2 11 13" />
    </svg>
  );
}

export default function KnowledgeChat() {
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function ask(raw: string) {
    const question = raw.trim();
    if (!question || typing) return;
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setInput("");
    setTyping(true);
    const answer = answerQuestion(question);
    timerRef.current = setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { role: "agent", text: answer.text, citations: answer.citations },
      ]);
      setTyping(false);
    }, 750);
  }

  return (
    <section
      aria-label="Knowledge Base chat demo"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-nexora-900 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-white">
            {DEMO_BUSINESS}
          </p>
          <p className="text-xs text-nexora-200">
            Knowledge Base agent · demo business, demo documents
          </p>
        </div>
        <span className="rounded-full bg-nexora-teal px-2.5 py-1 text-xs font-semibold text-white">
          Demo
        </span>
      </div>

      <div
        ref={scrollRef}
        className="max-h-[26rem] space-y-3 overflow-y-auto bg-slate-50 px-4 py-4"
        aria-live="polite"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={
              message.role === "user" ? "flex justify-end" : "flex justify-start"
            }
          >
            <div
              className={
                message.role === "user"
                  ? "max-w-[85%] rounded-2xl rounded-br-sm bg-nexora-700 px-4 py-2.5 text-sm leading-relaxed text-white"
                  : "max-w-[85%] rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-2.5 text-sm leading-relaxed text-slate-800"
              }
            >
              <p>{message.text}</p>
              {message.citations && message.citations.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {message.citations.map((doc) => (
                    <span
                      key={doc}
                      className="inline-flex items-center gap-1 rounded-full bg-nexora-50 px-2 py-0.5 text-xs font-medium text-nexora-800"
                    >
                      <BookIcon />
                      Source: {doc}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {typing && (
          <div className="flex justify-start" aria-label="Agent is typing">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-4 py-3">
              <span className="typing-dot h-2 w-2 rounded-full bg-nexora-500" />
              <span className="typing-dot h-2 w-2 rounded-full bg-nexora-500" />
              <span className="typing-dot h-2 w-2 rounded-full bg-nexora-500" />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 px-4 py-3">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => ask(question)}
              disabled={typing}
              className="rounded-full border border-nexora-200 bg-white px-3 py-1.5 text-xs font-medium text-nexora-800 transition-colors hover:bg-nexora-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {question}
            </button>
          ))}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            ask(input);
          }}
          className="flex gap-2"
        >
          <label htmlFor="kb-question" className="sr-only">
            Ask the Knowledge Base agent
          </label>
          <input
            id="kb-question"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={`Ask about ${DEMO_BUSINESS}…`}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-nexora-500 focus:ring-2 focus:ring-nexora-100"
          />
          <button
            type="submit"
            disabled={typing || !input.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-nexora-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-nexora-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SendIcon />
            Ask
          </button>
        </form>
        <p className="mt-2 text-xs text-slate-400">
          Demo only: answers come from seeded demo documents in your
          browser. No data leaves this page.
        </p>
      </div>
    </section>
  );
}
