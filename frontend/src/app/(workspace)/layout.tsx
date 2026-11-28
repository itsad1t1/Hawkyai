import type { ReactNode } from "react";
import { PersonaProvider } from "../../features/workspace/persona-context";
import { ReportingProvider } from "../../features/workspace/reporting";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <PersonaProvider>
      <ReportingProvider>{children}</ReportingProvider>
    </PersonaProvider>
  );
}
