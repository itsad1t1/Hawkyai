import { isHealth } from "../../../lib/api/health";

export const runtime = "nodejs";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  const backend =
    process.env.BACKEND_API_URL ??
    (process.env.NODE_ENV === "development"
      ? "http://127.0.0.1:8000"
      : undefined);

  try {
    if (!backend) throw new Error("Backend URL is missing");
    const response = await fetch(new URL("/api/v1/health", backend), {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error("Backend health check failed");

    const data: unknown = await response.json();
    if (!isHealth(data)) throw new Error("Invalid backend response");

    return Response.json(data, { headers });
  } catch {
    return Response.json(
      { code: "backend_unavailable", message: "Could not reach the backend." },
      { status: 502, headers },
    );
  }
}
