/** @type {Record<string, string>} */
export const mensagensErro = {
  CHAVE_INVALIDA:
    "A chave de proteção dos envelopes precisa ser conferida na hospedagem.",
  CONFIGURACAO_EMAILJS:
    "A configuração do serviço de e-mail está incompleta ou inválida.",
  AMBIENTE_BLOQUEADO:
    "O envio externo está bloqueado neste ambiente de prévia.",
  ENVELOPE_CRIPTOGRAFIA:
    "Não foi possível abrir um envelope pendente. Confira a chave original antes de retomar.",
  ENVELOPE_INVALIDO:
    "O envelope pendente precisa ser verificado antes do envio.",
  LINK_INVALIDO: "O endereço do envelope não corresponde ao site configurado.",
  EMAILJS_SERVIDOR_BLOQUEADO:
    "O EmailJS precisa permitir chamadas do servidor desta aplicação.",
  GMAIL_CONEXAO: "Confira ou reconecte a conta Gmail no painel do EmailJS.",
  EMAILJS_TEMPLATE: "Confira o modelo de convite configurado no EmailJS.",
  EMAILJS_CREDENCIAIS:
    "Confira as chaves de acesso e o serviço no painel do EmailJS.",
  EMAILJS_LIMITE:
    "O limite de envio foi atingido. Confira a cota antes de retomar.",
  EMAILJS_RECUSADO:
    "O serviço recusou a solicitação. Confira o painel do EmailJS.",
  RESPOSTA_INCERTA:
    "O serviço não confirmou a resposta. Verifique seu histórico antes de reenviar.",
  FALHA_INTERNA: "O envio precisa ser conferido nos registros do servidor.",
};
