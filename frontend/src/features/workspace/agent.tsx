"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Send } from "lucide-react";
import { Card, Heading, Tag } from "./primitives";
import { useWorkspaceStorage } from "./persistence";
import { pilotRequest } from "./pilot-api";

const starterQuestion = "Where should we investigate first?";
const prompts = [
  "Compare the channels",
  "Show the evidence",
  "What should we change?",
];
type Reply = {
  answer: string;
  method: string;
  findings: {
    title: string;
    hypothesis: string;
    sources: { id: string; text: string; grade: string | null }[];
  }[];
};

function AgentReply({ question }: { question: string }) {
  const [reply, setReply] = useState<Reply>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    pilotRequest<Reply>("ask", { question }, controller.signal)
      .then(setReply)
      .catch((error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [question, attempt]);

  if (error)
    return (
      <div role="alert">
        <p>{error}</p>
        <button
          type="button"
          className="secondary-button"
          onClick={() => {
            setError("");
            setAttempt((previous) => previous + 1);
          }}
        >
          Retry answer
        </button>
      </div>
    );
  if (!reply) return <p role="status">Checking source records…</p>;
  return (
    <>
      <p>{reply.answer}</p>
      <Tag>{reply.method}</Tag>
      {reply.findings.map((finding) => (
        <div className="report-evidence" key={finding.title}>
          <h3>{finding.title}</h3>
          <ul>
            {finding.sources.map((source) => (
              <li key={source.id}>
                <Link href={"/pilot#order-" + source.id}>{source.id}</Link> ·{" "}
                {source.text}
                {source.grade && <> · QC {source.grade}</>}
              </li>
            ))}
          </ul>
          <p className="report-hypothesis">
            <strong>Working hypothesis</strong> {finding.hypothesis}
          </p>
        </div>
      ))}
      <div className="agent-controls">
        <Link href="/pilot" className="text-button">
          Review pilot evidence <ArrowRight size={15} />
        </Link>
      </div>
    </>
  );
}

export function IntelligenceAgent({ datasetName }: { datasetName?: string } = {}) {
  const { snapshot, error, busy, save, retry } = useWorkspaceStorage();
  const [active, setActive] = useState<string | null>("example");
  const [draft, setDraft] = useState("");
  const conversations = snapshot?.conversations ?? [];
  const current = conversations.find(({ id }) => id === active);
  const questions =
    active === "example" ? [starterQuestion] : (current?.questions ?? []);
  const title =
    active === "example"
      ? "What is driving returns?"
      : (questions[0] ?? "New conversation");

  async function ask(question: string) {
    const text = question.trim();
    if (!text || !snapshot || busy) return;
    const id = current?.id ?? crypto.randomUUID();
    if (await save({ kind: "question", conversation: id, question: text })) {
      setActive(id);
      setDraft("");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(draft);
  }

  return (
    <>
      <Heading
        title="Intelligence Agent"
        description="Investigate returns and trace recommendations to the evidence."
        actions={
          <button
            className="primary-button"
            onClick={() => {
              setActive(null);
              setDraft("");
            }}
          >
            <Plus size={16} /> New conversation
          </button>
        }
      />
      {error && (
        <p role="alert" className="panel">
          {error}{" "}
          <button className="secondary-button" onClick={retry}>
            Reload saved work
          </button>
        </p>
      )}
      <div className="agent-grid">
        <Card
          title="Conversations"
          description={
            snapshot
              ? "Saved to your account"
              : error
                ? "Saved work unavailable"
                : "Loading saved work…"
          }
        >
          <div className="agent-threads">
            <button
              className="secondary-button"
              aria-pressed={active === "example"}
              onClick={() => {
                setActive("example");
                setDraft("");
              }}
            >
              What is driving returns?
            </button>
            {conversations.map((item) => (
              <button
                key={item.id}
                className="secondary-button"
                aria-pressed={active === item.id}
                onClick={() => {
                  setActive(item.id);
                  setDraft("");
                }}
              >
                {item.questions[0]}
              </button>
            ))}
          </div>
        </Card>
        <Card
          title={title}
          description={datasetName ?? "Aug 2026 · All channels · Fixture analysis"}
        >
          <div className="agent-exchanges" aria-live="polite">
            {questions.map((question, index) => (
              <div key={active + "-" + index}>
                <p className="question">{question}</p>
                <div className="agent-reply">
                  <AgentReply key={question} question={question} />
                </div>
              </div>
            ))}
          </div>
          <div className="agent-controls">
            {prompts.map((prompt) => (
              <button
                className="secondary-button"
                key={prompt}
                disabled={!snapshot || busy}
                onClick={() => ask(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
          <form className="agent-composer" onSubmit={submit}>
            <input
              aria-label="Question"
              placeholder="Ask about a return trend, creative, or investigation…"
              maxLength={300}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <button
              type="submit"
              className="primary-button"
              disabled={!draft.trim() || !snapshot || busy}
            >
              Send <Send size={16} />
            </button>
          </form>
          <Tag>{datasetName ? "Uploaded records" : "Fixture-based demo"}</Tag>
        </Card>
      </div>
    </>
  );
}
