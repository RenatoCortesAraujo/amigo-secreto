export interface EventoResumo {
  id: string;
  nome: string;
}

export interface Pessoa {
  id: string;
  nome: string;
  email: string;
  participa: boolean;
  responsavelId?: string | null;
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
}

export interface ListaEventosResponse {
  eventos: EventoResumo[];
  local: boolean;
}

export interface MensagemCaixa {
  assunto: string;
  email: string;
  link: string;
}

export interface CaixaResponse {
  mensagens: MensagemCaixa[];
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
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function formatarEstadoEntrega(estado: EstadoEntrega): {
  rotulo: string;
  descricao: string;
  classe: string;
} {
  switch (estado) {
    case "aceito":
      return {
        rotulo: "Aceito",
        descricao: "Aceito pelo provedor de e-mail",
        classe: "bg-emerald-50 text-emerald-800 border-emerald-200",
      };
    case "pendente":
      return {
        rotulo: "Pendente",
        descricao: "Aguardando envio",
        classe: "bg-amber-50 text-amber-800 border-amber-200",
      };
    case "verificar":
      return {
        rotulo: "Verificar",
        descricao: "Envio incerto; verifique antes de reenviar",
        classe: "bg-orange-50 text-orange-800 border-orange-200",
      };
    case "falha":
      return {
        rotulo: "Falha",
        descricao: "Falha no envio; tente retomar ou corrigir o e-mail",
        classe: "bg-red-50 text-red-800 border-red-200",
      };
  }
}
