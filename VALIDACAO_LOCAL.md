# Validação no PC de casa — 26/11/2026

Rodada concluída em desenvolvimento, com dados fictícios e e-mail simulado. Branch `001`, commit de partida `d485178`. A árvore estava limpa no início. As alterações desta rodada ficam locais, sem commit, push ou deploy.

Site: http://localhost:3000

Evento principal de Ana: http://localhost:3000/eventos/bdeeae5d-11d3-4369-9ab4-598f7232e5bf

Caixa simulada: http://localhost:3000/eventos/bdeeae5d-11d3-4369-9ab4-598f7232e5bf/caixa

Para abrir o evento em outro navegador, entre por `/login`, expanda **Acesso de teste** e escolha **Entrar como Ana**.

## Ambiente e preparação

- Lidos `AGENTS.md`, `README.md`, `CONTRATO.md`, as referências de requisitos, arquitetura, fundamentos e redesign em Downloads, além dos guias locais do Next.js sobre componentes, CSS e navegação.
- Node.js `24.13.1`, Next.js `16.4.6`, PostgreSQL `19.0` local.
- `scripts/configurar.mjs` inspecionado antes do uso. `.env.local` criado por `npm run setup`, com chaves exclusivas e sem credenciais de serviços externos. O arquivo permanece ignorado pelo Git.
- PostgreSQL exclusivo do projeto em `.local/postgres`, escutando em `127.0.0.1:55438`. `npm run database` concluído e banco deixado ativo em segundo plano.
- `npm run migrate` concluído. Migrations `001_eventos.sql` até `005_contato_escolhido.sql` confirmadas no banco.
- `npm run dev` ativo no terminal Orca **Amigo Secreto · desenvolvimento**, em `http://localhost:3000`.
- Chromium instalado com `npx playwright install chromium`.

## Resultado executado

| Comando | Resultado final |
| --- | --- |
| `npm test` | 7 testes passaram; nenhuma falha ou teste ignorado. |
| `npm run test:integration` | Passou: transação, rollback, confirmação concorrente, retomada após falha, autorizações, versão/aceite, correção seletiva e revogação. |
| `npm run test:browser` | Passou no Chromium: jornada completa, prévias, teclado, três envelopes, confirmação repetida e retomada. Zero erros JavaScript observados na página principal. |
| `npm run build` | Passou: compilação, TypeScript e geração das rotas. |
| `npm run test:production` | Passou sobre o build local: login fictício e caixa indisponíveis, evento protegido por sessão. O processo temporário na porta 3318 foi encerrado. |
| `git diff --check` | Passou. Nenhuma alteração em `capturas/antes/`. |

O build emitiu o aviso esperado de credenciais Google ausentes. Google e envio externo não foram exercitados; o escopo usa o perfil local e o transporte simulado. Nenhum bloqueio restante para essa jornada em desenvolvimento.

## Jornada da família

A home pública, a demonstração de cinco para seis pessoas e o envelope de exemplo foram percorridos antes do login de Ana. Em seguida foram testados Meus eventos, criação, Pessoas, Regras, Revisão, confirmação, Entregas e revelação individual.

No evento principal, Suellem participa e é responsável por Bia e Lara. As duas usam `suellem@example.test`. Ana e Rui são os dois adultos externos iniciais. O painel mostrou **5 participantes e 3 endereços**, explicou que o trio tem somente dois destinatários possíveis e bloqueou a confirmação. Carlos entrou como terceiro adulto externo; o diagnóstico passou a viável e a confirmação foi liberada.

As prévias de edição mostraram novos bloqueios e bloqueios removidos ao trocar o responsável de Bia, e o bloqueio entre Ana e Rui ao selecionar o mesmo núcleo. O cancelamento preservou os vínculos anteriores. A edição e a persistência de contato compartilhado sem parentesco também foram verificadas no formulário.

O evento principal permanece com **6 participantes, 4 endereços e 6 envios aceitos pelo transporte simulado**. A caixa de Suellem recebeu três mensagens com assuntos e links distintos, para Suellem, Bia e Lara. Cada link foi aberto em contexto sem sessão, identificou a inscrição antes da abertura e revelou o destinatário correto após o clique. Os três destinatários são externos ao trio.

Duas novas confirmações e uma retomada mantiveram os resultados e o total de seis mensagens. Na integração, uma falha após o commit deixou três entregas em falha; a retomada recuperou as seis entregas com os mesmos pares. Outra falha durante a transação comprovou rollback sem sorteio parcial.

A correção seletiva pelo navegador foi feita em um evento separado de Rui, preservando a família principal de Ana. A seleção inicial afetou só a mãe, o link antigo foi revogado e Rui não conseguiu abrir o evento de Ana. A integração também validou dez inscrições em sete endereços, responsável não participante, eventos homônimos, contatos pendentes e preferência que exige aceite da versão vigente.

## Correções desta rodada

- Corrigido o seletor de contato existente: usava `c.nomes`, inexistente em `Pessoa`, e impedia o build. Agora mostra nome/endereço, seleciona por ID e preserva `contatoId` ao reabrir e salvar.
- Incluída a prévia dos bloqueios antes de salvar responsável ou núcleo, com a viabilidade calculada pelo validador existente, sem gerar pares definitivos.
- Responsáveis com dependentes aparecem primeiro na lista, mantendo o grupo visível após salvar e recarregar.
- Diálogos de pessoa e correção renderizados sobre o cabeçalho por portal; Tab permanece dentro deles, Escape fecha, o foco volta ao acionador e a página de fundo não rola. A correção também tem rolagem interna em telas pequenas.
- Declarado `data-scroll-behavior="smooth"` no layout, conforme o guia do Next.js 16, corrigindo o aviso de navegação.
- Atualizado o teste de navegador para a interface vigente, com seletores por nome, espera da URL real do evento e verificação de retomada pelo destaque mais recente.
- Os testes de domínio/revisão passaram para o executor nativo do Node, conservando os mesmos cenários e asserções. O Vitest inicial não carregava porque a política de Application Control do Windows bloqueou seu módulo nativo Rolldown. A alternativa WebAssembly da dependência também falhou na resolução de arquivos. Nenhuma política do Windows foi alterada; a dependência do Vitest foi removida e o lockfile atualizado.

## Capturas

Comparação navegável: [capturas/index.html](capturas/index.html). Evidências sem tokens ou pares: [capturas/depois/validacao.json](capturas/depois/validacao.json).

Foram geradas 16 imagens reais em `capturas/depois/`:

- `desktop-inicio.png`, `desktop-login.png`, `desktop-eventos.png`, `desktop-preparacao.png`, `desktop-confirmado.png` — 1440 × 900.
- `celular-inicio.png`, `celular-login.png`, `celular-eventos.png`, `celular-preparacao.png`, `celular-confirmado.png` — 390 × 844.
- `celular-preparacao-completa.png`, `celular-confirmado-completa.png` — páginas completas.
- `celular-previa-responsavel.png`, `celular-previa-nucleo.png`, `celular-envelope.png`, `celular-revelacao.png` — etapas complementares com dados fictícios.

As imagens foram inspecionadas visualmente: login acessível na primeira tela móvel, diagnóstico antes da lista no celular, grupo familiar reunido, entregas compactas por endereço e ausência de rolagem horizontal nas telas capturadas. As oito imagens anteriores foram preservadas.
