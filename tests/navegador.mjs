import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const url = process.env.BETTER_AUTH_URL;
if (new URL(url).hostname !== "localhost")
  throw Error("Use o servidor de desenvolvimento local.");
const browser = await chromium.launch(
  process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {},
);
const mobile = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};
const pasta = "capturas/depois";
await mkdir(pasta, { recursive: true });
try {
  const contexto = await browser.newContext(mobile);
  const page = await contexto.newPage();
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(30000);
  const erros = [];
  page.on("pageerror", (erro) => erros.push(erro.message));
  async function semRolagem(tela) {
    expect(
      await tela.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  async function foto(tela, nome, completa = false) {
    await tela.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        Array.from(document.images).map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                img.addEventListener("load", resolve, { once: true });
                img.addEventListener("error", resolve, { once: true });
              }),
        ),
      );
    });
    await semRolagem(tela);
    await tela.screenshot({
      path: `${pasta}/${nome}.png`,
      fullPage: completa,
      style: "nextjs-portal { display: none !important; }",
      animations: "disabled",
    });
  }
  async function capturarPar(nome, titulo) {
    await page.evaluate(() => scrollTo(0, 0));
    await foto(page, `celular-${nome}`);
    if (["preparacao", "confirmado"].includes(nome))
      await foto(page, `celular-${nome}-completa`, true);
    const desktop = await browser.newContext({
      storageState: await contexto.storageState(),
      viewport: { width: 1440, height: 900 },
    });
    try {
      const tela = await desktop.newPage();
      await tela.goto(page.url());
      await expect(
        tela.getByRole("heading", { name: titulo, exact: true }).first(),
      ).toBeVisible();
      if (nome === "preparacao")
        await expect(
          tela.getByText("5 participantes", { exact: true }),
        ).toBeVisible();
      if (nome === "confirmado")
        await expect(
          tela.getByText(/Sorteio confirmado · 6 de 6/),
        ).toBeVisible();
      await foto(tela, `desktop-${nome}`);
    } finally {
      await desktop.close();
    }
  }
  async function entrar(tela, perfil) {
    await tela.goto(url + "/login");
    const google = tela.getByRole("button", { name: "Continuar com Google" });
    await expect(google).toBeVisible();
    expect((await google.boundingBox()).y).toBeLessThan(844);
    await tela.getByText("Acesso de teste", { exact: true }).click();
    await tela.getByRole("button", { name: "Entrar como " + perfil }).click();
    await expect(
      tela.getByRole("heading", { name: "Meus eventos", exact: true }),
    ).toBeVisible();
  }
  async function salvar() {
    await page
      .getByRole("button", { name: "Salvar rascunho", exact: true })
      .last()
      .click();
    await expect(
      page.getByText("Rascunho salvo e validado no servidor."),
    ).toBeVisible();
  }
  async function cadastrar(nome, dependente = false) {
    await page
      .getByRole("button", { name: "Adicionar pessoa", exact: true })
      .click();
    const dialogo = page.getByRole("dialog");
    await dialogo.getByLabel("Nome de exibição").fill(nome);
    if (dependente) {
      await dialogo
        .getByRole("button", { name: /Responsável Criança ou dependente/ })
        .click();
      await dialogo
        .getByLabel("Responsável", { exact: true })
        .selectOption({ label: "Suellem (participa)" });
    } else
      await dialogo
        .getByLabel("E-mail para envio do resultado", { exact: true })
        .fill(nome.toLowerCase() + "@example.test");
    await dialogo.getByRole("button", { name: "Adicionar à lista" }).click();
    await expect(dialogo).toHaveCount(0);
  }

  await page.goto(url);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Entrar", exact: true }),
  ).toBeVisible();
  await capturarPar("inicio", "Amigo secreto com as regras da sua família");
  console.log("Home capturada; validando demonstração.");
  await page
    .getByRole("button", { name: "Experimentar com uma família de exemplo" })
    .click();
  await expect(
    page.getByText(/Este núcleo tem 3 pessoas e só 2 destinatários possíveis/),
  ).toBeVisible();
  await page.getByRole("button", { name: "+ Incluir Carlos" }).click();
  await expect(
    page.getByRole("heading", { name: "Sorteio viável" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Abrir envelope de exemplo" }).click();
  await expect(
    page.getByText("Resultado de exemplo para Bia", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Criar meu sorteio" }).click();
  await expect(
    page.getByRole("button", { name: "Continuar com Google" }),
  ).toBeVisible();
  await capturarPar("login", "Entrar como organizador");
  console.log("Login capturado; entrando como Ana.");
  await page.getByText("Acesso de teste", { exact: true }).click();
  await page.getByRole("button", { name: "Entrar como Ana" }).click();
  await expect(
    page.getByRole("heading", { name: "Meus eventos", exact: true }),
  ).toBeVisible();
  console.log("Ana autenticada; criando evento.");
  if (!(await page.getByLabel("Nome do evento").isVisible()))
    await page
      .getByRole("button", { name: "Criar evento", exact: true })
      .click();
  const nomeEvento = "Natal da Família · validação em casa";
  await page.getByLabel("Nome do evento").fill(nomeEvento);
  await page
    .getByRole("button", { name: "Criar e abrir", exact: true })
    .click();
  await expect(page).toHaveURL(/\/eventos\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole("heading", { name: nomeEvento, exact: true }),
  ).toBeVisible();
  const eventoUrl = page.url();
  const eventoId = eventoUrl.split("/").at(-1);
  console.log("Evento criado; cadastrando família.");
  const editor = (nome) =>
    page
      .locator("li")
      .filter({ has: page.getByText(nome, { exact: true }) })
      .last()
      .getByRole("button", { name: "Editar", exact: true })
      .first();
  await cadastrar("Suellem");
  await page
    .getByRole("button", { name: "Adicionar pessoa", exact: true })
    .click();
  let dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Nome de exibição").fill("Contato de teste");
  await dialogo.getByRole("button", { name: /Contato existente/ }).click();
  const contatoSelecionado = await dialogo
    .getByLabel("Selecione um contato já cadastrado")
    .inputValue();
  expect(contatoSelecionado).not.toBe("");
  await dialogo.getByRole("button", { name: "Adicionar à lista" }).click();
  await salvar();
  await editor("Contato de teste").click();
  dialogo = page.getByRole("dialog");
  await expect(
    dialogo.getByLabel("Selecione um contato já cadastrado"),
  ).toHaveValue(contatoSelecionado);
  await dialogo.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(
    page.getByRole("heading", { name: "Sorteio viável" }),
  ).toBeVisible();
  await page
    .locator("li")
    .filter({ has: page.getByText("Contato de teste", { exact: true }) })
    .last()
    .getByRole("button", { name: "Remover", exact: true })
    .click();
  for (const n of ["Bia", "Lara", "Ana", "Rui"])
    await cadastrar(n, ["Bia", "Lara"].includes(n));
  const diagnostico = page.getByRole("complementary", {
    name: "Diagnóstico em tempo real",
  });
  await expect(diagnostico).toContainText("5 participantes");
  await expect(diagnostico).toContainText("3 endereços de e-mail");
  await expect(diagnostico).toContainText(
    "Este núcleo tem 3 pessoas e só 2 destinatários possíveis.",
  );
  await salvar();
  await capturarPar("preparacao", nomeEvento);

  await editor("Bia").click();
  dialogo = page.getByRole("dialog");
  await dialogo
    .getByLabel("Responsável", { exact: true })
    .selectOption({ label: "Ana (participa)" });
  const previa = dialogo.getByRole("region", { name: "Prévia dos bloqueios" });
  await expect(previa).toContainText(
    /Novo bloqueio: (Bia e Ana|Ana e Bia) não podem se tirar/,
  );
  await expect(previa).toContainText(
    /Bloqueio removido: (Suellem e Bia|Bia e Suellem) não podem se tirar/,
  );
  await previa.scrollIntoViewIfNeeded();
  await foto(page, "celular-previa-responsavel");
  await dialogo.getByRole("button", { name: "Fechar janela" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(
    dialogo.getByRole("button", { name: "Salvar alterações" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    dialogo.getByRole("button", { name: "Fechar janela" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(editor("Bia")).toBeFocused();
  await editor("Ana").click();
  dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Núcleo familiar (opcional)").fill("Casa da Ana");
  await dialogo.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(
    page.getByText("Núcleo: Casa da Ana", { exact: true }),
  ).toBeVisible();
  await editor("Rui").click();
  dialogo = page.getByRole("dialog");
  await dialogo.getByLabel("Núcleo familiar (opcional)").fill("Casa da Ana");
  await expect(
    dialogo.getByRole("region", { name: "Prévia dos bloqueios" }),
  ).toContainText("Novo bloqueio: Ana e Rui não podem se tirar.");
  await dialogo
    .getByRole("region", { name: "Prévia dos bloqueios" })
    .scrollIntoViewIfNeeded();
  await foto(page, "celular-previa-nucleo");
  await dialogo.getByRole("button", { name: "Cancelar", exact: true }).click();
  await diagnostico.getByRole("button", { name: "Ver regra" }).click();
  await expect(page.getByRole("tab", { name: /^Regras/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("tab", { name: /^Pessoas/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /^Regras/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(
    page.getByText(/Suellem e os dependentes Bia e Lara não podem se tirar/),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Revisão", exact: true }).click();
  const confirmar = page.getByRole("button", {
    name: "Confirmar sorteio e enviar",
  });
  await expect(confirmar).toBeDisabled();
  await page.getByRole("tab", { name: /^Pessoas/ }).click();
  await cadastrar("Carlos");
  await salvar();
  await page.getByRole("tab", { name: "Revisão", exact: true }).click();
  await expect(confirmar).toBeEnabled();
  await confirmar.click();
  await expect(
    page.getByText(/Sorteio confirmado · 6 de 6 envios aceitos/),
  ).toBeVisible();
  await capturarPar("confirmado", nomeEvento);
  await page.getByRole("button", { name: "Ver inscrições (3)" }).click();
  await expect(
    page.getByText(/Caixa compartilhada \(3 inscrições\):/),
  ).toBeVisible();
  await page.getByRole("link", { name: /Abrir caixa/ }).click();
  const links = [];
  const resultados = new Map();
  for (const n of ["Suellem", "Bia", "Lara"]) {
    const card = page
      .locator("li")
      .filter({ hasText: "Amigo secreto de " + n });
    await expect(card).toContainText("suellem@example.test");
    const link = new URL(
      await card
        .getByRole("link", { name: "Abrir envelope" })
        .getAttribute("href"),
      url,
    ).href;
    links.push(link);
    const visitante = await browser.newPage(mobile);
    await visitante.goto(link);
    await expect(
      visitante.getByRole("heading", { name: "Para " + n, exact: true }),
    ).toBeVisible();
    await expect(visitante.getByTestId("nome-recebedor")).toHaveCount(0);
    if (n === "Bia") await foto(visitante, "celular-envelope");
    await visitante
      .getByRole("button", { name: "Revelar meu amigo secreto" })
      .click();
    await expect(
      visitante.getByRole("heading", { name: "Olá, " + n + "!", exact: true }),
    ).toBeVisible();
    await expect(visitante.getByTestId("nome-recebedor")).toHaveText(
      /^(Ana|Rui|Carlos)$/,
    );
    resultados.set(
      n,
      await visitante.getByTestId("nome-recebedor").textContent(),
    );
    if (n === "Bia") await foto(visitante, "celular-revelacao");
    await semRolagem(visitante);
    await visitante.close();
  }
  expect(new Set(links).size).toBe(3);
  expect(new Set(resultados.values()).size).toBe(3);
  const painel = await (
    await page.request.get(url + "/api/familia?id=" + eventoId)
  ).json();
  for (const acao of ["confirmar", "confirmar", "retomar"]) {
    const resposta = await page.request.post(url + "/api/familia", {
      data: { acao, id: eventoId, versao: painel.versao },
    });
    expect(resposta.status(), await resposta.text()).toBe(200);
  }
  for (const link of links) {
    const resposta = await page.request.post(url + "/api/revelar", {
      data: { token: new URL(link).hash.slice(1) },
    });
    const resultado = await resposta.json();
    expect(resultado.recebedor).toBe(resultados.get(resultado.doador));
  }
  const caixa = await (
    await page.request.get(url + "/api/caixa?id=" + eventoId)
  ).json();
  expect(caixa.mensagens.length).toBe(6);
  await page.goto(url + "/eventos");
  await expect(
    page.getByRole("heading", { name: "Meus eventos", exact: true }),
  ).toBeVisible();
  await capturarPar("eventos", "Meus eventos");
  await page
    .getByRole("region", { name: "Retomar evento mais recente" })
    .getByRole("link", { name: "Acompanhar envios", exact: true })
    .click();
  await expect(page).toHaveURL(eventoUrl);
  // A correção usa um evento de Rui para manter intacta a família de Ana.
  const correcao = await browser.newPage(mobile);
  await entrar(correcao, "Rui");
  async function agirCorrecao(dados) {
    const resposta = await correcao.request.post(url + "/api/familia", {
      data: dados,
    });
    expect(resposta.status(), await resposta.text()).toBe(200);
    return resposta.json();
  }
  let auxiliar = await agirCorrecao({
    acao: "criar",
    nome: "Correção seletiva · teste local",
  });
  auxiliar = await agirCorrecao({
    acao: "editar",
    id: auxiliar.id,
    versao: auxiliar.versao,
    pessoas: painel.pessoas,
    regras: painel.regras,
  });
  auxiliar = await agirCorrecao({
    acao: "confirmar",
    id: auxiliar.id,
    versao: auxiliar.versao,
  });
  const caixaAuxiliar = await (
    await correcao.request.get(url + "/api/caixa?id=" + auxiliar.id)
  ).json();
  const linkRevogado = caixaAuxiliar.mensagens.find(
    (m) => m.assunto === "Amigo secreto de Suellem",
  ).link;
  await correcao.goto(url + "/eventos/" + auxiliar.id);
  await correcao.getByRole("button", { name: "Ver inscrições (3)" }).click();
  await correcao
    .locator("li")
    .filter({ has: correcao.getByText("Suellem", { exact: true }) })
    .last()
    .getByRole("button", { name: "Corrigir e-mail" })
    .click();
  dialogo = correcao.getByRole("dialog");
  await expect(dialogo.getByRole("checkbox")).toHaveCount(3);
  await expect(dialogo.getByLabel("Suellem", { exact: true })).toBeChecked();
  await expect(dialogo.getByLabel("Bia", { exact: true })).not.toBeChecked();
  await dialogo
    .getByLabel("Novo endereço de e-mail")
    .fill("suellem-corrigido@example.test");
  await dialogo.getByRole("button", { name: "Salvar e reenviar" }).click();
  await expect(dialogo).toHaveCount(0);
  const visitante = await browser.newPage(mobile);
  await visitante.goto(linkRevogado);
  await expect(
    visitante.getByRole("heading", {
      name: "Não foi possível abrir o resultado",
    }),
  ).toBeVisible();
  await entrar(visitante, "Rui");
  await visitante.goto(eventoUrl);
  await expect(
    visitante.getByRole("heading", { name: "Evento indisponível" }),
  ).toBeVisible();
  expect(erros).toEqual([]);
  await writeFile(
    `${pasta}/validacao.json`,
    JSON.stringify(
      {
        eventoUrl,
        dimensoes: ["1440 × 900", "390 × 844"],
        participantes: 6,
        enderecosAntesDoSexto: 3,
        mensagensNaCaixaDaMae: 3,
        linksDistintos: 3,
        confirmacoesRepetidas: 2,
        paresPreservados: true,
        errosJavaScript: erros,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    "Desktop 1440 × 900 e celular 390 × 844: início, demonstração, login, retomada, cadastro 5→6, 3 endereços, prévias de responsável/núcleo, teclado, confirmação repetida, retomada, três envelopes corretos, correção seletiva, revogação e isolamento verificados. Capturas: capturas/depois/. Evento: " +
      eventoUrl,
  );
} finally {
  await browser.close();
}
