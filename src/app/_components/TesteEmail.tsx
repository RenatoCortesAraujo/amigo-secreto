"use client";
import { useState } from "react";

export default function TesteEmail() {
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  async function enviar() {
    setEnviando(true);
    setAviso("");
    try {
      const resposta = await fetch("/api/email-teste", { method: "POST" });
      const dados = await resposta.json();
      setAviso(
        resposta.ok && dados.id
          ? "O EmailJS aceitou seu e-mail de teste."
          : dados.erro || "Envio n�o confirmado.",
      );
    } catch {
      setAviso("Envio n�o confirmado. Confira o hist�rico do EmailJS.");
    } finally {
      setEnviando(false);
    }
  }
  return (
    <section className="mx-auto max-w-4xl px-4 pb-8">
      <button
        type="button"
        disabled={enviando}
        onClick={enviar}
        className="rounded-lg bg-[#173f35] px-4 py-3 text-white disabled:opacity-60"
      >
        {enviando ? "Enviando�" : "Enviar e-mail de teste para mim"}
      </button>
      <p role="status" className="mt-2 text-sm">
        {aviso}
      </p>
    </section>
  );
}
