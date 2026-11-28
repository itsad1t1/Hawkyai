import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import {
  PersonaProvider,
  personaStorageKey,
  usePersona,
} from "../../src/features/workspace/persona-context";
import { overviewMetrics } from "../../src/features/workspace/persona-data";
import {
  getPrompts,
  readPersonaId,
} from "../../src/features/workspace/personas";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function Consumer() {
  const { persona, selectPersona } = usePersona();
  return (
    <>
      <h1>{persona.heading}</h1>
      <button onClick={() => selectPersona("ceo")}>Choose CEO</button>
    </>
  );
}

test("migrates legacy selections and updates both context and storage", () => {
  localStorage.setItem(personaStorageKey, "Farhan · Operations");
  render(
    <PersonaProvider>
      <Consumer />
    </PersonaProvider>,
  );
  expect(screen.getByRole("heading")).toHaveTextContent("Operations overview");
  fireEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("heading")).toHaveTextContent("Executive overview");
  expect(localStorage.getItem(personaStorageKey)).toBe("ceo");
});

test("validates storage and keeps unavailable data explicit", () => {
  expect(readPersonaId("invalid")).toBe("growth");
  expect(overviewMetrics("ceo", "Aug 2026")).toContainEqual(
    expect.objectContaining({
      label: "Retained website revenue",
      value: "Unavailable",
    }),
  );
  expect(overviewMetrics("operations", "Aug 2026")).toContainEqual(
    expect.objectContaining({
      label: "QC grade distribution",
      value: "Unavailable",
    }),
  );
  expect(getPrompts("product", "sources")[0].topic).toBe("attribution");
});
