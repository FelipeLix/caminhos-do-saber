# Instituto Caminhos do Saber

Sistema de gestão de doações de materiais educativos do **Instituto Caminhos do Saber**, desenvolvido no **Projeto Integrador Extensionista II** do curso de Análise e Desenvolvimento de Sistemas.

**Aluno:** Felipe Domingues Rodrigues

## Sobre o Instituto

O Instituto Caminhos do Saber é uma ONG (fictícia, inspirada no trabalho do Instituto Ayrton Senna) dedicada à educação de crianças e jovens. O Instituto recebe doações de pessoas e empresas: cadernos, livros, equipamentos de tecnologia e materiais de arte e esporte, que são repassados às crianças e jovens atendidos.

## Objetivo do projeto

Substituir as planilhas e anotações em papel por um sistema web simples, em que os voluntários:

- mantêm o cadastro de quem doa;
- registram cada doação recebida, com os materiais e as quantidades;
- consultam o histórico de doações e um painel com os números gerais;
- acessam tudo com login, para proteger os dados pessoais dos doadores (LGPD).

## Tecnologias

| Camada         | Tecnologia                                                        |
| -------------- | ----------------------------------------------------------------- |
| Frontend       | HTML, CSS e JavaScript puro, com **Vite+** (`vp dev`, `vp build`) |
| Backend (API)  | **Node.js** com **Express 5**, API REST em JSON                   |
| Banco de dados | **MariaDB** ou **MySQL 8** (ver Pré-requisitos), via `mysql2`     |
| Autenticação   | **JWT** (`jsonwebtoken`) e senha com hash **bcrypt** (`bcryptjs`) |
| Configuração   | Variáveis de ambiente no arquivo `.env` (`dotenv`)                |
| Documentação   | Contrato da API em `openapi.yaml` e testes manuais em `api.http`  |
| Testes         | `node:test` (unitários e integração) e Playwright (ponta a ponta) |

## Funcionalidades

Requisitos obrigatórios do PIE II:

- **Login e logout** de voluntários com e-mail e senha. O token JWT vale 8 horas; quando ele expira, o sistema volta ao login com um aviso e, depois de entrar de novo, retorna à página em que a pessoa estava.
- **Doadores (CRUD completo):** listar, buscar, cadastrar, editar e excluir. O sistema impede e-mail repetido (`409`) e a exclusão de quem já tem doações.
- **Registrar doação** com um ou mais materiais do catálogo. A gravação é feita em transação: ou a doação entra inteira, ou nada é gravado.
- **Listagem de doações** com doador, data, materiais, quantidades e observação.
- **Validação** no navegador e de novo na API, com mensagens claras de sucesso e de erro.
- **Proteção das rotas:** sem token válido, a API responde `401` a qualquer rota que não seja `/api/health` ou `/api/auth/login`.

Recursos complementares (versões 2.0 e 2.1):

- **Painel** com indicadores calculados dos registros reais (doadores, doações, materiais, categoria mais doada), evolução dos últimos 6 meses (materiais ou doações), resumo do mês comparado ao anterior, últimas doações, materiais por categoria e principais doadores. Os gráficos têm a opção "Ver dados em tabela".
- **Doadores:** tabela com busca, filtros (com/sem doações, sem e-mail), ordenação, paginação, menu de ações por linha, formulário em painel lateral e detalhes com o histórico de doações de cada doador.
- **Registro de doação:** resumo ao vivo, bloqueio de material repetido na mesma doação e confirmação com atalhos para "Registrar outra" ou "Ver doação".
- **Doações:** busca, filtro por período (inclusive datas personalizadas) e categoria, ordenação, visualização em lista ou cartões com 20 doações por página, detalhes de cada doação e **exportação CSV** de todas as doações filtradas (abre no Excel).
- **Configurações:** perfil (somente leitura), preferências (tema claro, escuro ou automático; menu recolhido; visualização padrão), dados da sessão e privacidade (o que fica guardado no navegador e como apagar).
- **Páginas institucionais:** Sobre o Instituto, Central de ajuda (perguntas frequentes com busca), Termos de uso, Política de privacidade e Cookies e armazenamento. Abrem com ou sem login.
- **Proteção contra perda de dados (2.1):** o sistema pede confirmação antes de fechar um formulário alterado, sair do registro de doação preenchido ou fechar a aba; botões de envio não duplicam registros com duplo clique.
- **Várias abas (2.1):** sair, entrar ou mudar o tema em uma aba vale para as outras.
- **Interface:** menu lateral agrupado e recolhível (gaveta no celular), trilha de navegação, rodapé com versão, links legais e status da API e do banco; responsiva de 320 px a telas largas e com zoom de até 200%; navegação por teclado, foco visível, textos alternativos e respeito a "reduzir movimento".

