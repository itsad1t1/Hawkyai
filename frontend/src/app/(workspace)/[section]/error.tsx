"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="content">
      <section className="panel">
        <h1>Workspace unavailable</h1>
        <p className="muted">Try loading this page again.</p>
        <div className="filters">
          <button className="primary-button" onClick={reset}>
            Try again
          </button>
          <Link className="text-button" href="/overview">
            Back to overview
          </Link>
        </div>
      </section>
    </main>
  );
}
