# Paraná Log Express

Aplicação web para calcular custos de frete, acompanhar resultados e organizar entregas.

## Funcionalidades

- Calcula o custo estimado de combustível com base na distância, no consumo do veículo e no preço do diesel.
- Inclui pedágios e outras despesas informadas.
- Apresenta o custo estimado da viagem, o lucro e a margem do frete.
- Registra entregas e permite consultar ou cancelar registros.
- Gera o código PIX e o QR Code a partir do valor informado. A imagem do QR Code é gerada no próprio navegador com uma biblioteca local.
- Exporta o histórico em arquivo JSON e permite restaurá-lo por meio de um backup.

## Como usar

1. Acesse a [aplicação publicada](https://parana-log-express.leandromassuquetto.workers.dev/).
2. Preencha os dados da entrega e os custos da viagem.
3. Selecione **Calcular entrega** para visualizar os valores estimados e gerar os dados do PIX.
4. Se quiser guardar o registro, selecione **Salvar entrega**.

## Histórico e backups

O histórico é armazenado no `localStorage` do navegador. Isso significa que os registros ficam naquele navegador e dispositivo, não são sincronizados automaticamente entre aparelhos e podem ser perdidos se os dados do site forem apagados.

Use **Exportar backup** para salvar uma cópia em JSON. Para restaurar os registros, selecione **Importar backup** e escolha o arquivo. A restauração substitui o histórico atual e exige confirmação.

Guarde os arquivos de backup em um local seguro. A aplicação não mantém uma cópia remota dos registros.

## Tecnologias

- HTML5, CSS3 e JavaScript
- `localStorage` para armazenamento local do histórico
- [Umami Analytics](https://umami.is/) para estatísticas de acesso
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), biblioteca local sob licença MIT, para gerar o QR Code sem enviar os dados da cobrança a um serviço externo
- Cloudflare Workers Static Assets para publicação

## Limites do cálculo

Os resultados são estimativas baseadas nos dados preenchidos. O cálculo considera combustível, pedágios e outras despesas informadas pelo usuário. Despesas que não forem incluídas nesses campos não entram no resultado.

O código PIX e o QR Code são gerados com os dados configurados na aplicação. Antes de confirmar qualquer pagamento, confira no aplicativo do banco o recebedor e o valor apresentados.

## Links

- **Aplicação:** https://parana-log-express.leandromassuquetto.workers.dev/
- **Repositório:** https://github.com/Leandrodev7/Parana-Log-Express

