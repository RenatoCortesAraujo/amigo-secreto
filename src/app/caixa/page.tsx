import { redirect, notFound } from "next/navigation";
import { local } from "../../server/ambiente";
import CaixaClient from "../_components/CaixaClient";

export const dynamic = "force-dynamic";

export default async function CaixaRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  if (!local) notFound();
  const { id } = await searchParams;
  if (!id) {
    redirect("/");
  }
  return <CaixaClient eventoId={id} />;
}
