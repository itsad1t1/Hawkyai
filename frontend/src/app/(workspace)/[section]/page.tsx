import { notFound, permanentRedirect, redirect } from "next/navigation";
import { sections, type Section } from "../../../features/workspace/data";
import { IntelligenceAgent } from "../../../features/workspace/agent";
import { Simulation } from "../../../features/workspace/simulation";
import {
  Actions,
  Creatives,
  Investigations,
  Overview,
  Returns,
  Sources,
  UploadedCreatives,
} from "../../../features/workspace/views";
import { Workspace } from "../../../features/workspace/workspace";
import {
  getCreativeAnalytics,
  getAccountAnalytics,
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
  const dataset = await getAccountAnalytics(session.subject);
  let content;
  if (dataset === undefined && section !== "pilot") {
    content = <AnalyticsUnavailable />;
  } else if (dataset) {
    switch (section) {
      case "overview":
        content = <Overview analytics={dataset.overview} />;
        break;
      case "simulation":
        content = (
          <Simulation analytics={dataset.overview} dataset={dataset.returns} />
        );
        break;
      case "returns":
        content = <Returns analytics={dataset.returns} />;
        break;
      case "creatives":
        content = <UploadedCreatives dataset={dataset} />;
        break;
      case "investigations":
        content = <Investigations uploaded={dataset.findings} />;
        break;
      case "actions":
        content = <Actions uploaded={dataset.findings} />;
        break;
      case "sources":
        content = <Sources dataset={dataset} />;
        break;
      case "intelligence-agent":
        content = <IntelligenceAgent datasetName={dataset.name} />;
        break;
    }
  } else if (section === "overview" || section === "simulation") {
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
  } else if (section === "creatives") {
    const metrics = await getCreativeAnalytics(session.subject);
    content = metrics ? (
      <Creatives metrics={metrics} />
    ) : (
      <AnalyticsUnavailable />
    );
  } else if (section === "returns") {
    const analytics = await getReturnsAnalytics(session.subject);
    content = analytics ? (
      <Returns analytics={analytics} />
    ) : (
      <AnalyticsUnavailable />
    );
  }
  return (
    <Workspace
      key={session.subject}
      section={section as Section}
      dataset={
        dataset ? { name: dataset.name, dataKind: dataset.dataKind } : undefined
      }
    >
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
