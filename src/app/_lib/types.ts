export interface EventoResumo {
  id: string;
  nome: string;
  participantes: number;
  confirmado: boolean;
  atualizadoEm: string;
}

export interface Pessoa {
  id: string;
  nome: string;
  email: string;
  participa: boolean;
  responsavelId?: string | null;
  contatoId?: string | null;
  nucleoBloqueado?: string | null;
  crianca?: boolean;
  semEmailProprio?: boolean;
}

export type TipoRegra = "bloquear" | "evitar";

export interface Regra {
  de: string;
  para: string;
  tipo: TipoRegra;
  mutua: boolean;
}

export type Diagnostico =
  | {
      estado: "possivel";
      minimoDeParesIndesejados: number;
    }
  | {
      estado: "revisar_preferencias";
      minimoDeParesIndesejados: number;
    }
  | {
      estado: "impossivel";
      motivo: "minimo_de_duas_pessoas" | "destinatarios_insuficientes";
      quemPresenteia?: string[];
      quemPodeReceber?: string[];
    };

export type EstadoEntrega = "pendente" | "aceito" | "falha" | "verificar";

export interface Entrega {
  pessoaId: string;
  estado: EstadoEntrega;
  erroCodigo?: string | null;
}

export interface Painel {
  id: string;
  nome: string;
  versao: number;
  pessoas: Pessoa[];
  regras: Regra[];
  diagnostico: Diagnostico | null;
  confirmado: boolean;
  entregas: Entrega[];
  local: boolean;
  organizador?: string;
}

export interface ListaEventosResponse {
  eventos: EventoResumo[];
  local: boolean;
  organizador: string;
}

export interface MensagemCaixa {
  assunto: string;
  email: string;
  link: string;
}

export interface CaixaResponse {
  mensagens: MensagemCaixa[];
}

export interface EnvelopeResponse {
  doador: string;
  evento: string;
}

export interface RevelarResponse {
  doador: string;
  recebedor: string;
  evento: string;
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValido(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function gerarUuid(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function formatarDataAtualizacao(iso?: string | null): string {
  if (!iso) return "";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(data);
  } catch {
    return "";
  }
}

export function formatarEstadoEntrega(estado: EstadoEntrega): {
  rotulo: string;
  descricao: string;
  classe: string;
} {
  switch (estado) {
    case "aceito":
      return {
        rotulo: "Envio aceito",
        descricao: "Aceito pelo provedor de e-mail",
        classe: "border-[#173F35]/20 bg-[#EBF5EE] text-[#173F35]",
      };
    case "pendente":
      return {
        rotulo: "Pendente",
        descricao: "Aguardando envio",
        classe: "border-[#C6A15B]/50 bg-[#FDF3DF] text-[#6B4A10]",
      };
    case "verificar":
      return {
        rotulo: "Verificar",
        descricao: "Envio incerto; verifique antes de reenviar",
        classe: "border-[#C6A15B] bg-[#FCEBD2] text-[#6B3B10]",
      };
    case "falha":
      return {
        rotulo: "Falha no envio",
        descricao: "Falha no envio; tente retomar ou corrigir o e-mail",
        classe: "border-[#8B2635]/30 bg-[#FCECEE] text-[#8B2635]",
      };
  }
}
