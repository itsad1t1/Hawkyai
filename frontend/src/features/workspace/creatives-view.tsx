"use client";

import { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Film } from "lucide-react";
import { creatives, rate } from "./data";
import { ChartEmptyState, ComparisonChart, CreativeScatter } from "./charts";
import { Card, Heading, Table, Tag } from "./primitives";
import { usePersona } from "./persona-context";
import { hasCohort, useReporting, websiteOnly } from "./reporting";

type Creative = (typeof creatives)[number];
const status = (item: Creative) =>
  item.finding === "fit" ? "Mismatch" : item.finding ? "Review" : "Aligned";
const subscribe = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

function ClaimStatus({ item }: { item: Creative }) {
  const label = status(item);
  return (
    <Tag
      tone={
        label === "Mismatch"
          ? "alert"
          : label === "Aligned"
            ? "good"
            : "neutral"
      }
    >
      {label}
    </Tag>
  );
}

function Preview({ item }: { item: Creative }) {
  return (
    <figure className="creative-preview">
      <Image
        src={`/creatives/${item.id}.svg`}
        width={720}
        height={460}
        alt={`Original illustrative artwork for ${item.name}`}
      />
      <figcaption>Illustrative mock ad</figcaption>
    </figure>
  );
}

export function Creatives() {
  const { id } = usePersona();
  const { report } = useReporting();
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  const [view, setView] = useState<"table" | "gallery">("table");
  const [sort, setSort] = useState<string>();
  const [claim, setClaim] = useState("");
  const [selection, setSelection] = useState<string>();
  const selected = selection ?? hash.replace("#creative-", "");
  const ranking = sort ?? (id === "product" ? "claims" : "retained");
  const rows = creatives
    .filter((item) => !claim || status(item) === claim)
    .sort((a, b) =>
      ranking === "claims"
        ? Number(Boolean(b.finding)) - Number(Boolean(a.finding))
        : ranking === "gross"
          ? b.gross - a.gross
          : ranking === "returns"
            ? b.returns / b.orders - a.returns / a.orders
            : b.retained - a.retained,
    );
  const creative = rows.find((item) => item.id === selected);
  const supported =
    report.period === "Aug 2026" && websiteOnly(report) && !hasCohort(report);

  function select(creativeId: string) {
    setSelection(creativeId);
    requestAnimationFrame(() =>
      document
        .getElementById("creative-details")
        ?.scrollIntoView({ block: "nearest" }),
    );
  }

  return (
    <>
      <Heading
        title="Creatives"
        description={
          id === "product"
            ? "Verify published claims against approved specifications."
            : "Compare purchase ROAS with performance after returns."
        }
        actions={<Tag>{report.period} · Mock</Tag>}
      />
      {!supported ? (
        <ChartEmptyState>
          {report.period === "Jul 2026"
            ? "Creative intelligence is unavailable for July. Creative cohorts are August-only."
            : "Creative outcomes are unavailable for these filters. Cohorts are website-level and cannot be joined to the selected product, SKU, or customer segment."}
        </ChartEmptyState>
      ) : (
        <>
          <Card
            title="Creative performance"
            description="August attributed cohorts · general website attribution is 40%; exact creative coverage is unavailable."
          >
            <div className="analysis-controls">
              <div
                className="segmented"
                aria-label="Creative view"
                role="group"
              >
                <button
                  className="secondary-button"
                  aria-pressed={view === "table"}
                  onClick={() => setView("table")}
                >
                  Table
                </button>
                <button
                  className="secondary-button"
                  aria-pressed={view === "gallery"}
                  onClick={() => setView("gallery")}
                >
                  Gallery
                </button>
              </div>
              <label className="filters">
                Rank by{" "}
                <select
                  value={ranking}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="claims">Claims to review</option>
                  <option value="retained">Retained ROAS</option>
                  <option value="gross">Gross ROAS</option>
                  <option value="returns">Return rate</option>
                </select>
              </label>
              <label className="filters">
                Claim status{" "}
                <select
                  value={claim}
                  onChange={(event) => setClaim(event.target.value)}
                >
                  <option value="">All claims</option>
                  <option>Mismatch</option>
                  <option>Review</option>
                  <option>Aligned</option>
                </select>
              </label>
            </div>
            {view === "table" ? (
              <Table
                headers={[
                  "Creative",
                  "Gross ROAS",
                  "Retained ROAS",
                  "Returns / orders",
                  "Claim",
                ]}
                caption="Creative rankings"
              >
                {rows.map((item) => (
                  <tr key={item.id} id={`creative-${item.id}`}>
                    <th scope="row">
                      <button
                        className="text-button creative-button"
                        aria-pressed={item.id === selected}
                        onClick={() => select(item.id)}
                      >
                        <span className="creative-thumb">
                          <Film size={16} aria-hidden="true" />
                        </span>
                        <span>
                          {item.name}
                          <small>
                            {item.id} · {item.creator} · {item.format}
                          </small>
                        </span>
                      </button>
                    </th>
                    <td>{item.gross.toFixed(1)}×</td>
                    <td>{item.retained.toFixed(1)}×</td>
                    <td>
                      {item.returns} / {item.orders} ·{" "}
                      {rate(item.returns, item.orders)}%
                    </td>
                    <td>
                      {item.finding === "fit" ? (
                        <Link
                          href="/investigations#fit"
                          aria-label="Mismatch — open supporting investigation"
                        >
                          <ClaimStatus item={item} />
                        </Link>
                      ) : (
                        <ClaimStatus item={item} />
                      )}
                    </td>
                  </tr>
                ))}
              </Table>
            ) : (
              <div className="creative-gallery">
                {rows.map((item) => (
                  <article
                    className="gallery-card"
                    key={item.id}
                    id={`creative-${item.id}`}
                  >
                    <Preview item={item} />
                    <div className="gallery-content">
                      <ClaimStatus item={item} />
                      <h3>
                        <button
                          className="text-button"
                          aria-pressed={selected === item.id}
                          onClick={() => select(item.id)}
                        >
                          {item.name}
                        </button>
                      </h3>
                      <p className="muted">
                        {item.id} · {item.creator} · {item.format}
                      </p>
                      <p>{item.claim}</p>
                      <dl>
                        <div>
                          <dt>Gross ROAS</dt>
                          <dd>{item.gross.toFixed(1)}×</dd>
                        </div>
                        <div>
                          <dt>Retained ROAS</dt>
                          <dd>{item.retained.toFixed(1)}×</dd>
                        </div>
                        <div>
                          <dt>Returned / attributed</dt>
                          <dd>
                            {item.returns} / {item.orders} ·{" "}
                            {rate(item.returns, item.orders)}%
                          </dd>
                        </div>
                      </dl>
                      {item.finding && (
                        <Link
                          className="text-button"
                          href={`/investigations#${item.finding}`}
                        >
                          Supporting investigation <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Card>
          {creative && (
            <Card
              anchor="creative-details"
              title={creative.name}
              description={`${creative.id} · ${creative.creator} · ${creative.format}`}
            >
              <div className="creative-detail">
                <Preview item={creative} />
                <div>
                  <ClaimStatus item={creative} />
                  <div className="claim-grid">
                    <div
                      className={
                        status(creative) === "Mismatch"
                          ? "claim-mismatch"
                          : undefined
                      }
                    >
                      <span>Creative claim</span>
                      <strong>{creative.claim}</strong>
                    </div>
                    <div>
                      <span>Approved specification</span>
                      <strong>{creative.approved}</strong>
                    </div>
                  </div>
                  <p className="muted">
                    {creative.returns} of {creative.orders} attributed orders
                    returned ({rate(creative.returns, creative.orders)}%).
                  </p>
                  {creative.finding ? (
                    <Link
                      className="finding-link"
                      href={`/investigations#${creative.finding}`}
                    >
                      View evidence <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <p className="muted">
                      No supporting investigation is available for this
                      creative.
                    </p>
                  )}
                  <button
                    className="secondary-button"
                    onClick={() => setSelection("")}
                  >
                    Close creative details
                  </button>
                </div>
              </div>
            </Card>
          )}
          <div className="split">
            <Card
              title="Gross vs retained ROAS"
              description="Where do returns reduce attributed efficiency?"
            >
              <ComparisonChart
                rows={rows.map((item) => ({
                  id: item.id,
                  label: item.name,
                  value: item.gross,
                  comparison: item.retained,
                }))}
                unit="roas"
                label="Gross ROAS"
                comparisonLabel="Retained ROAS"
                active={selected}
                onSelect={select}
              />
            </Card>
            <Card
              title="Return rate vs retained ROAS"
              description="Select a creative to inspect its claim and cohort."
            >
              <CreativeScatter
                points={rows.map((item) => ({
                  id: item.id,
                  label: item.name,
                  returnRate: Number(rate(item.returns, item.orders)),
                  retained: item.retained,
                  detail: `${item.returns} returns / ${item.orders} attributed orders`,
                }))}
                selected={selected}
                select={select}
              />
            </Card>
          </div>
          <p className="muted">
            These attributed cohorts are descriptive. Review evidence quality
            and scale before changing spend.
          </p>
        </>
      )}
    </>
  );
}
