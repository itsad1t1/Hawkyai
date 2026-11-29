import { fetchBackend } from "../../../lib/api/backend";
import { workspaceOrigin } from "../../../lib/auth/config";
import { getSession } from "../../../lib/auth/session";

const headers = { "Cache-Control": "no-store" };

async function forward(request: Request, body?: string) {
  const session = await getSession();
  if (!session)
    return Response.json(
      { code: "sign_in_required" },
      { status: 401, headers },
    );
  try {
    const upstream = await fetchBackend(session.subject, "/api/v1/workspace", {
      body,
      method: request.method,
    });
    if (upstream.ok) return Response.json(await upstream.json(), { headers });
    if (upstream.status === 422) {
      return Response.json(
        { code: "invalid_change" },
        { status: 422, headers },
      );
    }
  } catch {
    // Keep connection errors and upstream details server-side.
  }
  return Response.json(
    { code: "storage_unavailable" },
    { status: 503, headers },
  );
}

export function GET(request: Request) {
  return forward(request);
}

export async function POST(request: Request) {
  if (request.headers.get("origin") !== workspaceOrigin()) {
    return Response.json({ code: "invalid_origin" }, { status: 403, headers });
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json(
      { code: "invalid_content_type" },
      { status: 415, headers },
    );
  }
  const body = await request.text();
  if (body.length > 2048)
    return Response.json({ code: "body_too_large" }, { status: 413, headers });
  return forward(request, body);
}
