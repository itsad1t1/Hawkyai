import { type NextRequest, NextResponse } from "next/server";
import { getAuthSettings } from "../../../../lib/auth/session";

export function POST(request: NextRequest) {
  const auth = getAuthSettings();
  if (!auth || request.headers.get("origin") !== auth.origin) {
    return new NextResponse(null, {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const response = NextResponse.redirect(new URL("/sign-in", auth.origin), {
    status: 303,
    headers: { "Cache-Control": "no-store" },
  });
  response.cookies.set(auth.sessionName, "", {
    ...auth.cookieOptions,
    maxAge: 0,
  });
  response.cookies.set(auth.transactionName, "", {
    ...auth.cookieOptions,
    maxAge: 0,
  });
  return response;
}
