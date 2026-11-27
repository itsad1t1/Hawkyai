"use client";

import { useState } from "react";
import { isHealth } from "../lib/api/health";

export function ConnectionCheck() {
  const [checking, setChecking] = useState(false);
  const [status, setStatus] = useState("Backend: not checked");

  async function check() {
    setChecking(true);
    setStatus("Backend: checking");
    try {
      const response = await fetch("/api/connection", { cache: "no-store" });
      if (!response.ok) throw new Error("Backend unavailable");
      const data: unknown = await response.json();
      if (!isHealth(data)) throw new Error("Invalid backend response");
      setStatus(`Backend: connected · v${data.version}`);
    } catch {
      setStatus(
        "Backend: unavailable. Check the deployment or start the local API and try again.",
      );
    } finally {
      setChecking(false);
    }
  }

  return (
    <section>
      <button
        type="button"
        onClick={check}
        disabled={checking}
        className="rounded-md bg-slate-900 px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-60"
      >
        Test connection
      </button>
      <p role="status" className="mt-4">
        {status}
      </p>
    </section>
  );
}
