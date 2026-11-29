"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { SignOutButton } from "@clerk/nextjs";
import {
  CircleHelp,
  Clapperboard,
  Database,
  FlaskConical,
  LayoutGrid,
  ListChecks,
  Menu,
  PackageOpen,
  Search,
  Sparkles,
  Workflow,
  X,
} from "lucide-react";
import { sections, type Section } from "./data";
import { IntelligenceAgent } from "./agent";
import { Pilot } from "./pilot";
import { Investigations, Actions, Sources } from "./views";

import { Tag } from "./primitives";

const icons = {
  "intelligence-agent": Sparkles,
  overview: LayoutGrid,
  returns: PackageOpen,
  creatives: Clapperboard,
  investigations: Search,
  actions: ListChecks,
  simulation: FlaskConical,
  pilot: Workflow,
  sources: Database,
};
const views: Partial<Record<Section, ComponentType>> = {
  "intelligence-agent": IntelligenceAgent,
  investigations: Investigations,
  actions: Actions,
  pilot: Pilot,
  sources: Sources,
};

export function Workspace({
  section,
  children,
  dataset,
}: {
  section: Section;
  children?: ReactNode;
  dataset?: { name: string; dataKind: "synthetic" | "provided" };
}) {
  const [menu, setMenu] = useState(false);
  const View = views[section];
  const active = sections.find((item) => item.id === section)?.label;

  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-content">
        Skip to content
      </a>
      <aside
        className={`sidebar ${menu ? "is-open" : ""}`}
        id="workspace-navigation"
      >
        <Link
          href="/overview"
          className="brand"
          aria-label="Hawky Return Intelligence overview"
        >
          <span className="brand-mark">
            <Image
              src="/brands/hawky.png"
              width={32}
              height={32}
              alt=""
              unoptimized
            />
          </span>
          <span>
            <strong>
              Hawky<span className="brand-dot">.ai</span>
            </strong>
            <small>Return Intelligence</small>
          </span>
        </Link>
        <nav aria-label="Workspace" className="nav">
          <div className="tenant">
            <span className="tenant-mark">B</span>
            <span>
              <strong>Breltz Bags</strong>
              <small>Customer workspace</small>
            </span>
          </div>
          <p className="nav-label">Workspace</p>
          {sections.map(({ id, label }) => {
            const Icon = icons[id];
            return (
              <Link
                key={id}
                href={`/${id}`}
                onClick={() => setMenu(false)}
                aria-current={section === id ? "page" : undefined}
              >
                <Icon size={17} strokeWidth={1.8} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <Link href="/smoke">
            <CircleHelp size={16} /> Connection status
          </Link>
          <div>
            <span className="environment-dot" />{" "}
            {dataset ? "Account dataset" : "Demo workspace"}
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <div className="topbar">
          <div className="crumb">
            <button
              className="icon-button menu-toggle"
              aria-label={menu ? "Close navigation" : "Open navigation"}
              aria-expanded={menu}
              aria-controls="workspace-navigation"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X size={21} /> : <Menu size={21} />}
            </button>
            <span>Breltz Bags</span>
            <span className="slash">/</span>
            <strong>{active}</strong>
          </div>
          <SignOutButton redirectUrl="/sign-in">
            <button className="secondary-button" type="button">
              Sign out
            </button>
          </SignOutButton>
        </div>
        <main className="content" id="workspace-content">
          {children ?? (View && <View />)}
          <footer className="workspace-footer">
            <Tag>
              {dataset
                ? dataset.dataKind === "synthetic"
                  ? "Uploaded simulation"
                  : "Uploaded records"
                : "Mock data"}
            </Tag>
            <span>
              {dataset?.name ??
                "Figures and evidence in this workspace are for demonstration."}
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
