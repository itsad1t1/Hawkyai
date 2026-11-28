import { createHash } from "node:crypto";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { sections, type Section } from "../../../features/workspace/data";
import { Workspace } from "../../../features/workspace/workspace";

import { getSession } from "../../../lib/auth/session";

export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (section === "experiments") permanentRedirect("/simulation");
  if (!sections.some(({ id }) => id === section)) notFound();
  const session = await getSession();
  if (!session)
    redirect("/sign-in?" + new URLSearchParams({ next: "/" + section }));
  const storageScope = createHash("sha256")
    .update(session.subject)
    .digest("hex");
  return (
    <Workspace
      key={storageScope}
      section={section as Section}
      storageScope={storageScope}
    />
  );
}
