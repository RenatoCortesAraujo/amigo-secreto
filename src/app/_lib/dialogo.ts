import { useEffect, type KeyboardEvent } from "react";

export function useBloquearRolagemDialogo(aberto: boolean) {
  useEffect(() => {
    if (!aberto) return;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = anterior;
    };
  }, [aberto]);
}

/** Mantém a navegação por Tab dentro do diálogo enquanto ele está aberto. */
export function conterFocoDialogo(evento: KeyboardEvent<HTMLElement>) {
  if (evento.key !== "Tab") return;
  const campos = Array.from(
    evento.currentTarget.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
    ),
  ).filter((campo) => campo.getClientRects().length > 0);
  const primeiro = campos[0];
  const ultimo = campos.at(-1);
  if (!primeiro || !ultimo) return;
  if (evento.shiftKey && document.activeElement === primeiro) {
    evento.preventDefault();
    ultimo.focus();
  } else if (!evento.shiftKey && document.activeElement === ultimo) {
    evento.preventDefault();
    primeiro.focus();
  }
}
