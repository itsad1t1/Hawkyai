export async function pilotRequest<Result>(
  operation: string,
  input?: object,
  signal?: AbortSignal,
): Promise<Result> {
  const response = await fetch(`/api/pilot/${operation}`, {
    cache: "no-store",
    method: input === undefined ? "GET" : "POST",
    headers:
      input === undefined ? undefined : { "Content-Type": "application/json" },
    body: input === undefined ? undefined : JSON.stringify(input),
    signal,
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.message ?? "The analytics request failed.");
  return data;
}
