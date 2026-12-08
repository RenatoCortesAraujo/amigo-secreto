# Configurar o EmailJS

O envio usa o servi�o de email pessoal conectado ao EmailJS. Para esta aplica��o, conecte sua conta Gmail como servi�o e configure o template natalino da conta.

## Campos do template

O template criado para o projeto usa estes campos:

- **To Email:** `{{to_email}}`
- **Subject:** `{{assunto}}`
- **From Name:** Amigo Secreto da Fam�lia
- **From Email:** use o endere�o padr�o do servi�o Gmail conectado.
- **Content:** HTML do template com as vari�veis `{{nome}}` e `{{link}}`.

O bot�o e o endere�o alternativo usam `{{link}}`, que abre o envelope individual protegido. O resultado n�o aparece diretamente no corpo do email; a pessoa o revela no site. O app envia os par�metros `to_email`, `assunto`, `nome` e `link` a cada convite.

Na aba **Auto-Reply** do template, n�o vincule outro modelo. Essa fun��o envia um segundo email a cada convite e consome uma solicita��o adicional.

## Vari�veis no Vercel

Cadastre estas vari�veis no ambiente **Production** do projeto:

- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID` � o template criado est� com o ID `template_6ka4azp`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_PRIVATE_KEY` (secreta)

Depois de salvar, publique novamente para aplicar as vari�veis.

O envio processa at� 12 convites por chamada, em sequ�ncia, com intervalo superior a 1 segundo e or�amento de tempo para encerrar antes do limite da fun��o. A reserva global fica no banco, sem locks de sess�o, para funcionar com o pool transacional do Neon. O restante fica pendente para a pr�xima a��o.

## Conferir sem enviar

O bot�o **Verificar sem enviar e-mails**, no painel de entregas, acessa
`GET /api/email-diagnostico`. A opera��o exige sess�o e l� somente os envelopes
do pr�prio organizador. Verifica configura��o e descriptografia, sem chamar o
EmailJS, expor links ou mudar dados. N�o comprova autentica��o no provedor.

Falhas passam a registrar c�digo e etapa, sem texto bruto do provedor, chaves,
endere�os ou tokens. Os c�digos distinguem configura��o, chave inv�lida,
criptografia, Gmail desconectado, template, credenciais, cota e chamadas de
servidor bloqueadas. Os avisos do painel indicam a pr�xima confer�ncia.

O EmailJS n�o oferece a idempot�ncia do transporte antigo. Uma falha de rede,
timeout, resposta 5xx ou interrup��o ap�s iniciar a chamada exige **Verificar**,
sem nova tentativa autom�tica. A aceita��o confirmada remove o conte�do pendente.

## Teste externo controlado

Configure `EMAIL_TEST_RECIPIENT` com o endere�o autorizado para teste. O bot�o de
teste s� aparece para uma sess�o cujo e-mail coincida com esse endere�o. A vari�vel
antiga `RESEND_TEST_RECIPIENT` � aceita apenas por compatibilidade. N�o se exige
`emailVerified`, pois o login por senha do projeto n�o tem fluxo de verifica��o de
e-mail; o destino continua fixo na configura��o do servidor.

O teste usa uma mensagem sint�tica e o link da demonstra��o, sem resultado real.
Exige autoriza��o espec�fica antes de disparar. Ele n�o consulta a fila nem retoma
convites. O mesmo controle de intervalo e reserva protege teste e convites.

No painel EmailJS, confira se o servi�o Gmail est� conectado e se a conta permite
chamadas de aplica��es servidoras. Se isso estiver desativado, o provedor pode
recusar a chamada antes de registr�-la no hist�rico de envios. N�o altere chaves
de criptografia de produ��o para tentar corrigir um erro do EmailJS.

Execute `npm test` para os testes com rede bloqueada e aplique
`006_diagnostico_email.sql` antes de publicar. O build de produ��o j� executa as
migrations do projeto; os dados e sorteios existentes s�o preservados.
