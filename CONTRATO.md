# Contrato entre as telas e o servidor

## Sessão e eventos

A API obtém o organizador da sessão. O modo local oferece os perfis fictícios Ana e Rui em desenvolvimento e teste. A autenticação Google usa Better Auth em `/api/auth`. Todas as respostas privadas usam `Cache-Control: private, no-store`.

| Operação | Entrada | Resposta |
| --- | --- | --- |
| Listar eventos | GET /api/familia | `{organizador, local, eventos}`. Cada evento contém `id, nome, participantes, confirmado, atualizadoEm`. Ordem decrescente de alteração e desempate por ID. |
| Consultar evento | GET /api/familia?id=UUID | Painel do evento do organizador |
| Criar | POST /api/familia com `acao: "criar", nome` | Painel |
| Salvar rascunho | POST com `acao: "editar", id, versao, pessoas, regras` | Painel revalidado |
| Confirmar | POST com `acao: "confirmar", id, versao, aceite` | Painel confirmado com o estado das entregas |
| Retomar envios | POST com `acao: "retomar", id, versao` e `revisado: true` somente após conferência dos envios em Verificar | Painel com os estados atualizados |
| Corrigir contato | POST com `acao: "corrigir", id, versao, ids, email` | Painel após revogar e reemitir os links das inscrições selecionadas |

O painel contém `id, nome, versao, organizador, pessoas, regras, diagnostico, confirmado, entregas, local`. Cada entrega informa `pessoaId` e `estado` (pendente, aceito, falha ou verificar). Erros retornam `{erro}` e um código HTTP. Uma versão desatualizada exige recarregar o evento. A repetição de uma confirmação recupera o sorteio existente.

## Pessoas, contatos e diagnóstico

Cada pessoa possui UUID próprio, nome, e-mail de entrega e indicador de participação. O campo opcional `responsavelId` estabelece o vínculo familiar. `contatoId` identifica a pessoa escolhida como contato existente e serve para descrever o endereço de entrega. A aplicação mantém o endereço por inscrição para permitir correções seletivas. Contatos sem vínculo familiar podem ser usados por duas pessoas elegíveis entre si. Rascunhos aceitam `email: ""`. O servidor exige um endereço válido de cada participante ao confirmar.

`crianca` e `semEmailProprio` exigem responsável. `nucleoBloqueado` indica um bloqueio adicional. As regras usam `{de, para, tipo, mutua}`. O diagnóstico reproduz o retorno de `validarSorteio({participantes, regras})`. Em `impossivel`, o motivo e os conjuntos alcançáveis explicam a falta de destinatários. Em `revisar_preferencias`, a confirmação exige aceitar o mínimo da versão vigente. Em `possivel`, a prontidão dos contatos ainda é verificada.

## Caixa e envelope

GET /api/caixa?id=UUID retorna `{mensagens:[{assunto,email,link}]}` ao dono do evento no ambiente local. A abertura de `/revelar#TOKEN` faz POST em /api/revelar com `{token,envelope:true}` e recebe somente `{doador,evento}`. Ao revelar, POST com `{token}` retorna `{doador,evento,recebedor}`. Ambas as consultas revalidam expiração e revogação.
