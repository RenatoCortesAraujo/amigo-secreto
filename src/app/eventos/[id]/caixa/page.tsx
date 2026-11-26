import CaixaClient from "../../../_components/CaixaClient";
import { notFound } from "next/navigation";
import { local } from "../../../../server/ambiente";

export const dynamic = "force-dynamic";

export default async function EventoCaixaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!local) notFound();
  const { id } = await params;
  return <CaixaClient eventoId={id} />;
}
