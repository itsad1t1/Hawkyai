"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Activity,
  UserRound,
  ArrowRight,
  CircleHelp,
  Clapperboard,
  Database,
  FlaskConical,
  LayoutGrid,
  ListChecks,
  Menu,
  PackageOpen,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import {
  answerQuestion,
  getOverview,
  rate,
  sections,
  type Section,
} from "./data";
import { usePersona } from "./persona-context";
import { getPrompts, personaIds, personas } from "./personas";
import { answerPersonaQuestion } from "./persona-data";
import { Investigations, Actions, Experiments, Sources } from "./views";
import { Overview } from "./overview-view";
import { Returns } from "./returns-view";
import { Creatives } from "./creatives-view";
import {
  ReportingControls,
  hasCohort,
  hasFilters,
  selectedChannels,
  useReporting,
  websiteOnly,
} from "./reporting";

import { Tag } from "./primitives";

const icons = {
  overview: LayoutGrid,
  returns: PackageOpen,
  creatives: Clapperboard,
  investigations: Search,
  actions: ListChecks,
  experiments: FlaskConical,
  sources: Database,
};
const views = {
  overview: Overview,
  returns: Returns,
  creatives: Creatives,
  investigations: Investigations,
  actions: Actions,
  experiments: Experiments,
  sources: Sources,
};

