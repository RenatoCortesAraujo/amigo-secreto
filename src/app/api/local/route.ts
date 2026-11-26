import { local, corpo, resposta, erro } from "../../../server/base";
import { cookies } from "next/headers";
export async function POST(req: Request) {
  if (!local) return resposta({}, 404);
  try {
    const { perfil } = await corpo(req);
    if (!["ana", "rui"].includes(perfil)) return resposta({}, 400);
    (await cookies()).set("perfil-local", perfil, {
      httpOnly: true,
      sameSite: "strict",
      path: "/",
    });
    return resposta({ ok: true });
  } catch (e) {
    return erro(e);
  }
}
export async function DELETE() {
  if (!local) return resposta({}, 404);
  (await cookies()).delete("perfil-local");
  return resposta({ ok: true });
}
