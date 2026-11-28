import * as oidc from "openid-client";
import { type NextRequest, NextResponse } from "next/server";
import {
  getGoogleSettings,
  googleClient,
} from "../../../../../lib/auth/google";
import {
  seal,
  sessionLifetime,
  unseal,
  workspaceDestination,
} from "../../../../../lib/auth/session";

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
  const { auth } = settings;
  function redirect(path: string) {
    const response = NextResponse.redirect(new URL(path, auth.origin), {
      headers: {
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
    response.cookies.set(auth.transactionName, "", {
      ...auth.cookieOptions,
      maxAge: 0,
    });
    return response;
  }

  const flow = await unseal(
    auth,
    "oauth",
    request.cookies.get(auth.transactionName)?.value,
  );
  if (
    typeof flow?.state !== "string" ||
    typeof flow.nonce !== "string" ||
    typeof flow.verifier !== "string" ||
    request.nextUrl.searchParams.get("state") !== flow.state
  ) {
    return redirect("/sign-in?error=expired");
  }
  const next = workspaceDestination(
    typeof flow.next === "string" ? flow.next : null,
  );
  function fail(code: string) {
    return redirect(
      "/sign-in?" + new URLSearchParams({ error: code, next }).toString(),
    );
  }
  if (request.nextUrl.searchParams.get("error") === "access_denied")
    return fail("cancelled");

  try {
    const url = new URL(settings.callback);
    url.search = request.nextUrl.search;
    const tokens = await oidc.authorizationCodeGrant(
      await googleClient(settings),
      url,
      {
        expectedState: flow.state,
        expectedNonce: flow.nonce,
        pkceCodeVerifier: flow.verifier,
      },
    );
    const identity = tokens.claims();
    const email =
      typeof identity?.email === "string" ? identity.email.toLowerCase() : "";
    const domain = email.split("@").at(-1);
    const googleManaged =
      domain === "gmail.com" ||
      (typeof identity?.hd === "string" &&
        identity.hd.toLowerCase() === domain);
    if (
      !identity ||
      identity.email_verified !== true ||
      !googleManaged ||
      !auth.allowedEmails.has(email)
    ) {
      return fail("access");
    }
    const response = redirect(next);
    response.cookies.set(
      auth.sessionName,
      await seal(
        auth,
        "session",
        { sub: identity.sub, email },
        sessionLifetime,
      ),
      {
        ...auth.cookieOptions,
        maxAge: sessionLifetime,
      },
    );
    return response;
  } catch {
    return fail("provider");
  }
}
