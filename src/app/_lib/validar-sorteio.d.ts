export {};

declare module "../../domain/sorteio/validar-sorteio.mjs" {
  export interface ParticipanteEntrada {
    id: string;
    crianca?: boolean;
    semEmailProprio?: boolean;
    responsavelId?: string;
    nucleoBloqueado?: string;
  }

  export interface RegraEntrada {
    de: string;
    para: string;
    tipo: "bloquear" | "evitar";
    mutua?: boolean;
  }

  export type ResultadoValidacao =
    | { estado: "possivel"; minimoDeParesIndesejados: number }
    | { estado: "revisar_preferencias"; minimoDeParesIndesejados: number }
    | {
        estado: "impossivel";
        motivo: "minimo_de_duas_pessoas" | "destinatarios_insuficientes";
        quemPresenteia?: string[];
        quemPodeReceber?: string[];
      };

  export function validarSorteio(entrada: {
    participantes: ParticipanteEntrada[];
    regras?: RegraEntrada[];
  }): ResultadoValidacao;
}
