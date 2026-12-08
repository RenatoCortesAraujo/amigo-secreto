# Amigo secreto da fam�lia

Aplica��o em portugu�s do Brasil para organizar o sorteio de uma fam�lia. Cada inscri��o d� e recebe um presente. O organizador acompanha a valida��o e os envios. Cada participante abre seu pr�prio resultado pelo link recebido.

## Executar em desenvolvimento

Use Node.js 22.13 ou superior e npm. Os comandos abaixo criam um cluster PostgreSQL exclusivo em `.local/postgres`, na porta 55438, e geram as chaves da instala��o em `.env.local`.

```sh
npm ci
npm run setup
npm run database
```

No Windows o banco roda em segundo plano. No Linux e macOS deixe o processo do banco em um terminal pr�prio. Em outro terminal, na raiz do projeto, execute:

```sh
npm run migrate
npm run dev
```

Na p�gina inicial, a fam�lia de exemplo permite testar o diagn�stico sem criar um evento. Para organizar o seu, abra **Criar meu sorteio**. No login de desenvolvimento, expanda **Acesso de teste** e entre como Ana. Rui tem uma lista separada de eventos. [Abrir o site local](http://localhost:3000)

Organizadores podem criar uma conta em `/cadastro` com nome, email e senha (m�nimo de 8 caracteres) e depois entrar em `/login`. O fluxo usa Better Auth e as tabelas de autentica��o da migration `002_auth.sql`; n�o exige provedor externo. O login Google � opcional.

Na aba **Pessoas**, indique quem recebe o e-mail e quem � o respons�vel. Esses dados s�o independentes. Voc� pode salvar um nome com o contato pendente e completar o endere�o na revis�o. Depois de confirmar, abra a caixa de teste para conferir o envelope de cada inscri��o. Quem controla uma caixa compartilhada consegue abrir todos os resultados enviados a ela.

As capturas com dados fict�cios comparam in�cio, login, eventos, prepara��o e entregas em desktop e celular. [Ver compara��o visual](capturas/index.html)

Resultado da rodada no PC de casa: [valida��o local, corre��es e comandos executados](VALIDACAO_LOCAL.md).

`npm run setup` preserva um arquivo de ambiente j� existente e encerra com erro se ele existir. Para configurar manualmente, use `.env.example` e gere duas chaves independentes com `node -p "require('crypto').randomBytes(32).toString('hex')"`. Para parar o banco no Windows, execute `node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe -D .local/postgres -w stop` na raiz do projeto.

## Verifica��es

Com o servidor de desenvolvimento e o PostgreSQL local em execu��o:

```sh
npm test
npm run test:integration
npx playwright install chromium
npm run test:browser
npm run build
npm run test:production
```

Se o Chrome estiver instalado, tamb�m � poss�vel executar o teste do navegador com `BROWSER_CHANNEL=chrome` (PowerShell: `$env:BROWSER_CHANNEL='chrome'`). Os testes criam eventos e mensagens fict�cios que ficam dispon�veis para inspe��o no painel local.

- **Node Test Runner** exercita o conflito entre m�e e filhas, o sexto participante, contatos independentes, respons�veis externos, regras direcionais e o custo m�nimo da combina��o. Usa o suporte a TypeScript do Node, sem m�dulos nativos de bundler nos testes de dom�nio.
- **Integra��o HTTP e SQL** verifica o estado persistido ap�s duas confirma��es simult�neas. Injeta uma falha durante a transa��o e outra na caixa ap�s o commit, compara os pares antes e depois da retomada e verifica vers�o, aceite, autoriza��o, corre��o de contato, dez inscri��es em sete endere�os e tr�s links para uma fam�lia.
- **Playwright** percorre in�cio, demonstra��o, login, eventos, Pessoas, Regras, Revis�o e Entregas em celular de 390 � 844. Verifica a pr�via dos bloqueios de respons�vel e n�cleo, o teclado, o conflito de cinco pessoas, a libera��o com a sexta e tr�s envelopes em contextos sem sess�o. Repete a confirma��o, retoma o envio e compara os resultados. Tamb�m corrige uma inscri��o, verifica a revoga��o do link e tenta abrir o evento com o segundo perfil. Registra capturas atuais em desktop de 1440 � 900 e celular em `capturas/depois/`, preservando `capturas/antes/`.

Para experimentar uma falha de transporte manualmente, defina `LOCAL_MAIL_FAIL=true` em desenvolvimento. Ap�s a confirma��o, volte a `false`, reinicie o servidor e use **Retomar envios**.

## Como o segredo � preservado

O contrato HTTP est� em [CONTRATO.md](CONTRATO.md). O motor reutiliza o m�dulo fornecido. A valida��o e a gera��o usam a mesma matriz de custos e o mesmo algoritmo de fluxo de custo m�nimo. A gera��o embaralha a ordem das pessoas com Fisher�Yates e `crypto.randomInt` antes de resolver os empates. As solu��es �timas podem ter probabilidades diferentes.

A API obt�m o dono da sess�o e bloqueia a linha do evento no PostgreSQL para editar ou confirmar. Uma confirma��o repetida recupera o sorteio j� gravado. Pares, aceite, vers�o e entregas iniciais s�o persistidos na mesma transa��o. Cada entrega tem uma reserva de tr�s minutos; chamadas do EmailJS n�o possuem idempot�ncia de provedor. O painel processa at� 12 mensagens por a��o. O estado **Aceito** registra a aceita��o pelo transporte. Respostas incertas exigem **Verificar** imediatamente; tentativas antigas tamb�m exigem confer�ncia antes de reenviar.

Cada link cont�m 32 bytes aleat�rios no fragmento da URL. A revela��o consulta o hash do token e devolve apenas evento, doador e recebedor, com cache desabilitado. O conte�do pendente fica criptografado com AES-256-GCM e � descartado ap�s a aceita��o. A caixa de desenvolvimento conserva uma c�pia para inspe��o. A corre��o de endere�o troca o token apenas para as inscri��es selecionadas e preserva o destinat�rio sorteado.

Os links expiram em 30 dias. Para aplicar a reten��o, execute diariamente `node scripts/expirar.mjs` com `DATABASE_URL` no ambiente. A limpeza remove o evento e seus dados 30 dias ap�s o vencimento do �ltimo link, ou ap�s 90 dias sem edi��o em rascunhos. O agendamento � uma configura��o da hospedagem.

## Ativar em produ��o

| Servi�o | Configura��o necess�ria |
| --- | --- |
| Vercel | Projeto Next.js com runtime Node, regi�o pr�xima do banco, dom�nio HTTPS em `BETTER_AUTH_URL`, segredo de sess�o em `BETTER_AUTH_SECRET` e chave AES de 64 d�gitos hexadecimais em `DELIVERY_KEY`. Preserve a chave enquanto houver entregas pendentes. |
| Autentica��o | Cadastro e login por email e senha funcionam pelo Better Auth e pelas tabelas da migration `002_auth.sql`. O login Google � opcional; se habilit�-lo, configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e a URI `https://SEU-DOMINIO/api/auth/callback/google`. |
| Neon | Banco PostgreSQL, `DATABASE_URL` com pool para o runtime e `DIRECT_URL` direta com permiss�o para migrations. Rode `node scripts/migrate.mjs` no processo de release com essas vari�veis. |
| EmailJS com Gmail | Servi�o Gmail conectado, template natalino e as quatro vari�veis `EMAILJS_*`. Veja [configura��o](docs/configuracao-emailjs.md). |

Use um banco isolado e dados fict�cios para previews. O transporte de teste e os perfis fict�cios s� funcionam em desenvolvimento ou teste local. Previews Vercel bloqueiam envio externo. A rotina de reten��o e as credenciais de servi�os externos precisam ser configuradas na hospedagem.

Documenta��o oficial: [Google no Better Auth](https://better-auth.com/docs/authentication/google), [conex�es no Neon](https://neon.com/docs/connect/connection-pooling) e [API do EmailJS](https://www.emailjs.com/docs/rest-api/send/).
