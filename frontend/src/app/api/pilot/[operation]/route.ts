import { fetchBackend } from "../../../../lib/api/backend";
import { workspaceOrigin } from "../../../../lib/auth/config";
import { getSession } from "../../../../lib/auth/session";

const headers = { "Cache-Control": "no-store" };
const reads = new Map([
  ["report", "/api/v1/pilot"],
  ["sample", "/api/v1/pilot/sample"],
]);
const writes = new Map([
  ["upload", "/api/v1/dataset"],
  ["analyze", "/api/v1/pilot/analyze"],
  ["claim", "/api/v1/pilot/claim"],
  ["cx", "/api/v1/pilot/cx"],
  ["scorecard", "/api/v1/pilot/scorecard"],
  ["simulation", "/api/v1/simulation"],
  ["ask", "/api/v1/agent/ask"],
]);

type Context = { params: Promise<{ operation: string }> };

async function forward(
  request: Request,
  { params }: Context,
  routes: typeof reads,
) {
  const session = await getSession();
  if (!session)
    return Response.json(
      { message: "Sign in to continue." },
      { status: 401, headers },
    );
  const path = routes.get((await params).operation);
  if (!path)
    return Response.json(
      { message: "Unknown operation." },
      { status: 404, headers },
    );
  let body: string | undefined;
  if (request.method === "POST") {
    if (request.headers.get("origin") !== workspaceOrigin())
      return Response.json(
        { message: "Open this action from the workspace." },
        { status: 403, headers },
      );
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      return Response.json({ message: "Send JSON." }, { status: 415, headers });
    body = await request.text();
    if (new TextEncoder().encode(body).byteLength > 2_000_000)
      return Response.json(
        { message: "These records exceed the 2 MB limit." },
        { status: 413, headers },
      );
  }
  try {
    const upstream = await fetchBackend(session.subject, path, {
      method: request.method,
      body,
    });
    if (upstream.ok) return Response.json(await upstream.json(), { headers });
    if (upstream.status === 422) {
      const { detail } = await upstream.json();
      const issue = Array.isArray(detail) ? detail[0] : undefined;
      const field = issue?.loc?.slice(1).join(".");
      const message = [field, issue?.msg].filter(Boolean).join(" · ");
      return Response.json(
        {
          message:
            (typeof detail === "string" ? detail : message) ||
            "Review the submitted fields.",
        },
        { status: 422, headers },
      );
    }
  } catch {
    // Keep upstream connection details on the server.
  }
  return Response.json(
    { message: "The analytics service is unavailable. Try again." },
    { status: 503, headers },
  );
}

export function GET(request: Request, context: Context) {
  return forward(request, context, reads);
}

export function POST(request: Request, context: Context) {
  return forward(request, context, writes);
}
