# Paraná Log Express

![Validação automatizada](https://github.com/Leandrodev7/Parana-Log-Express/actions/workflows/validacao.yml/badge.svg)

Ferramenta web local para estimar custos de frete e organizar registros de entregas.

## Funcionalidades

- Estima combustível, pedágios e outras despesas.
- Calcula custo total, lucro estimado e margem.
- Permite salvar, consultar e cancelar registros no navegador.
- Exporta e importa backups JSON com validação de estrutura e limite de tamanho.
- Não possui conta, autenticação, backend ou sincronização entre dispositivos.
- A geração de PIX foi desativada. A versão anterior expunha dados do recebedor no JavaScript público e encaminhava o payload para um serviço externo de QR Code. Uma integração futura exige backend e proteção de credenciais.

## Privacidade e limites

- Os registros são armazenados no `localStorage` do navegador utilizado.
- Qualquer pessoa com acesso ao mesmo perfil do navegador pode consultar esses registros.
- Limpar os dados do navegador pode apagar o histórico. Exporte backups e guarde-os em local seguro.
- Não insira dados pessoais, bancários ou confidenciais de clientes.
- Os resultados são estimativas e dependem da precisão dos valores informados. Não incluem automaticamente manutenção, pneus, depreciação, seguro, tributos ou outros custos não preenchidos.
- Não é um sistema multiusuário nem substitui software de gestão ou contabilidade.

## Como usar

Abra `index.html` em um navegador moderno. Preencha os dados e selecione **Calcular entrega**. Para registrar o cálculo no navegador atual, selecione **Salvar entrega**. Use os controles do histórico para exportar ou importar um backup.

## Tecnologias

- HTML, CSS e JavaScript sem dependências de runtime.
- `core.js` concentra as regras de cálculo e validação, com testes automatizados em `tests/core.test.js`.
- Execute `node --test tests/core.test.js` com Node.js 22 ou compatível para rodar os testes.
- `localStorage` para persistência local.
- Sem integração de pagamento e sem envio de dados a um serviço de QR Code.

## Links

- **Aplicação publicada:** https://parana-log-express.leandromassuquetto.workers.dev/
- **Repositório:** https://github.com/Leandrodev7/Parana-Log-Express
