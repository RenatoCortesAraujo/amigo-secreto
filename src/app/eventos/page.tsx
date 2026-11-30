import TesteEmail from "../_components/TesteEmail";
import { destinatarioAutorizado } from "../../server/email-teste";
import EventosClient from "../_components/EventosClient";

export const dynamic = "force-dynamic";

export default async function EventosPage({
  searchParams,
}: {
  searchParams: Promise<{ criar?: string }>;
}) {
  const { criar } = await searchParams;
  return <><EventosClient abrirCriacaoInicial={criar === "1"} />{await destinatarioAutorizado() && <TesteEmail />}</>;
}