function Assistant({
  section,
  onClose,
}: {
  section: Section;
  onClose: () => void;
}) {
  const [question, setQuestion] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
  }, []);
  const [exchange, setExchange] = useState<{
    question: string;
    answer: string;
    scope: string;
  }>();
  const { id, persona } = usePersona();
  const { report } = useReporting();
  const scope = JSON.stringify({ id, ...report });
  const prompts = getPrompts(id, section);

  function ask(text: string) {
    const value = text.trim();
    if (!value) return;
    const match = [...prompts, ...persona.questions].find(
      (prompt) => prompt.text.toLowerCase() === value.toLowerCase(),
    );
    const topic = match?.topic;
    const overview = getOverview(report.period);
    let answer: string;
    if (
      !hasCohort(report) &&
      websiteOnly(report) &&
      (topic === "financial" || topic === "margin")
    ) {
      answer =
        topic === "financial"
          ? `The ${report.period} Shopify fixture shows ${overview.leakage} in reported refund exposure. Reconciled net retained revenue is unavailable.`
          : `The ${report.period} reported contribution margin is ${overview.margin}, ${(18 - Number.parseFloat(overview.margin)).toFixed(1)} percentage points below 18%.`;
    } else if (
      !hasCohort(report) &&
      /channel|amazon|myntra|shopify/i.test(value) &&
      !topic
    ) {
      answer =
        selectedChannels(report)
          .map(
            (channel) =>
              `${channel.name}: ${channel.returns} / ${channel.orders} returned (${rate(channel.returns, channel.orders)}%).`,
          )
          .join(" ") + " Marketplace counts are aggregate.";
    } else if (report.period === "Jul 2026") {
      answer =
        "This answer needs August-only evidence. July supports website and channel aggregates, with no creative, complaint, SKU, or customer detail.";
    } else if (
      hasFilters(report) &&
      (!websiteOnly(report) || hasCohort(report))
    ) {
      answer =
        "The mock evidence does not support this question for the selected filters. See the relevant breakdown or reset reporting for the August fixture.";
    } else {
      answer = topic ? answerPersonaQuestion(topic, id) : answerQuestion(value);
    }
    setExchange({ question: value, answer, scope });
    setQuestion("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(question);
  }

  return (
    <aside
      className="assistant panel"
      id="return-assistant"
      aria-label="Return assistant"
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <header>
        <span className="assistant-icon">
          <Sparkles size={18} />
        </span>
        <div>
          <h2>Return assistant</h2>
          <p>
            Mock answers · {persona.name} · {report.period} ·{" "}
            {sections.find((item) => item.id === section)?.label}
          </p>
        </div>
        <button
          className="icon-button"
          aria-label="Close assistant"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </header>
      <div className="assistant-body">
        <p>
          Ask about the evidence behind returns, creative performance, or
          attribution.
        </p>
        <div className="prompts">
          {prompts.map((prompt) => (
            <button key={prompt.text} onClick={() => ask(prompt.text)}>
              {prompt.text}
              <ArrowRight size={14} />
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {exchange?.scope === scope && (
            <>
              <p className="question">{exchange.question}</p>
              <p className="answer">{exchange.answer}</p>
            </>
          )}
        </div>
      </div>
      <form onSubmit={submit}>
        <input
          ref={input}
          aria-label="Question"
          placeholder="Ask about your returns…"
          value={question}
          maxLength={300}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button
          className="icon-button"
          type="submit"
          aria-label="Send question"
          disabled={!question.trim()}
        >
          <Send size={17} />
        </button>
      </form>
    </aside>
  );
}

export function Workspace({ section }: { section: Section }) {
  const [assistant, setAssistant] = useState(false);
  const [menu, setMenu] = useState(false);
  const { id, ready, persona, selectPersona } = usePersona();
  const assistantButton = useRef<HTMLButtonElement>(null);
  const View = views[section];
  const active = sections.find((item) => item.id === section)?.label;

  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-content">
        Skip to content
      </a>
      <aside
        className={`sidebar ${menu ? "is-open" : ""}`}
        id="workspace-navigation"
      >
        <Link
          href="/overview"
          className="brand"
          aria-label="Hawky Return Intelligence overview"
        >
          <span className="brand-mark">
            <Activity size={23} strokeWidth={2.4} />
          </span>
          <span>
            <strong>
              Hawky<span className="brand-dot">.ai</span>
            </strong>
            <small>Return Intelligence</small>
          </span>
        </Link>
        <nav aria-label="Workspace" className="nav">
          <div className="tenant">
            <span className="tenant-mark">B</span>
            <span>
              <strong>Breltz Bags</strong>
              <small>Customer workspace</small>
            </span>
          </div>
          <p className="nav-label">Workspace</p>
          {sections.map(({ id, label }) => {
            const Icon = icons[id];
            return (
              <Link
                key={id}
                href={`/${id}`}
                onClick={() => setMenu(false)}
                aria-current={section === id ? "page" : undefined}
                data-persona-focus={
                  ready && persona.focus === id ? "true" : undefined
                }
              >
                <Icon size={17} strokeWidth={1.8} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <Link href="/smoke">
            <CircleHelp size={16} /> Connection status
          </Link>
          <div>
            <span className="environment-dot" /> Demo workspace
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <div className="topbar">
          <div className="crumb">
            <button
              className="icon-button menu-toggle"
              aria-label={menu ? "Close navigation" : "Open navigation"}
              aria-expanded={menu}
              aria-controls="workspace-navigation"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={21} /> : <Menu size={21} />}
            </button>
            <span>Breltz Bags</span>
            <span className="slash">/</span>
            <strong>{active}</strong>
          </div>
          <div className="top-actions">
            <label className="persona">
              <UserRound size={15} aria-hidden="true" />
              <span className="sr-only">Demo persona</span>
              <select
                value={ready ? id : ""}
                disabled={!ready}
                onChange={(event) => selectPersona(event.target.value)}
                title={persona.role}
              >
                {!ready && <option value="">Loading persona…</option>}
                {personaIds.map((option) => (
                  <option key={option} value={option}>
                    {personas[option].label}
                  </option>
                ))}
              </select>
            </label>
            <button
              ref={assistantButton}
              className="assistant-toggle"
              type="button"
              aria-expanded={assistant}
              aria-controls={assistant ? "return-assistant" : undefined}
              onClick={() => setAssistant(!assistant)}
            >
              <Sparkles size={17} />
              <span>Ask assistant</span>
            </button>
          </div>
        </div>
        <main className="content" id="workspace-content">
          {ready ? (
            <>
              <ReportingControls />
              <View />
            </>
          ) : (
            <p className="panel persona-loading" role="status">
              Loading workspace…
            </p>
          )}
          <footer className="workspace-footer">
            <Tag>Mock data</Tag>
            <span>
              Figures and evidence in this workspace are for demonstration.
            </span>
          </footer>
        </main>
      </div>
      {assistant && (
        <Assistant
          section={section}
          onClose={() => {
            setAssistant(false);
            assistantButton.current?.focus();
          }}
        />
      )}
    </div>
  );
}
