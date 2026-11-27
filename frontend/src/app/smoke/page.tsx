import { ConnectionCheck } from "../connection-check";

export default function SmokePage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-20">
      <p className="text-sm font-medium">Infrastructure smoke test</p>
      <h1 className="mt-2 text-3xl font-bold">Hawky Return Intelligence</h1>
      <dl className="my-6 grid grid-cols-2 gap-3 rounded-lg border p-5">
        <dt>Frontend</dt>
        <dd>Running</dd>
        <dt>Data mode</dt>
        <dd>Mock</dd>
      </dl>
      <ConnectionCheck />
    </main>
  );
}
