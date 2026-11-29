import { clerkMiddleware } from "@clerk/nextjs/server";
import {
  type NextFetchEvent,
  type NextRequest,
  NextResponse,
} from "next/server";
import { clerkConfigured, workspaceOrigin } from "./lib/auth/config";

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!clerkConfigured()) return NextResponse.next();
  return clerkMiddleware({
    signInUrl: "/sign-in",
    authorizedParties: [workspaceOrigin()],
  })(request, event);
}

export const config = {
  matcher: [
    "/",
    "/sign-in/:path*",
    "/overview",
    "/returns",
    "/creatives",
    "/investigations",
    "/actions",
    "/simulation",
    "/pilot",
    "/sources",
    "/intelligence-agent",
    "/api/workspace",
    "/api/pilot/:path*",
  ],
};
