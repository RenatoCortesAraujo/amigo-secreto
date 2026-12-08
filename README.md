# Amigo secreto da família

Aplicação em português do Brasil para organizar o sorteio de uma família. Cada inscrição dá e recebe um presente. O organizador acompanha a validação e os envios. Cada participante abre seu próprio resultado pelo link recebido.

## Executar em desenvolvimento

Use Node.js 22.13 ou superior e npm. Os comandos abaixo criam um cluster PostgreSQL exclusivo em `.local/postgres`, na porta 55438, e geram as chaves da instalação em `.env.local`.

```sh
npm ci
npm run setup
npm run database
```

No Windows o banco roda em segundo plano. No Linux e macOS deixe o processo do banco em um terminal próprio. Em outro terminal, na raiz do projeto, execute:

```sh
npm run migrate
npm run dev
```

Na página inicial, a família de exemplo permite testar o diagnóstico sem criar um evento. Para organizar o seu, abra **Criar meu sorteio**. No login de desenvolvimento, expanda **Acesso de teste** e entre como Ana. Rui tem uma lista separada de eventos. [Abrir o site local](http://localhost:3000)

Organizadores podem criar uma conta em `/cadastro` com nome, email e senha (mínimo de 8 caracteres) e depois entrar em `/login`. O fluxo usa Better Auth e as tabelas de autenticação da migration `002_auth.sql`; não exige provedor externo. O login Google é opcional.

Na aba **Pessoas**, indique quem recebe o e-mail e quem é o responsável. Esses dados são independentes. Você pode salvar um nome com o contato pendente e completar o endereço na revisão. Depois de confirmar, abra a caixa de teste para conferir o envelope de cada inscrição. Quem controla uma caixa compartilhada consegue abrir todos os resultados enviados a ela.

As capturas com dados fictícios comparam início, login, eventos, preparação e entregas em desktop e celular. [Ver comparação visual](capturas/index.html)

Resultado da rodada no PC de casa: [validação local, correções e comandos executados](VALIDACAO_LOCAL.md).

`npm run setup` preserva um arquivo de ambiente já existente e encerra com erro se ele existir. Para configurar manualmente, use `.env.example` e gere duas chaves independentes com `node -p "require('crypto').randomBytes(32).toString('hex')"`. Para parar o banco no Windows, execute `node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe -D .local/postgres -w stop` na raiz do projeto.

## Verificações

Com o servidor de desenvolvimento e o PostgreSQL local em execução:

```sh
npm test
npm run test:integration
npx playwright install chromium
npm run test:browser
npm run build
npm run test:production
```

Se o Chrome estiver instalado, também é possível executar o teste do navegador com `BROWSER_CHANNEL=chrome` (PowerShell: `$env:BROWSER_CHANNEL='chrome'`). Os testes criam eventos e mensagens fictícios que ficam disponíveis para inspeção no painel local.

- **Node Test Runner** exercita o conflito entre mãe e filhas, o sexto participante, contatos independentes, responsáveis externos, regras direcionais e o custo mínimo da combinação. Usa o suporte a TypeScript do Node, sem módulos nativos de bundler nos testes de domínio.
- **Integração HTTP e SQL** verifica o estado persistido após duas confirmações simultâneas. Injeta uma falha durante a transação e outra na caixa após o commit, compara os pares antes e depois da retomada e verifica versão, aceite, autorização, correção de contato, dez inscrições em sete endereços e três links para uma família.
- **Playwright** percorre início, demonstração, login, eventos, Pessoas, Regras, Revisão e Entregas em celular de 390 × 844. Verifica a prévia dos bloqueios de responsável e núcleo, o teclado, o conflito de cinco pessoas, a liberação com a sexta e três envelopes em contextos sem sessão. Repete a confirmação, retoma o envio e compara os resultados. Também corrige uma inscrição, verifica a revogação do link e tenta abrir o evento com o segundo perfil. Registra capturas atuais em desktop de 1440 × 900 e celular em `capturas/depois/`, preservando `capturas/antes/`.

Para experimentar uma falha de transporte manualmente, defina `LOCAL_MAIL_FAIL=true` em desenvolvimento. Após a confirmação, volte a `false`, reinicie o servidor e use **Retomar envios**.

## Como o segredo é preservado

O contrato HTTP está em [CONTRATO.md](CONTRATO.md). O motor reutiliza o módulo fornecido. A validação e a geração usam a mesma matriz de custos e o mesmo algoritmo de fluxo de custo mínimo. A geração embaralha a ordem das pessoas com Fisher–Yates e `crypto.randomInt` antes de resolver os empates. As soluções ótimas podem ter probabilidades diferentes.

A API obtém o dono da sessão e bloqueia a linha do evento no PostgreSQL para editar ou confirmar. Uma confirmação repetida recupera o sorteio já gravado. Pares, aceite, versão e entregas iniciais são persistidos na mesma transação. Cada entrega tem uma reserva de três minutos; chamadas do EmailJS não possuem idempotência de provedor. O painel processa até 12 mensagens por ação. O estado **Aceito** registra a aceitação pelo transporte. Respostas incertas exigem **Verificar** imediatamente; tentativas antigas também exigem conferência antes de reenviar.

Cada link contém 32 bytes aleatórios no fragmento da URL. A revelação consulta o hash do token e devolve apenas evento, doador e recebedor, com cache desabilitado. O conteúdo pendente fica criptografado com AES-256-GCM e é descartado após a aceitação. A caixa de desenvolvimento conserva uma cópia para inspeção. A correção de endereço troca o token apenas para as inscrições selecionadas e preserva o destinatário sorteado.

Os links expiram em 30 dias. Para aplicar a retenção, execute diariamente `node scripts/expirar.mjs` com `DATABASE_URL` no ambiente. A limpeza remove o evento e seus dados 30 dias após o vencimento do último link, ou após 90 dias sem edição em rascunhos. O agendamento é uma configuração da hospedagem.

## Ativar em produção

| Serviço | Configuração necessária |
| --- | --- |
| Vercel | Projeto Next.js com runtime Node, região próxima do banco, domínio HTTPS em `BETTER_AUTH_URL`, segredo de sessão em `BETTER_AUTH_SECRET` e chave AES de 64 dígitos hexadecimais em `DELIVERY_KEY`. Preserve a chave enquanto houver entregas pendentes. |
| Autenticação | Cadastro e login por email e senha funcionam pelo Better Auth e pelas tabelas da migration `002_auth.sql`. O login Google é opcional; se habilitá-lo, configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e a URI `https://SEU-DOMINIO/api/auth/callback/google`. |
| Neon | Banco PostgreSQL, `DATABASE_URL` com pool para o runtime e `DIRECT_URL` direta com permissão para migrations. Rode `node scripts/migrate.mjs` no processo de release com essas variáveis. |
| EmailJS com Gmail | Serviço Gmail conectado, template natalino e as quatro variáveis `EMAILJS_*`. Veja [configuração](docs/configuracao-emailjs.md). |

Use um banco isolado e dados fictícios para previews. O transporte de teste e os perfis fictícios só funcionam em desenvolvimento ou teste local. Previews Vercel bloqueiam envio externo. A rotina de retenção e as credenciais de serviços externos precisam ser configuradas na hospedagem.

Documentação oficial: [Google no Better Auth](https://better-auth.com/docs/authentication/google), [conexões no Neon](https://neon.com/docs/connect/connection-pooling) e [API do EmailJS](https://www.emailjs.com/docs/rest-api/send/).
