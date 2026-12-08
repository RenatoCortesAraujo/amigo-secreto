"use client";

import { createAuthClient } from "better-auth/react";
import type {
  CaixaResponse,
  EnvelopeResponse,
  ListaEventosResponse,
  Painel,
  Pessoa,
  Regra,
  RevelarResponse,
} from "./types";

export const authClient = createAuthClient();

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const mensagem =
      data &&
      typeof data === "object" &&
      "erro" in data &&
      typeof (data as { erro: unknown }).erro === "string"
        ? (data as { erro: string }).erro
        : `Erro na requisição (${res.status}).`;
    throw new ApiError(mensagem, res.status);
  }
  return data as T;
}

export async function listarEventos(): Promise<ListaEventosResponse> {
  const res = await fetch("/api/familia", {
    method: "GET",
    cache: "no-store",
  });
  return parseResponse<ListaEventosResponse>(res);
}

export async function carregarPainel(id: string): Promise<Painel> {
  const res = await fetch(`/api/familia?id=${encodeURIComponent(id)}`, {
    method: "GET",
    cache: "no-store",
  });
  return parseResponse<Painel>(res);
}

export async function criarEvento(nome: string): Promise<Painel> {
  const res = await fetch("/api/familia", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ acao: "criar", nome }),
  });
  return parseResponse<Painel>(res);
}

export async function editarEvento(params: {
  id: string;
  versao: number;
  pessoas: Pessoa[];
  regras: Regra[];
}): Promise<Painel> {
  const res = await fetch("/api/familia", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      acao: "editar",
      id: params.id,
      versao: params.versao,
      pessoas: params.pessoas,
      regras: params.regras,
    }),
  });
  return parseResponse<Painel>(res);
}

export async function confirmarEvento(params: {
  id: string;
  versao: number;
  aceite: boolean;
}): Promise<Painel> {
  const res = await fetch("/api/familia", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      acao: "confirmar",
      id: params.id,
      versao: params.versao,
      aceite: params.aceite,
    }),
  });
  return parseResponse<Painel>(res);
}

export async function retomarEnvios(params: {
  id: string;
  versao: number;
  revisado?: boolean;
}): Promise<Painel> {
  const res = await fetch("/api/familia", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      acao: "retomar",
      id: params.id,
      versao: params.versao,
      revisado: params.revisado,
    }),
  });
  return parseResponse<Painel>(res);
}

export async function corrigirEmail(params: {
  id: string;
  versao: number;
  ids: string[];
  email: string;
}): Promise<Painel> {
  const res = await fetch("/api/familia", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      acao: "corrigir",
      id: params.id,
      versao: params.versao,
      ids: params.ids,
      email: params.email,
    }),
  });
  return parseResponse<Painel>(res);
}

export async function carregarCaixa(id: string): Promise<CaixaResponse> {
  const res = await fetch(`/api/caixa?id=${encodeURIComponent(id)}`, {
    method: "GET",
    cache: "no-store",
  });
  return parseResponse<CaixaResponse>(res);
}

export async function consultarEnvelope(
  token: string,
): Promise<EnvelopeResponse> {
  const res = await fetch("/api/revelar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, envelope: true }),
    cache: "no-store",
  });
  return parseResponse<EnvelopeResponse>(res);
}

export async function revelarResultado(
  token: string,
): Promise<RevelarResponse> {
  const res = await fetch("/api/revelar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
    cache: "no-store",
  });
  return parseResponse<RevelarResponse>(res);
}

export async function entrarLocal(perfil: "ana" | "rui"): Promise<void> {
  const res = await fetch("/api/local", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ perfil }),
  });
  await parseResponse<unknown>(res);
}

export async function sairLocal(): Promise<void> {
  const res = await fetch("/api/local", {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 404 && res.status !== 401) {
    await parseResponse<unknown>(res);
  }
}

export async function sairDeTudo(): Promise<void> {
  await Promise.allSettled([sairLocal(), authClient.signOut()]);
}
