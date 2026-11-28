import "server-only";
import * as oidc from "openid-client";
import { getAuthSettings } from "./session";

export function getGoogleSettings() {
  const auth = getAuthSettings();
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  if (!auth || !clientId || !secret) return;
  return {
    auth,
    clientId,
    secret,
    callback: auth.origin + "/api/auth/callback/google",
  };
}

type GoogleSettings = NonNullable<ReturnType<typeof getGoogleSettings>>;
let discovery: Promise<oidc.Configuration> | undefined;

export function googleClient({ clientId, secret }: GoogleSettings) {
  discovery ??= oidc
    .discovery(
      new URL("https://accounts.google.com"),
      clientId,
      secret,
      oidc.ClientSecretPost(secret),
      {
        execute: [oidc.enableNonRepudiationChecks],
      },
    )
    .catch((error: unknown) => {
      discovery = undefined;
      throw error;
    });
  return discovery;
}
