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
| Banco de dados | **MySQL 8** ou **MariaDB 10.6+**, acesso com `mysql2`             |
| Autenticação   | **JWT** (`jsonwebtoken`) e senha com hash **bcrypt** (`bcryptjs`) |
| Configuração   | Variáveis de ambiente no arquivo `.env` (`dotenv`)                |
| Documentação   | Contrato da API em `openapi.yaml` e testes manuais em `api.http`  |

## Funcionalidades

- **Login e logout** de voluntários com e-mail e senha. O token JWT vale 8 horas, e o sistema volta ao login quando o token expira ou é alterado.
- **Painel** com o total de doadores, de doações e de materiais recebidos, a categoria mais doada, as últimas doações e um gráfico de materiais por categoria.
- **Doadores (CRUD completo):** listar, buscar, cadastrar, editar e excluir. O sistema impede e-mail repetido e a exclusão de quem já tem doações.
- **Registrar doação** com um ou mais materiais do catálogo, agrupados por categoria. A gravação é feita em transação: ou a doação entra inteira, ou nada é gravado.
- **Listagem de doações** com doador, data, materiais, quantidades e observação.
- **Validação** no navegador e de novo na API, com mensagens claras de sucesso e de erro.
- **Proteção das rotas:** sem token válido, a API responde `401` a qualquer rota que não seja `/api/health` ou `/api/auth/login`.
- **Segurança:** consultas parametrizadas (contra SQL injection), dados exibidos como texto (contra XSS) e senha guardada só como hash bcrypt.
- **Interface responsiva:** menu lateral no computador e barra inferior no celular. Inclui estados de carregamento e de lista vazia.
- **Indicador de saúde** no rodapé ("Status da API: ok · banco: ok"), herdado da Atividade 1.

## Pré-requisitos

1. **Node.js 22.18 ou mais recente** (recomendado: versão LTS em <https://nodejs.org>). Para conferir, rode `node -v`.
2. **MySQL 8** ou **MariaDB 10.6+** rodando no computador. Qualquer uma destas opções serve:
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

> **Atenção:** o `schema.sql` recria o banco do zero. Rodar de novo apaga o que foi cadastrado e volta aos dados de demonstração.

**Alternativa manual:** abra `database/schema.sql` e depois `database/seed.sql`, nessa ordem, no phpMyAdmin (XAMPP → **Admin** → aba **Importar**), no MySQL Workbench, no HeidiSQL ou no DBeaver. No cliente de linha de comando (`mysql -u root -p`), use:

```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```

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

A tela de login tem o botão **Preencher automaticamente** com esses dados. É uma conta fictícia, criada para avaliação. O banco guarda apenas o hash bcrypt da senha. Para trocar a senha, gere um novo hash com `node server/gerar-hash.js NOVA_SENHA` e substitua o valor de `senha_hash` em `database/seed.sql`.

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
| GET, POST        | `/api/doadores`     | sim    | Lista e cadastra doadores                    |
| GET, PUT, DELETE | `/api/doadores/:id` | sim    | Busca, edita e exclui um doador              |
| GET              | `/api/itens`        | sim    | Catálogo de materiais por categoria          |
| GET, POST        | `/api/doacoes`      | sim    | Lista doações e registra doação com itens    |

As rotas protegidas exigem o cabeçalho `Authorization: Bearer <token>`. Os erros seguem o formato `{ "erro": "mensagem" }`, com os códigos `400` (dados inválidos), `401` (sem token ou token inválido), `404` (não encontrado), `409` (conflito: e-mail repetido ou doador com doações) e `500` (erro interno).

O contrato completo está em [`openapi.yaml`](openapi.yaml), que pode ser aberto no Swagger Editor. Os testes manuais estão em [`api.http`](api.http) (extensão **REST Client** do VS Code).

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

| Comando         | O que faz                                              |
| --------------- | ------------------------------------------------------ |
| `npm run banco` | Recria o banco e carrega os dados de demonstração      |
| `npm run api`   | Inicia a API (reinicia sozinha ao salvar arquivos)     |
| `npm run dev`   | Inicia o frontend com Vite+                            |
| `npm run check` | Confere formatação e lint (`vp check`)                 |
| `npm run build` | Gera a versão de produção do frontend na pasta `dist/` |

## Estrutura

```
database/          schema.sql (cria o banco) e seed.sql (dados de demonstração)
server/            API Express
  index.js         rotas públicas, middleware de autenticação e tratamento de erros
  db.js            conexão (pool) com o MySQL
  auth.js          POST /api/auth/login e middleware que exige o token
  validacao.js     regras de validação dos dados recebidos
  routes/          doadores.js, itens.js, doacoes.js
  criar-banco.js   script do "npm run banco"
  gerar-hash.js    gera hash bcrypt para senhas do seed
src/               frontend
  main.js          login ou sistema, menu e navegação pelo endereço depois do #
  api.js           todas as chamadas à API, com o token no cabeçalho
  ui.js            funções de apoio (elementos, mensagens, datas, confirmação)
  icones.js        ícones SVG e a marca do Instituto
  pages/           login.js, painel.js, doadores.js, doacoes.js
  style.css        estilos mobile-first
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
| Login sempre recusado                              | Rode `npm run banco` de novo para recriar o usuário de demonstração               |
| A porta 3000 ou a 5173 já está em uso              | Feche o outro programa ou troque `PORT` no `.env` (e o proxy em `vite.config.ts`) |
