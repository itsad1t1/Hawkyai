import "server-only";
import { SignJWT } from "jose";

export async function fetchBackend(
  subject: string,
  path: string,
  init?: RequestInit,
) {
  const key = process.env.HAWKY_WORKSPACE_SECRET;
  const backend = process.env.BACKEND_API_URL;
  if (!key || key.length < 32 || !backend)
    throw new Error("Backend credentials are unavailable.");
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("hawky-web")
    .setAudience(
      process.env.VERCEL_ENV === "preview"
        ? "hawky-workspace-preview"
        : "hawky-workspace",
    )
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime("30s")
    .sign(new TextEncoder().encode(key));
  return fetch(new URL(path, backend), {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
}
