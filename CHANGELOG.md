# Histórico de versões

## 2.1.1 (10/12/2026): conformidade com os materiais das aulas

Correções para seguir à risca os materiais do PIE II. Nenhuma funcionalidade nova.

- **Status da API com data e hora na página inicial (Atividade 1).** A tela de entrada, que é a primeira página em `http://localhost:5173`, volta a mostrar `Status da API: ok (data e hora)`, como na versão entregue na Atividade 1. O rodapé do sistema também passou a mostrar a data e a hora.
- **Código 500 com o banco fora do ar (Aula 2).** A versão 2.1.0 respondia `503`; a tabela de códigos da Aula 2 e o código de referência usam `500`. A mensagem "Banco de dados indisponível" foi mantida.
- **Documentação acadêmica.** Nova pasta `docs/academico/` com a matriz de conformidade e as capturas de comprovação, incluindo o teste 2 da Aula 4 (`POST /api/doadores` sem token → `401`).

## 2.1.0 (04/12/2026): auditoria final

Revisão de estabilidade, integridade dos dados, segurança e acessibilidade. Nenhuma funcionalidade foi removida e a stack é a mesma.

### Correções de integridade dos dados

- **Identificador malformado alterava outro doador.** No MySQL em modo não estrito (padrão do XAMPP), `PUT /api/doadores/1abc` era convertido para o doador 1 e apagava o e-mail e o telefone dele. A API agora recusa identificadores que não sejam números inteiros positivos (`400`) e cada conexão usa o modo estrito do MySQL.
- **Quantidade enorme era cortada em silêncio.** No modo não estrito, `99999999999` era gravado como `2147483647`. Agora há limite de 1 a 100.000 por material e o banco recusa valores fora da faixa.
- Datas futuras e anteriores a 2000 eram aceitas pela API. Agora respondem `400`.
- Tipos inesperados (observação como objeto, telefone como objeto, listas no login) geravam erro `500` ou gravavam `[object Object]`. Agora respondem `400`.
- E-mail com espaços antes ou depois era recusado; agora os espaços são removidos antes da validação.
- Campos não previstos nos itens da doação são ignorados.

### Proteção contra perda de dados

- Fechar o formulário de doador com alterações (Esc, clique fora, X ou Cancelar) pede confirmação.
- Sair do registro de doação já preenchido (menu, botão voltar ou fechar a aba) pede confirmação.
- `npm run banco` não apaga mais um banco existente sem confirmação. O novo `npm run banco:recriar` recria sem perguntar.

### Estabilidade e experiência de uso

- Notificações de uma tela não aparecem mais na tela seguinte; avisos de erro ficam visíveis por mais tempo, pausam ao passar o mouse ou focar e não se repetem.
- O aviso redundante ao registrar uma doação foi removido (a janela de confirmação já informa).
- Sair em uma aba encerra a sessão nas outras; entrar ou mudar o tema também é sincronizado.
- Falhas ao carregar dados mostram o motivo e o botão **Tentar novamente**.
- Com o banco desligado, a API responde com a mensagem "Banco de dados indisponível" (antes: "Erro interno" genérico).
- A verificação de status no rodapé não roda com a aba em segundo plano.
- O painel explica que os totais somam unidades diferentes (uma caixa conta como 1).

### Desempenho

- A tela Doações mostra 20 doações por página e a busca espera o usuário parar de digitar. Com 15.000 doações de teste, o tempo para exibir a lista caiu de 3,9 s para 0,9 s, e a busca, que travava a página por mais de 2 minutos, passou a levar 80 ms. O CSV continua exportando todas as doações filtradas.

### Segurança

- Limite de tentativas de login também por IP (50 falhas com e-mails diferentes) e limpeza automática dos registros vencidos na memória.
- O login confere os tipos de e-mail e senha antes de comparar com o banco.

### Layout e acessibilidade

- Nenhuma tela tem rolagem horizontal de 320 px a 1920 px, nem com zoom de 125%, 150% ou 200%.
- As abas de Configurações aparecem no celular (antes ficavam escondidas).

### Testes

- Unitários: de 6 para 14. Integração da API: de 15 para 20. Ponta a ponta: de 30 para 39 verificações.
- Testes da API executados com o MySQL nos modos estrito e não estrito.

## 2.0.0

Painel com indicadores, doadores com filtros e detalhes, registro de doação com resumo, histórico de doações com CSV, configurações, tema escuro e páginas institucionais.

## 1.0.0

Entrega obrigatória do PIE II: login, CRUD de doadores, registro e listagem de doações.
