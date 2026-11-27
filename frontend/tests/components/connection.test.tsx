import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { ConnectionCheck } from "../../src/app/connection-check";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("shows a verified response", async () => {
  const request = vi.fn().mockResolvedValue(
    Response.json({
      status: "ok",
      service: "breltz-return-intelligence-api",
      version: "0.1.0",
      data_mode: "synthetic",
      ai_enabled: false,
    }),
  );
  vi.stubGlobal("fetch", request);
  render(<ConnectionCheck />);
  fireEvent.click(screen.getByRole("button", { name: "Test connection" }));
  expect(await screen.findByText("Backend: connected · v0.1.0")).toBeVisible();
  expect(request).toHaveBeenCalledWith("/api/connection", {
    cache: "no-store",
  });
});

test("shows an error and lets the user retry when the API is down", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 502 })),
  );
  render(<ConnectionCheck />);
  const button = screen.getByRole("button", { name: "Test connection" });
  fireEvent.click(button);
  expect(await screen.findByText(/Backend: unavailable/)).toBeVisible();
  expect(button).toBeEnabled();
});
