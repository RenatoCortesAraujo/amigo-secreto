const entidades: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapar(valor: string) {
  return valor.replace(/[&<>"']/g, (c) => entidades[c]);
}

export function montarEnvelope(nome: string, endereco: string, teste = false) {
  const url = new URL(endereco);
  if (!["https:", "http:"].includes(url.protocol)) throw Error("Link inválido");

  const botao = teste ? "Ver demonstração" : "Revelar meu sorteado";
  const mensagem = teste
    ? "Seu envelope de demonstração está pronto. Conheça a família de exemplo e veja como funciona o sorteio."
    : "O sorteio da família está pronto. Abra seu envelope com segurança e descubra quem você tirou.";
  const rodape = teste
    ? "Esta demonstração usa uma família fictícia."
    : "Guarde a surpresa: não compartilhe este link. Ele revela o resultado do seu sorteio.";
  const href = escapar(url.href);
  const nomeSeguro = escapar(nome);
  const texto = [
    `Olá, ${nome}`,
    mensagem,
    `${botao}: ${url.href}`,
    rodape,
    "Com carinho, Amigo Secreto da Família",
  ].join("\n\n");

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="light">
  <title>Seu amigo secreto foi sorteado</title>
</head>
<body style="margin:0;padding:0;background-color:#f2eee5;font-family:Arial,Helvetica,sans-serif;color:#243b32">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${mensagem}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f2eee5" style="width:100%;background-color:#f2eee5">
    <tr>
      <td align="center" style="padding:32px 14px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;background-color:#fffdf8;border:1px solid #e4dac8;border-radius:18px;overflow:hidden">
          <tr>
            <td height="5" bgcolor="#c6a45c" style="height:5px;background-color:#c6a45c;font-size:0;line-height:0">&nbsp;</td>
          </tr>
          <tr>
            <td align="center" bgcolor="#173f35" style="padding:27px 24px 25px;background-color:#173f35;color:#fffaf0">
              <p style="margin:0 0 9px;color:#e8d7a8;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">✦ Edição especial de Natal ✦</p>
              <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:25px;line-height:1.25">Amigo Secreto da Família</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 34px 27px">
              <p style="margin:0 0 9px;color:#803344;font-size:14px;font-weight:bold">Olá, ${nomeSeguro}!</p>
              <h1 style="margin:0 0 17px;color:#173f35;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:1.2;font-weight:normal">A surpresa já está pronta.</h1>
              <p style="margin:0 0 25px;color:#45584d;font-size:16px;line-height:1.7">${mensagem}</p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 24px">
                <tr>
                  <td align="center" bgcolor="#803344" style="background-color:#803344;border-radius:9px">
                    <a href="${href}" style="display:inline-block;padding:16px 25px;border:1px solid #803344;border-radius:9px;color:#ffffff;font-size:16px;font-weight:bold;line-height:1.2;text-decoration:none">${botao} &nbsp;→</a>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f7f2e8" style="width:100%;background-color:#f7f2e8;border-left:3px solid #c6a45c">
                <tr>
                  <td style="padding:13px 15px;color:#45584d;font-size:13px;line-height:1.6">${rodape}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:0 34px">
              <div style="height:1px;background-color:#e8dfd1;font-size:0;line-height:0">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 34px 27px;color:#68766c;font-size:12px;line-height:1.6">
              Se o botão não funcionar, copie e cole este endereço no navegador:<br>
              <a href="${href}" style="color:#173f35;word-break:break-all">${href}</a>
              <p style="margin:18px 0 0;color:#173f35;font-family:Georgia,'Times New Roman',serif;font-size:15px">Boas festas!<br>Amigo Secreto da Família</p>
            </td>
          </tr>
        </table>
        <p style="margin:15px 0 0;color:#8a8f87;font-size:11px;line-height:1.5">Uma lembrança especial para celebrar juntos.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { html, text: texto };
}
