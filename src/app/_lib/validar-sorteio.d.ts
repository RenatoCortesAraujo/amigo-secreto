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

  export function construirCustos(entrada: {
    participantes: ParticipanteEntrada[];
    regras?: RegraEntrada[];
  }): Array<Array<number | null>>;

  export function resolver<T = ResultadoValidacao>(
    participantes: ParticipanteEntrada[],
    custos: Array<Array<number | null>>,
    concluir?: (
      rede: Array<Array<{ para: number; custo: number; livre: boolean }>>,
      minimo: number,
    ) => T,
  ): T;

  export function validarSorteio(entrada: {
    participantes: ParticipanteEntrada[];
    regras?: RegraEntrada[];
  }): ResultadoValidacao;
}
