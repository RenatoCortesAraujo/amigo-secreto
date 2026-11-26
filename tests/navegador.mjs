import { chromium, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
const url = process.env.BETTER_AUTH_URL;
if (new URL(url).hostname !== "localhost")
  throw Error("Use o servidor de desenvolvimento local.");
const browser = await chromium.launch(
  process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {},
);
try {
  const mobile = {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  };
  const page = await browser.newPage(mobile);
  const nome = "Família do navegador " + randomUUID().slice(0, 6);
  await page.goto(url);
  await page.getByRole("button", { name: "Entrar como Ana" }).click();
  await page.getByLabel("Nome do evento").fill(nome);
  await page.getByRole("button", { name: "Criar evento", exact: true }).click();
  async function cadastrar(nome, dependente = false) {
    await page
      .getByRole("button", {
        name: dependente ? /^Dependente/ : /^Adulto participante/,
      })
      .click();
    await page.getByLabel("Nome de exibição").fill(nome);
    if (dependente)
      await page
        .getByLabel("Responsável pela participação")
        .selectOption({ label: "Ana (participante)" });
    else
      await page.getByLabel("E-mail que receberá").fill(
        nome
          .normalize("NFD")
          .replace(/\p{Diacritic}/gu, "")
          .toLowerCase() + "@example.test",
      );
    await page.getByRole("button", { name: "Adicionar à lista" }).click();
  }
  for (const n of ["Ana", "Bia", "Clara", "Eva", "Dora"])
    await cadastrar(n, ["Bia", "Clara"].includes(n));
  const revisao = page.getByRole("button", { name: /3\. Revisão/ }),
    confirmar = page.getByRole("button", {
      name: "Confirmar sorteio e enviar",
    });
  await revisao.click();
  await expect(
    page.getByText(/3 pessoas juntas têm apenas 2/).first(),
  ).toBeVisible();
  await expect(confirmar).toBeDisabled();
  await page.getByRole("button", { name: /1\. Pessoas/ }).click();
  await cadastrar("Fábio");
  await revisao.click();
  await page
    .getByRole("button", { name: "Salvar rascunho", exact: true })
    .last()
    .click();
  await expect(confirmar).toBeEnabled();
  await confirmar.click();
  const eventoUrl = page.url();
  const caixa = page.getByRole("link", { name: /caixa/i }).last();
  await expect(caixa).toBeVisible();
  await caixa.click();
  let antigo;
  for (const n of ["Ana", "Bia", "Clara"]) {
    const card = page
      .locator("li")
      .filter({ hasText: "Amigo secreto de " + n });
    const link = await card.locator("a").getAttribute("href");
    if (n === "Ana") antigo = new URL(link, url).href;
    const visitante = await browser.newPage(mobile);
    await visitante.goto(new URL(link, url).href);
    await expect(
      visitante.getByRole("heading", { name: "Olá, " + n + "!" }),
    ).toBeVisible();
    await expect(visitante.getByTestId("nome-recebedor")).toHaveText(
      /^(Eva|Dora|Fábio)$/,
    );
    if (
      await visitante.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw Error("Rolagem horizontal");
    await visitante.close();
  }
  await page.goto(eventoUrl);
  await page
    .locator("li")
    .filter({ has: page.getByText("Ana", { exact: true }) })
    .getByRole("button", { name: "Corrigir e-mail" })
    .click();
  const dialogo = page.getByRole("dialog");
  await expect(dialogo.getByRole("checkbox")).toHaveCount(3);
  await expect(dialogo.getByLabel("Ana", { exact: true })).toBeChecked();
  await dialogo
    .getByLabel("Novo endereço de e-mail")
    .fill("corrigido@example.test");
  await dialogo.getByRole("button", { name: "Salvar e reenviar" }).click();
  await expect(dialogo).toHaveCount(0);
  const visitante = await browser.newPage(mobile);
  await visitante.goto(antigo);
  await expect(
    visitante.getByRole("heading", {
      name: "Não foi possível abrir o resultado",
    }),
  ).toBeVisible();
  await visitante.goto(url);
  await visitante.getByRole("button", { name: "Entrar como Rui" }).click();
  await expect(visitante.getByLabel("Nome do evento")).toBeVisible();
  await visitante.goto(eventoUrl);
  await expect(
    visitante.getByRole("heading", { name: "Evento indisponível" }),
  ).toBeVisible();
  console.log(
    "Celular 390 × 844: cadastro, cinco→seis participantes, confirmação, três revelações, correção seletiva, revogação e isolamento entre organizadores verificados.",
  );
} finally {
  await browser.close();
}
