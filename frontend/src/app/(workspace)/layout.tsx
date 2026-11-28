import type { ReactNode } from "react";
import { PersonaProvider } from "../../features/workspace/persona-context";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <PersonaProvider>{children}</PersonaProvider>;
}
