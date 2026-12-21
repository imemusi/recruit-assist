import { Suspense } from "react";

async function Handle({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return <h1>@{handle}</h1>;
}

export default function UserPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Handle params={params} />
    </Suspense>
  );
}
