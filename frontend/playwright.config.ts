import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";

const origin = process.env.SMOKE_FRONTEND_URL?.trim() || undefined;
const site = "http://127.0.0.1:3000";
if (!origin)
  process.env.HAWKY_E2E_SECRET ??= randomBytes(48).toString("base64url");
const backend = "http://127.0.0.1:8000";

export default defineConfig({
  testDir: "./e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: origin ?? site,
    trace: "retain-on-failure",
  },
  webServer: origin
    ? undefined
    : [
        {
          command: `"${process.env.SMOKE_PYTHON ?? "python"}" -m uvicorn main:app --host 127.0.0.1 --port 8000`,
          cwd: resolve("../backend"),
          url: `${backend}/api/v1/health`,
          stdout: "pipe",
          stderr: "pipe",
        },
        {
          command: "npm run start -- --hostname 127.0.0.1",
          url: "http://127.0.0.1:3000",
          env: {
            BACKEND_API_URL: backend,
            HAWKY_APP_ORIGIN: site,
            HAWKY_AUTH_SECRET: process.env.HAWKY_E2E_SECRET!,
            HAWKY_ALLOWED_EMAILS: "test.user@gmail.com",
            GOOGLE_CLIENT_ID: "test-client-id",
            GOOGLE_CLIENT_SECRET: "test-client-secret",
          },
          stdout: "pipe",
          stderr: "pipe",
        },
      ],
});
