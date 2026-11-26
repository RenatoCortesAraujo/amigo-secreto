import EventoClient from "../../_components/EventoClient";

export const dynamic = "force-dynamic";

export default async function EventoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EventoClient eventoId={id} />;
}
