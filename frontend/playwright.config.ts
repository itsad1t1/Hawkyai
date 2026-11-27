import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";

const origin = process.env.SMOKE_FRONTEND_URL?.trim() || undefined;
const backend = "http://127.0.0.1:8000";

export default defineConfig({
  testDir: "./e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: origin ?? "http://127.0.0.1:3000",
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
          env: { BACKEND_API_URL: backend },
          stdout: "pipe",
          stderr: "pipe",
        },
      ],
});
