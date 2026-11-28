import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
export function Card({
  anchor,
  title,
  description,
  children,
  className = "",
}: {
  anchor?: string;
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={anchor} className={`panel ${className}`}>
      {title && (
        <div className="panel-heading">
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Tag({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "alert" | "good";
}) {
  return <span className={`tag ${tone}`}>{children}</span>;
}

export function Metric({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note: string;
  tone?: "good" | "alert";
}) {
  return (
    <Card className={["metric", tone].filter(Boolean).join(" ")}>
      <p>{label}</p>
      <strong>{value}</strong>
      <span className={tone ?? ""}>
        {tone === "good" ? (
          <ArrowDownRight size={14} />
        ) : tone === "alert" ? (
          <ArrowUpRight size={14} />
        ) : null}
        {note}
      </span>
    </Card>
  );
}

export function Table({
  headers,
  children,
  caption,
}: {
  headers: string[];
  children: ReactNode;
  caption: string;
}) {
  return (
    <div
      className="table-scroll"
      role="region"
      aria-label={caption}
      tabIndex={0}
    >
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {headers.map((header) => (
              <th key={header} scope="col">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Heading({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {actions}
    </header>
  );
}
