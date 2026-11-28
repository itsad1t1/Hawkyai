import { SignJWT } from "jose";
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
  const key = process.env.HAWKY_WORKSPACE_SECRET;
  const backend = process.env.BACKEND_API_URL;
  if (!key || key.length < 32 || !backend) {
    return Response.json(
      { code: "storage_unavailable" },
      { status: 503, headers },
    );
  }
  try {
    const token = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setIssuer("hawky-web")
      .setAudience(
        process.env.VERCEL_ENV === "preview"
          ? "hawky-workspace-preview"
          : "hawky-workspace",
      )
      .setSubject(session.subject)
      .setIssuedAt()
      .setExpirationTime("30s")
      .sign(new TextEncoder().encode(key));
    const upstream = await fetch(new URL("/api/v1/workspace", backend), {
      body,
      method: request.method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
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
