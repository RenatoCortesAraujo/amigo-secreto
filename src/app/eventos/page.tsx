import EventosClient from "../_components/EventosClient";

export const dynamic = "force-dynamic";

export default async function EventosPage({
  searchParams,
}: {
  searchParams: Promise<{ criar?: string }>;
}) {
  const { criar } = await searchParams;
  return <EventosClient abrirCriacaoInicial={criar === "1"} />;
}
