export type Health = {
  status: "ok";
  service: "breltz-return-intelligence-api";
  version: string;
  data_mode: "synthetic";
  ai_enabled: false;
};

export function isHealth(value: unknown): value is Health {
  if (typeof value !== "object" || value === null) return false;

  return (
    "status" in value &&
    value.status === "ok" &&
    "service" in value &&
    value.service === "breltz-return-intelligence-api" &&
    "version" in value &&
    typeof value.version === "string" &&
    "data_mode" in value &&
    value.data_mode === "synthetic" &&
    "ai_enabled" in value &&
    value.ai_enabled === false
  );
}
