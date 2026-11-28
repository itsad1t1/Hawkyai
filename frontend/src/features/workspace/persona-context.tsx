"use client";

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  defaultPersona,
  personas,
  readPersonaId,
  type PersonaId,
} from "./personas";

export const personaStorageKey = "hawky-demo-persona";
const changed = "hawky-demo-persona-changed";
const PersonaContext = createContext<{
  id: PersonaId;
  ready: boolean;
  persona: (typeof personas)[PersonaId];
  selectPersona: (value: string) => void;
} | null>(null);

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(changed, listener);
  };
}

function getSnapshot() {
  try {
    return readPersonaId(window.localStorage.getItem(personaStorageKey));
  } catch {
    return defaultPersona;
  }
}

export function PersonaProvider({ children }: { children: ReactNode }) {
  const stored = useSyncExternalStore(subscribe, getSnapshot, () => null);
  const [temporary, setTemporary] = useState<PersonaId>();
  const id = temporary ?? stored ?? defaultPersona;

  function selectPersona(value: string) {
    const next = readPersonaId(value);
    try {
      window.localStorage.setItem(personaStorageKey, next);
      setTemporary(undefined);
      window.dispatchEvent(new Event(changed));
    } catch {
      setTemporary(next);
    }
  }

  return (
    <PersonaContext.Provider
      value={{
        id,
        ready: stored !== null,
        persona: personas[id],
        selectPersona,
      }}
    >
      {children}
    </PersonaContext.Provider>
  );
}

export function usePersona() {
  const context = useContext(PersonaContext);
  if (!context) throw new Error("usePersona requires PersonaProvider");
  return context;
}
