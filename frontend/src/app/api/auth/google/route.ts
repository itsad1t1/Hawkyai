import * as oidc from "openid-client";
import { type NextRequest, NextResponse } from "next/server";
import { getGoogleSettings, googleClient } from "../../../../lib/auth/google";
import {
  seal,
  transactionLifetime,
  workspaceDestination,
} from "../../../../lib/auth/session";

export async function GET(request: NextRequest) {
  const settings = getGoogleSettings();
  if (!settings) {
    return new NextResponse(null, {
      status: 303,
      headers: {
        Location: "/sign-in?error=setup",
        "Cache-Control": "no-store",
      },
    });
  }
  const { auth, callback } = settings;
  try {
    const state = oidc.randomState();
    const nonce = oidc.randomNonce();
    const verifier = oidc.randomPKCECodeVerifier();
    const next = workspaceDestination(request.nextUrl.searchParams.get("next"));
    const location = oidc.buildAuthorizationUrl(await googleClient(settings), {
      redirect_uri: callback,
      scope: "openid email",
      code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
      code_challenge_method: "S256",
      state,
      nonce,
      prompt: "select_account",
    });
    const response = NextResponse.redirect(location, {
      headers: { "Cache-Control": "no-store" },
    });
    response.cookies.set(
      auth.transactionName,
      await seal(
        auth,
        "oauth",
        { state, nonce, verifier, next },
        transactionLifetime,
      ),
      {
        ...auth.cookieOptions,
        maxAge: transactionLifetime,
      },
    );
    return response;
  } catch {
    return NextResponse.redirect(
      new URL("/sign-in?error=provider", auth.origin),
    );
  }
}
