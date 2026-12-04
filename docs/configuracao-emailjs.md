# Configurar o EmailJS

O envio usa o serviço de email pessoal conectado ao EmailJS. Para esta aplicação, conecte sua conta Gmail e crie um modelo que receba os parâmetros abaixo.

## Criar o serviço e o modelo

1. No painel do EmailJS, conecte o Gmail como serviço pessoal.
2. Crie um modelo. O modelo pré-pronto **Auto-Reply** pode ser usado como ponto de partida para o email principal.
3. Configure os campos do modelo:
   - **To Email:** `{{to_email}}`
   - **Subject:** `{{assunto}}`
   - **Content:** `{{{html}}}`
   - **From Email:** deixe usar o endereço padrão do serviço Gmail conectado.
4. Na aba **Auto-Reply** do modelo, não vincule outro modelo. Essa função envia uma segunda mensagem a cada convite e consome uma solicitação adicional.
5. Copie o ID do serviço, o ID do modelo e a Public Key e Private Key da conta.

O HTML completo do convite é montado pelo servidor com as cores natalinas e o link individual para a pessoa revelar quem tirou. O conteúdo do email não revela o nome sorteado diretamente na caixa de entrada: o botão abre o envelope protegido no site. Não substitua `{{{html}}}` por conteúdo enviado diretamente pelo navegador.

## Variáveis no Vercel

Cadastre estas variáveis no ambiente **Production** do projeto:

- `EMAILJS_SERVICE_ID`
- `EMAILJS_TEMPLATE_ID`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_PRIVATE_KEY` (secreta)

Depois de salvar, publique novamente para aplicar as variáveis.

O envio processa até 12 convites por chamada, em sequência, com intervalo superior a 1 segundo para respeitar o limite do EmailJS. Chamadas simultâneas são serializadas pelo banco de dados.
