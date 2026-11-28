"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Send } from "lucide-react";
import {
  answerQuestion,
  channelLabel,
  findings,
  getOverview,
  rate,
} from "./data";
import { Card, Heading, Metric, Tag } from "./primitives";
import { useWorkspaceStorage } from "./persistence";

const starterQuestion = "Where should we investigate first?";
const prompts = [
  "Compare the channels",
  "Show the evidence",
  "What should we change?",
];
const { channels, totals } = getOverview("Aug 2026");
const highest = channels.reduce((first, next) =>
  next.returns / next.orders > first.returns / first.orders ? next : first,
);
const listing = findings.find(({ id }) => id === "listing")!;

function ChannelAnswer({ question }: { question: string }) {
  const wantsAction = /what should we change|next action/i.test(question);
  return (
    <>
      <h3>
        {channelLabel(highest.name)} has the highest channel return rate at{" "}
        {rate(highest.returns, highest.orders)}%.
      </h3>
      <p>
        Across channels, {totals.returns} of{" "}
        {totals.orders.toLocaleString("en-IN")} eligible orders returned in
        August.
      </p>
      <div className="metrics">
        {[
          ...channels.map((channel) => ({
            ...channel,
            label: channelLabel(channel.name),
          })),
          { ...totals, label: "Overall" },
        ].map((channel) => (
          <Metric
            key={channel.label}
            label={channel.label}
            value={rate(channel.returns, channel.orders) + "%"}
            note={
              channel.returns + " of " + channel.orders.toLocaleString("en-IN")
            }
          />
        ))}
      </div>
      <div className="report-evidence">
        <h3>Observed in the fixture</h3>
        <ul>
          {[listing.counts, ...listing.observed].map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="report-hypothesis">
          <strong>Working hypothesis</strong> {listing.cause}
        </p>
      </div>
      {wantsAction && (
        <p>
          <strong>{listing.action}.</strong> {listing.success}
        </p>
      )}
      <div className="agent-controls">
        <Link href="/investigations#listing" className="text-button">
          View investigation <ArrowRight size={15} />
        </Link>
        <Link href="/actions#action-listing" className="text-button">
          Open related action <ArrowRight size={15} />
        </Link>
      </div>
    </>
  );
}

export function IntelligenceAgent() {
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
          description="Aug 2026 · All channels · Fixture analysis"
        >
          <div className="agent-exchanges" aria-live="polite">
            {questions.map((question, index) => (
              <div key={index}>
                <p className="question">{question}</p>
                <div className="agent-reply">
                  {question === starterQuestion ||
                  prompts.includes(question) ||
                  /compare.*channels|all.channel|highest.*return/i.test(
                    question,
                  ) ? (
                    <ChannelAnswer question={question} />
                  ) : (
                    <p>{answerQuestion(question)}</p>
                  )}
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
          <Tag>Fixture-based demo</Tag>
        </Card>
      </div>
    </>
  );
}
