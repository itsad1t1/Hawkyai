import "server-only";
import { createHash } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { cookies } from "next/headers";
import { sections } from "../../features/workspace/data";

export const sessionLifetime = 60 * 60 * 8;
export const transactionLifetime = 60 * 10;
const issuer = "hawky-return-intelligence";

export function getAuthSettings() {
  const secret = process.env.HAWKY_AUTH_SECRET;
  const origin = process.env.HAWKY_APP_ORIGIN;
  const allowedEmails = new Set(
    (process.env.HAWKY_ALLOWED_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
  if (!secret || secret.length < 32 || !origin || !allowedEmails.size) return;
  try {
    const url = new URL(origin);
    const secure = url.protocol === "https:";
    const local =
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if ((!secure && !local) || url.origin !== origin) return;
    return {
      origin,
      allowedEmails,
      key: createHash("sha256").update(secret).digest(),
      sessionName: secure ? "__Host-hawky-session" : "hawky-session",
      transactionName: secure ? "__Host-hawky-oauth" : "hawky-oauth",
      cookieOptions: {
        httpOnly: true,
        secure,
        sameSite: "lax" as const,
        path: "/",
      },
    };
  } catch {
    return;
  }
}

export function workspaceDestination(value: string | null | undefined) {
  return sections.some(({ id }) => value === "/" + id) ? value! : "/overview";
}

type Settings = NonNullable<ReturnType<typeof getAuthSettings>>;
type Purpose = "session" | "oauth";

export function seal(
  settings: Settings,
  purpose: Purpose,
  values: Record<string, string>,
  lifetime: number,
) {
  return new EncryptJWT(values)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuer(issuer)
    .setAudience(purpose)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + lifetime)
    .encrypt(settings.key);
}

export async function unseal(
  settings: Settings,
  purpose: Purpose,
  token: string | undefined,
) {
  if (!token) return;
  try {
    const { payload } = await jwtDecrypt(token, settings.key, {
      issuer,
      audience: purpose,
      keyManagementAlgorithms: ["dir"],
      contentEncryptionAlgorithms: ["A256GCM"],
      requiredClaims: ["exp", "iat"],
    });
    return payload;
  } catch {
    return;
  }
}

export async function getSession() {
  const store = await cookies();
  const settings = getAuthSettings();
  if (!settings) return;
  const claims = await unseal(
    settings,
    "session",
    store.get(settings.sessionName)?.value,
  );
  if (
    typeof claims?.sub === "string" &&
    typeof claims.email === "string" &&
    settings.allowedEmails.has(claims.email)
  ) {
    return { subject: claims.sub, email: claims.email };
  }
}
