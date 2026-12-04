# Configurar o EmailJS

O envio usa o serviço de email pessoal conectado ao EmailJS. Para esta aplicação, conecte sua conta Gmail como serviço e configure o template natalino da conta.

## Campos do template

O template criado para o projeto usa estes campos:

- **To Email:** `{{to_email}}`
- **Subject:** `{{assunto}}`
- **From Name:** Amigo Secreto da Família
- **From Email:** use o endereço padrão do serviço Gmail conectado.
- **Content:** HTML do template com as variáveis `{{nome}}` e `{{link}}`.

O botão e o endereço alternativo usam `{{link}}), que abre o envelope individual protegido. O resultado não aparece diretamente no corpo do email; a pessoa o revela no site. O app envia os parâmetros `to_email`, `assunto`, `nome` e `link` a cada convite.

Na aba **Auto-Reply** do template, não vincule outro modelo. Essa função envia um segundo email a cada convite e consome uma solicitação adicional.

## Variáveis no Vercel

Cadastre estas variáveis no ambiente **Production** do projeto:

- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID` — o template criado está com o ID `template_6ka4azp`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_PRIVATE_KEY` (secreta)

Depois de salvar, publique novamente para aplicar as variáveis.

O envio processa até 12 convites por chamada, em sequência, com intervalo superior a 1 segundo para respeitar o limite do EmailJS. Chamadas simultâneas são serializadas pelo banco de dados.