## Documentação acadêmica

As comprovações dos requisitos do PIE II (Atividade 1, Atividade 2 e Relatório Final), com a matriz de conformidade, capturas e saídas dos testes, estão em [`docs/academico/`](docs/academico/README.md).

## Pré-requisitos

1. **Node.js 22.18 ou mais recente** (recomendado: versão LTS em <https://nodejs.org>). Para conferir, rode `node -v`.
2. **MariaDB** ou **MySQL 8** rodando no computador. Compatibilidade do MariaDB:
   - **MariaDB 10.11:** é o ambiente em que todos os testes foram efetivamente executados.
   - **MariaDB 10.4** (incluído no XAMPP 8.x): a compatibilidade foi avaliada por análise do código (o projeto não usa recursos posteriores à 10.4), mas **ainda não foi validada por execução no Windows**.
   - **MySQL 8** continua como alternativa documentada.

   Qualquer uma destas opções serve para instalar:
   - **XAMPP** (<https://www.apachefriends.org>): abra o XAMPP Control Panel e clique em **Start** na linha **MySQL**. O usuário é `root` e, por padrão, não tem senha.
   - **MySQL Community Server** (<https://dev.mysql.com/downloads/>), com a senha de `root` definida na instalação.

3. **Git**, para clonar o repositório (ou baixe o ZIP pelo botão **Code → Download ZIP** no GitHub).

## Como rodar

### 1. Baixar o projeto e instalar as dependências

```bash
git clone https://github.com/FelipeLix/caminhos-do-saber.git
cd caminhos-do-saber
npm install
```

### 2. Configurar as variáveis de ambiente

Copie o modelo `.env.example` para `.env`:

```bash
# Windows (PowerShell)
Copy-Item .env.example .env

# Linux ou macOS
cp .env.example .env
```

Abra o `.env` em um editor de texto e ajuste:

- `DB_PASSWORD`: a senha do `root` do seu MySQL. **No XAMPP, deixe vazio:** `DB_PASSWORD=`
- `JWT_SECRET`: troque por um texto longo e aleatório. Para gerar um:

  ```bash
  node -e "console.log(crypto.randomBytes(32).toString('hex'))"
  ```

### 3. Criar o banco de dados com os dados de demonstração

Com o MySQL ligado, rode:

```bash
npm run banco
```

O comando executa `database/schema.sql` e depois `database/seed.sql`, e termina com a mensagem `Banco caminhos_do_saber pronto: 6 doadores e 5 doações de demonstração.`

> **Atenção:** o `schema.sql` recria o banco do zero. Se o banco `caminhos_do_saber` já existir, `npm run banco` **não apaga nada sozinho**: ele pede para digitar `sim` (ou, fora de um terminal interativo, para sem alterar nada). Para recriar sem pergunta, use `npm run banco:recriar`, que apaga o que foi cadastrado e volta aos dados de demonstração.

**Alternativa manual:** abra `database/schema.sql` e depois `database/seed.sql`, nessa ordem, no phpMyAdmin (XAMPP → **Admin** → aba **Importar**), no MySQL Workbench, no HeidiSQL ou no DBeaver. No cliente de linha de comando (`mysql -u root -p`), use:

```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```

O `schema.sql` pode ser executado quantas vezes for preciso: ele começa com `DROP DATABASE IF EXISTS` e recria o banco do zero, sem erros na segunda execução. A pergunta de confirmação existe só no `npm run banco`, para ninguém apagar dados por engano.

### 4. Iniciar a API e o frontend (dois terminais)

Terminal 1, a API em <http://localhost:3000>:

```bash
npm run api
```

Terminal 2, o frontend em <http://localhost:5173>:

```bash
npm run dev
```

> Quem tem o Vite+ instalado globalmente também pode usar `vp install`, `vp run api` e `vp dev`.

### 5. Acessar

Abra **<http://localhost:5173>** e entre com o usuário de demonstração.

## Usuário de demonstração

| E-mail                           | Senha         |
| -------------------------------- | ------------- |
| `voluntario@caminhosdosaber.org` | `caminhos123` |

A tela de login tem o botão **Preencher automaticamente** com esses dados. É uma conta fictícia, criada apenas como **recurso acadêmico** para a avaliação: não deve ser usada em uma eventual implantação de produção. O banco guarda apenas o hash bcrypt da senha. Para trocar a senha, gere um novo hash com `node server/gerar-hash.js NOVA_SENHA` e substitua o valor de `senha_hash` em `database/seed.sql`.

## Variáveis de ambiente

| Variável                 | Para que serve                                          | Padrão              |
| ------------------------ | ------------------------------------------------------- | ------------------- |
| `PORT`                   | Porta da API                                            | `3000`              |
| `DB_HOST`, `DB_PORT`     | Endereço do banco (use `127.0.0.1` em vez de localhost) | `127.0.0.1`, `3306` |
| `DB_USER`, `DB_PASSWORD` | Usuário e senha do MySQL                                | `root`              |
| `DB_NAME`                | Nome do banco                                           | `caminhos_do_saber` |
| `JWT_SECRET`             | Segredo que assina os tokens de login (obrigatório)     | sem padrão          |
| `JWT_EXPIRES_IN`         | Validade do token                                       | `8h`                |

O arquivo `.env` não vai para o GitHub (está no `.gitignore`). Só o modelo `.env.example` é publicado.

## Rotas da API

| Método           | Rota                | Token? | Descrição                                    |
| ---------------- | ------------------- | ------ | -------------------------------------------- |
| GET              | `/api/health`       | não    | Status da API e da conexão com o banco       |
| POST             | `/api/auth/login`   | não    | Confere e-mail e senha e devolve o token JWT |
| GET              | `/api/auth/perfil`  | sim    | Dados do voluntário e datas da sessão        |
| GET, POST        | `/api/doadores`     | sim    | Lista e cadastra doadores                    |
| GET, PUT, DELETE | `/api/doadores/:id` | sim    | Busca, edita e exclui um doador              |
| GET              | `/api/itens`        | sim    | Catálogo de materiais por categoria          |
| GET, POST        | `/api/doacoes`      | sim    | Lista doações e registra doação com itens    |

As rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`. Os erros seguem o formato `{ "erro": "mensagem" }`, com os códigos `400` (dados inválidos ou JSON malformado), `401` (sem token ou token inválido), `404` (não encontrado), `409` (conflito: e-mail repetido ou doador com doações), `413` (corpo maior que 20 KB), `429` (muitas tentativas de login), `500` (erro interno ou banco de dados indisponível, com a mensagem "Banco de dados indisponível").

Limites aceitos pela API: identificadores numéricos positivos (`/api/doadores/1abc` responde `400`), até 50 materiais por doação, quantidade de 1 a 100.000 por material e data da doação entre 01/01/2000 e o dia de hoje (sem datas futuras). Campos não previstos no corpo da requisição são ignorados.

O contrato completo está em [`openapi.yaml`](openapi.yaml), que pode ser aberto no Swagger Editor. Os testes manuais estão em [`api.http`](api.http) (extensão **REST Client** do VS Code).

## Segurança

- Senhas guardadas apenas como hash **bcrypt**; o login responde a mesma mensagem para e-mail inexistente e senha errada.
- Token **JWT HS256** com algoritmo fixado na verificação e validade de 8 horas. A API não inicia sem `JWT_SECRET` e avisa se ele tiver menos de 32 caracteres.
- **Limite de tentativas:** 5 falhas de login para o mesmo e-mail e IP, ou 50 falhas de um mesmo IP com e-mails diferentes, bloqueiam novas tentativas por 15 minutos (`429`). O controle fica na memória da API, com registros vencidos removidos automaticamente.
- **Validação de tipos e limites:** a API recusa textos no lugar de números, listas no lugar de textos, identificadores malformados e valores fora dos limites antes de chegar ao banco.
- **Modo estrito do MySQL:** cada conexão usa `STRICT_TRANS_TABLES`. Assim, mesmo no XAMPP (que vem em modo não estrito), o banco recusa valores inválidos em vez de cortá-los ou convertê-los em silêncio.
- Consultas **parametrizadas** (contra SQL injection) e transação no registro de doações.
- Cabeçalhos de segurança em todas as respostas (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`), sem `X-Powered-By`, e corpo JSON limitado a 20 KB.
- No frontend: **Content Security Policy** sem scripts de terceiros, dados exibidos como texto (contra XSS), exportação CSV protegida contra fórmulas maliciosas e nenhum rastreador, cookie ou serviço externo.
- O sistema não coleta CPF nem endereço: só nome, e-mail e telefone opcionais dos doadores.

## Limitações conhecidas

- É um **protótipo acadêmico**: roda localmente, por HTTP, sem HTTPS, sem backup automático e sem servidor na internet.
- Há um único perfil de acesso (voluntário). Não existem cadastro de voluntários, troca de senha nem recuperação de senha pela interface.
- O token fica no `localStorage` do navegador. Em uma implantação real, o recomendado seria cookie `HttpOnly` com proteção CSRF.
- O bloqueio de tentativas de login fica na memória e é zerado quando a API reinicia. Vários computadores atrás do mesmo IP (uma mesma rede) somam falhas no limite por IP.
- Os totais de materiais somam quantidades de unidades diferentes (unidade, kit, caixa, exemplar): uma caixa conta como 1. Eles indicam volume de registros, não contagem física de peças.
- O campo de data usa o seletor nativo do navegador, que segue o idioma do navegador (em um navegador em inglês, aparece no formato mês/dia/ano). O valor gravado é sempre o mesmo.
- Não há edição nem exclusão de doações pela interface: correções exigem acesso ao banco.
- O projeto foi testado em Linux (Node.js 22, MariaDB 10.11 nos modos estrito e não estrito, Chrome). Os passos para Windows com XAMPP estão descritos, mas **não foram testados em um computador Windows**. A compatibilidade com o MariaDB 10.4 do XAMPP 8.x foi avaliada por análise do código, ainda sem validação por execução.
- O Instituto é **conceitual** e todos os dados são fictícios. Os documentos legais descrevem o funcionamento do protótipo e não substituem uma análise jurídica; o projeto não declara conformidade integral com a LGPD.
- **A conta de demonstração é apenas um recurso acadêmico.** Em uma implantação de produção, ela deve ser removida e substituída por contas reais com senhas fortes, e o `JWT_SECRET` deve ser trocado.

## Banco de dados

Seis tabelas, criadas por `database/schema.sql`:

| Tabela        | Conteúdo                                                         |
| ------------- | ---------------------------------------------------------------- |
| `usuario`     | Voluntários com acesso ao sistema (e-mail único, hash da senha)  |
| `doador`      | Pessoas e empresas que doam (e-mail único e opcional)            |
| `categoria`   | Material escolar, Livros, Tecnologia, Arte e esporte             |
| `item`        | Catálogo de materiais aceitos, cada um com categoria e unidade   |
| `doacao`      | Cada doação recebida: doador, data e observação                  |
| `doacao_item` | Materiais de cada doação e quantidades (N:N entre doação e item) |

### Backup

```bash
mysqldump -u root -p caminhos_do_saber > backup.sql
```

Para restaurar: `mysql -u root -p caminhos_do_saber < backup.sql` (no PowerShell: `Get-Content backup.sql | mysql -u root -p caminhos_do_saber`). No XAMPP, os programas ficam em `C:\xampp\mysql\bin`. Arquivos `backup*.sql` não vão para o Git, porque contêm dados pessoais.

## Comandos úteis

| Comando                 | O que faz                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `npm run banco`         | Cria o banco com os dados de demonstração (pergunta antes de recriar um banco existente) |
| `npm run banco:recriar` | Recria o banco sem perguntar (apaga o que foi cadastrado)                                |
| `npm run api`           | Inicia a API (reinicia sozinha ao salvar arquivos)                                       |
| `npm run dev`           | Inicia o frontend com Vite+                                                              |
| `npm test`              | Testes unitários das regras de validação (sem banco)                                     |
| `npm run test:api`      | Testes de integração da API (exigem banco e API rodando)                                 |
| `npm run check`         | Confere formatação, lint e tipos (`vp check`)                                            |
| `npm run build`         | Gera a versão de produção do frontend na pasta `dist/`                                   |

## Testes

1. **Unitários** (`npm test`): 14 testes das regras de validação (doadores, doações, limites, datas no fuso local, tipos inesperados) e do limite de tentativas de login. Não precisam de banco.
2. **Integração da API** (`npm run test:api`): 20 testes com a API e o banco rodando, incluindo o roteiro da Aula 4 (login, `401` sem token, CRUD, `409`, doação com itens, transação desfeita em caso de erro, perfil, cabeçalhos de segurança, `413`/`400` e bloqueio `429`) e as regressões da versão 2.1 (identificador malformado, limites, campos inesperados, acentos e datas). Eles registram uma doação de teste: rode `npm run banco:recriar` depois.
3. **Ponta a ponta** (opcional, `tests/e2e.py`): 40 verificações no navegador com Playwright (login, sessão expirada, CRUD de doadores, registro de doação, filtros, paginação, CSV, preferências, várias abas, confirmação antes de perder dados, fuso horário, falha de rede, 320 px e zoom de 200%). Requer Python e `pip install playwright` seguido de `playwright install chromium`; com API e frontend rodando e o banco recém-criado, execute `python tests/e2e.py` e depois `npm run banco:recriar`.

## Estrutura

```
database/          schema.sql (cria o banco) e seed.sql (dados de demonstração)
server/            API Express
  index.js         rotas públicas, cabeçalhos, autenticação e tratamento de erros
  auth.js          login, perfil e middleware que exige o token
  seguranca.js     cabeçalhos de segurança e limite de tentativas de login
  db.js            conexão (pool) com o MySQL
  validacao.js     regras de validação dos dados recebidos
  routes/          doadores.js, itens.js, doacoes.js
  criar-banco.js   script do "npm run banco" e "npm run banco:recriar"
  gerar-hash.js    gera hash bcrypt para senhas do seed
src/               frontend
  main.js          rotas (endereço depois do #), proteção das páginas e sessão
  layout.js        menu lateral, topo com trilha, rodapé e layout das páginas públicas
  api.js           chamadas à API, token e controle da sessão
  ui.js            componentes (botões, campos, janelas, painéis, menus, avisos)
  dados.js         cálculos dos indicadores a partir dos registros
  graficos.js      gráficos acessíveis em SVG, com tabela de dados
  preferencias.js  tema, menu recolhido e visualização padrão
  icones.js        ícones SVG e a marca do Instituto
  config.js        versão e datas dos documentos
  pages/           login, painel, doadores, nova-doacao, doacoes, configuracoes,
                   sobre, ajuda, legais e conteudo-legal (textos dos documentos)
  estilos/         tokens.css, base.css, componentes.css, layout.css, paginas.css
public/            favicon.svg e tema.js (aplica o tema antes da página aparecer)
tests/             validacao.test.js, api.test.js e e2e.py
CHANGELOG.md       mudanças de cada versão
openapi.yaml       contrato da API
api.http           testes manuais da API
```

## Problemas comuns

| Sintoma                                            | Solução                                                                           |
| -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `npm` não é reconhecido                            | Instale o Node.js e **feche e abra o terminal de novo**                           |
| PowerShell: "execução de scripts foi desabilitada" | Rode `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned -Force` e tente de novo |
| `npm run banco`: "Access denied for user 'root'"   | Ajuste `DB_PASSWORD` no `.env` (no XAMPP, deixe vazio)                            |
| `npm run banco`: "connect ECONNREFUSED"            | O MySQL está desligado: no XAMPP, clique em **Start** na linha MySQL              |
| A API não inicia: "Defina JWT_SECRET"              | Preencha `JWT_SECRET` no `.env`                                                   |
| A página mostra "Status da API: fora do ar"        | O terminal da API (`npm run api`) não está rodando                                |
| Login sempre recusado                              | Rode `npm run banco:recriar` para recriar o usuário de demonstração               |
| "Banco de dados indisponível"                      | O MySQL foi desligado: ligue-o de novo (a API reconecta sozinha)                  |
| `npm run banco`: "Nada foi alterado"               | O banco já existe; use `npm run banco:recriar` se quiser mesmo recriá-lo          |
| A porta 3000 ou a 5173 já está em uso              | Feche o outro programa ou troque `PORT` no `.env` (e o proxy em `vite.config.ts`) |
| Login: "Muitas tentativas"                         | Aguarde 15 minutos ou reinicie a API (`Ctrl+C` e `npm run api`)                   |
