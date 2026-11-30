const entidades: Record<string,string> = { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" };
function escapar(valor: string) {
  return valor.replace(/[&<>"']/g, c => entidades[c]);
}

export function montarEnvelope(nome: string, endereco: string, teste = false) {
  const url = new URL(endereco);
  if (!["https:", "http:"].includes(url.protocol)) throw Error("Link inválido");
  const botao = teste ? "Abrir demonstração" : "Abrir meu envelope";
  const mensagem = teste
    ? "Seu envelope de teste chegou. Conheça a família de exemplo e experimente as regras do sorteio."
    : "O sorteio está pronto. Abra seu envelope, confira seu nome e descubra quem você tirou.";
  const rodape = teste
    ? "Esta demonstração usa uma família fictícia."
    : "Se vocês compartilham esta caixa de e-mail, deixe a pessoa indicada acima abrir o próprio envelope.";
  const href = escapar(url.href);
  const text = [`Para ${nome}`, mensagem, `${botao}: ${url.href}`, rodape].join("\n\n");
  const html = `<!doctype html><html lang="pt-BR"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<body style="margin:0;background:#f6f1e7;font-family:Arial,sans-serif;color:#283d32">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fffdf7;border:1px solid #dfd5c4;border-radius:16px">
<tr><td align="center" bgcolor="#173f35" style="padding:24px;color:#fff9ea;font:22px Georgia,serif;border-radius:15px 15px 0 0">Amigo Secreto da Família</td></tr>
<tr><td style="padding:28px"><p style="margin:0;color:#803344">Para <strong>${escapar(nome)}</strong></p>
<h1 style="font: bold 32px Georgia,serif;color:#173f35;margin:16px 0">Seu envelope chegou!</h1>
<p style="font-size:17px;line-height:1.6">${mensagem}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#803344" style="border-radius:8px"><a href="${href}" style="display:inline-block;padding:15px 22px;color:white;font-weight:bold;text-decoration:none">${botao} &rarr;</a></td></tr></table>
<p style="margin:22px 0 0;line-height:1.55">${rodape}</p></td></tr>
<tr><td style="border-top:1px solid #dfd5c4;padding:20px 28px;font-size:13px;line-height:1.5">Se o botão não abrir, copie o link para o navegador:<br><a href="${href}" style="color:#173f35;word-break:break-all">${href}</a></td></tr>
</table></td></tr></table></body></html>`;
  return { html, text };
}
