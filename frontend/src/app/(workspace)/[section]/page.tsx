import { notFound, permanentRedirect } from "next/navigation";
import { sections, type Section } from "../../../features/workspace/data";
import { Workspace } from "../../../features/workspace/workspace";

export function generateStaticParams() {
  return sections.map(({ id }) => ({ section: id }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (section === "experiments") permanentRedirect("/simulation");
  if (!sections.some(({ id }) => id === section)) notFound();
  return <Workspace section={section as Section} />;
}
