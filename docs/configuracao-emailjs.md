# Configurar o EmailJS

O envio usa o serviço de email pessoal conectado ao EmailJS. Para esta aplicação, conecte sua conta Gmail como serviço e configure o template natalino da conta.

## Campos do template

O template criado para o projeto usa estes campos:

- **To Email:** `{{to_email}}`
- **Subject:** `{{assunto}}`
- **From Name:** Amigo Secreto da Família
- **From Email:** use o endereço padrão do serviço Gmail conectado.
- **Content:** HTML do template com as variáveis `{{nome}}` e `{{link}}`.

O botão e o endereço alternativo usam `{{link}}`, que abre o envelope individual protegido. O resultado não aparece diretamente no corpo do email; a pessoa o revela no site. O app envia os parâmetros `to_email`, `assunto`, `nome` e `link` a cada convite.

Na aba **Auto-Reply** do template, não vincule outro modelo. Essa função envia um segundo email a cada convite e consome uma solicitação adicional.

## Variáveis no Vercel

Cadastre estas variáveis no ambiente **Production** do projeto:

- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID` — o template criado está com o ID `template_6ka4azp`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_PRIVATE_KEY` (secreta)

Depois de salvar, publique novamente para aplicar as variáveis.

O envio processa até 12 convites por chamada, em sequência, com intervalo superior a 1 segundo e orçamento de tempo para encerrar antes do limite da função. A reserva global fica no banco, sem locks de sessão, para funcionar com o pool transacional do Neon. O restante fica pendente para a próxima ação.

## Conferir sem enviar

O botão **Verificar sem enviar e-mails**, no painel de entregas, acessa
`GET /api/email-diagnostico`. A operação exige sessão e lê somente os envelopes
do próprio organizador. Verifica configuração e descriptografia, sem chamar o
EmailJS, expor links ou mudar dados. Não comprova autenticação no provedor.

Falhas passam a registrar código e etapa, sem texto bruto do provedor, chaves,
endereços ou tokens. Os códigos distinguem configuração, chave inválida,
criptografia, Gmail desconectado, template, credenciais, cota e chamadas de
servidor bloqueadas. Os avisos do painel indicam a próxima conferência.

O EmailJS não oferece a idempotência do transporte antigo. Uma falha de rede,
timeout, resposta 5xx ou interrupção após iniciar a chamada exige **Verificar**,
sem nova tentativa automática. A aceitação confirmada remove o conteúdo pendente.

## Teste externo controlado

Configure `EMAIL_TEST_RECIPIENT` com o endereço autorizado para teste. O botão de
teste só aparece para uma sessão cujo e-mail coincida com esse endereço. A variável
antiga `RESEND_TEST_RECIPIENT` é aceita apenas por compatibilidade. Não se exige
`emailVerified`, pois o login por senha do projeto não tem fluxo de verificação de
e-mail; o destino continua fixo na configuração do servidor.

O teste usa uma mensagem sintética e o link da demonstração, sem resultado real.
Exige autorização específica antes de disparar. Ele não consulta a fila nem retoma
convites. O mesmo controle de intervalo e reserva protege teste e convites.

No painel EmailJS, confira se o serviço Gmail está conectado e se a conta permite
chamadas de aplicações servidoras. Se isso estiver desativado, o provedor pode
recusar a chamada antes de registrá-la no histórico de envios. Não altere chaves
de criptografia de produção para tentar corrigir um erro do EmailJS.

Execute `npm test` para os testes com rede bloqueada e aplique
`006_diagnostico_email.sql` antes de publicar. O build de produção já executa as
migrations do projeto; os dados e sorteios existentes são preservados.
