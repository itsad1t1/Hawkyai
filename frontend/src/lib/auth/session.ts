import "server-only";
import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { connection } from "next/server";
import { sections } from "../../features/workspace/data";
import { clerkConfigured } from "./config";

export function workspaceDestination(value: string | undefined) {
  return sections.some(({ id }) => value === "/" + id) ? value! : "/overview";
}

export const getWorkspaceAuth = cache(async () => {
  await connection();
  if (!clerkConfigured()) return { status: "unconfigured" } as const;
  const { userId } = await auth();
  if (!userId) return { status: "guest" } as const;

  const allowedEmails = (process.env.HAWKY_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  const user = await currentUser();
  const email = user?.primaryEmailAddress;
  if (
    email?.verification?.status !== "verified" ||
    !allowedEmails.includes(email.emailAddress.toLowerCase())
  ) {
    return { status: "denied" } as const;
  }

  return { status: "member", subject: `clerk:${userId}` } as const;
});

export async function getSession() {
  const result = await getWorkspaceAuth();
  return result.status === "member" ? result : undefined;
}
