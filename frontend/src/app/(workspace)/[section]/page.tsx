import { notFound, permanentRedirect, redirect } from "next/navigation";
import { sections, type Section } from "../../../features/workspace/data";
import { Simulation } from "../../../features/workspace/simulation";
import { Creatives, Overview, Returns } from "../../../features/workspace/views";
import { Workspace } from "../../../features/workspace/workspace";
import {
  getCreativeAnalytics,
  getOverviewAnalytics,
  getReturnsAnalytics,
} from "../../../lib/api/analytics";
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
  let content;
  if (section === "overview" || section === "simulation") {
    const analytics = await getOverviewAnalytics(session.subject);
    content = analytics ? (
      section === "overview" ? (
        <Overview analytics={analytics} />
      ) : (
        <Simulation analytics={analytics} />
      )
    ) : (
      <AnalyticsUnavailable />
    );
  }
  if (section === "creatives") {
    const metrics = await getCreativeAnalytics(session.subject);
    content = metrics ? <Creatives metrics={metrics} /> : <AnalyticsUnavailable />;
  }
  if (section === "returns") {
    const analytics = await getReturnsAnalytics(session.subject);
    content = analytics ? (
      <Returns analytics={analytics} />
    ) : (
      <AnalyticsUnavailable />
    );
  }
  return (
    <Workspace key={session.subject} section={section as Section}>
      {content}
    </Workspace>
  );
}

function AnalyticsUnavailable() {
  return (
    <section className="panel" role="status">
      <h1>Analytics unavailable</h1>
      <p className="muted">
        The analytics API could not be reached. Reload this page to try again.
      </p>
    </section>
  );
}
