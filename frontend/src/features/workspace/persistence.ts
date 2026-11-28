"use client";

import { useEffect, useState } from "react";

export type Decision = "Approved" | "Rejected";
export type Conversation = { id: string; questions: string[] };
type Snapshot = {
  decisions: Record<string, Decision>;
  conversations: Conversation[];
};
type Change =
  | { kind: "question"; conversation: string; question: string }
  | { kind: "decision"; finding: string; decision: Decision | null };

async function load(
  signal?: AbortSignal,
  change?: Change & { id: string },
): Promise<Snapshot> {
  const response = await fetch("/api/workspace", {
    signal,
    cache: "no-store",
    ...(change && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    }),
  });
  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? "Sign in again to access your saved work."
        : "Workspace storage is unavailable. Try again.",
    );
  }
  return response.json();
}

export function useWorkspaceStorage() {
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setSnapshot(data);
          setError("");
        }
      },
      (reason: Error) => {
        if (!controller.signal.aborted) setError(reason.message);
      },
    );
    return () => controller.abort();
  }, [revision]);

  async function save(change: Change) {
    setBusy(true);
    setError("");
    const mutation = { ...change, id: crypto.randomUUID() };
    try {
      let result;
      try {
        result = await load(undefined, mutation);
      } catch (reason) {
        if (!(reason instanceof TypeError)) throw reason;
        result = await load(undefined, mutation);
      }
      setSnapshot(result);
      return true;
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Could not save your change.",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    snapshot,
    error,
    busy,
    save,
    retry: () => setRevision((value) => value + 1),
  };
}
