// Testes de integração da API: exigem o banco criado (npm run banco) e a API rodando (npm run api).
// Rode com: npm run test:api
// Atenção: estes testes registram uma doação de teste no banco.
// Para voltar aos dados de demonstração originais, rode npm run banco depois.
import { before, test } from "node:test";
import assert from "node:assert/strict";

const API = process.env.API_URL || "http://localhost:3000/api";
const DEMO = { email: "voluntario@caminhosdosaber.org", senha: "caminhos123" };
let token;

async function chamar(metodo, caminho, { corpo, token: t } = {}) {
  const headers = {};
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  if (t) headers.Authorization = `Bearer ${t}`;
  const resposta = await fetch(API + caminho, {
    method: metodo,
    headers,
    body:
      corpo === undefined ? undefined : typeof corpo === "string" ? corpo : JSON.stringify(corpo),
  });
  const dados = resposta.status === 204 ? null : await resposta.json().catch(() => null);
  return { status: resposta.status, dados, headers: resposta.headers };
}

before(async () => {
  const r = await chamar("POST", "/auth/login", { corpo: DEMO }).catch(() => null);
  if (!r) throw new Error(`API fora do ar em ${API}. Rode npm run api antes dos testes.`);
  if (r.status !== 200)
    throw new Error(`Login de demonstração falhou (${r.status}). Rode npm run banco.`);
  token = r.dados.token;
});

// Roteiro de testes da Aula 4
test("1. GET /health responde 200 com banco ok", async () => {
  const r = await chamar("GET", "/health");
  assert.equal(r.status, 200);
  assert.equal(r.dados.banco, "ok");
});

test("2. POST /doadores sem token responde 401", async () => {
  const r = await chamar("POST", "/doadores", { corpo: { nome: "Sem token" } });
  assert.equal(r.status, 401);
  assert.equal(r.dados.erro, "Token ausente");
});

test("3 e 4. senha errada e e-mail inexistente: 401 com a mesma mensagem", async () => {
  const a = await chamar("POST", "/auth/login", { corpo: { ...DEMO, senha: "errada" } });
  const b = await chamar("POST", "/auth/login", {
    corpo: { email: "ninguem@exemplo.com", senha: "x" },
  });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal(a.dados.erro, b.dados.erro);
});

test("5. login sem senha responde 400", async () => {
  const r = await chamar("POST", "/auth/login", { corpo: { email: DEMO.email } });
  assert.equal(r.status, 400);
});

test("6. login correto devolve token JWT", async () => {
  const r = await chamar("POST", "/auth/login", { corpo: DEMO });
  assert.equal(r.status, 200);
  assert.equal(r.dados.token.split(".").length, 3);
});

test("7 a 9. com token lista doadores; token adulterado responde 401", async () => {
  assert.equal((await chamar("GET", "/doadores", { token })).status, 200);
  const r = await chamar("GET", "/doadores", { token: token + "x" });
  assert.equal(r.status, 401);
  assert.equal(r.dados.erro, "Token inválido ou expirado");
});

// CRUD de doadores
test("CRUD completo de doador com validações", async () => {
  const email = `teste.${Date.now()}@exemplo.com`;
  const criado = await chamar("POST", "/doadores", {
    token,
    corpo: { nome: "Doador de Teste", email },
  });
  assert.equal(criado.status, 201);
  const id = criado.dados.id_doador;

  assert.equal((await chamar("GET", `/doadores/${id}`, { token })).dados.nome, "Doador de Teste");
  const editado = await chamar("PUT", `/doadores/${id}`, {
    token,
    corpo: { nome: "Doador Editado", email, telefone: "(11) 90000-0000" },
  });
  assert.equal(editado.status, 200);

  assert.equal(
    (await chamar("POST", "/doadores", { token, corpo: { nome: "X", email } })).status,
    409,
  );
  assert.equal((await chamar("POST", "/doadores", { token, corpo: { nome: " " } })).status, 400);
  assert.equal(
    (await chamar("POST", "/doadores", { token, corpo: { nome: "X", email: "x" } })).status,
    400,
  );

  assert.equal((await chamar("DELETE", `/doadores/${id}`, { token })).status, 204);
  assert.equal((await chamar("DELETE", `/doadores/${id}`, { token })).status, 404);
  assert.equal((await chamar("GET", `/doadores/${id}`, { token })).status, 404);
});

test("doador com doações não pode ser excluído (409)", async () => {
  const r = await chamar("DELETE", "/doadores/1", { token });
  assert.equal(r.status, 409);
  assert.match(r.dados.erro, /doações/);
});

// Doações
test("catálogo de itens traz categoria e unidade", async () => {
  const r = await chamar("GET", "/itens", { token });
  assert.equal(r.status, 200);
  assert.ok(r.dados.length > 0);
  assert.ok(r.dados.every((i) => i.categoria && i.unidade));
});

test("doações inválidas são recusadas sem gravar nada", async () => {
  const antes = (await chamar("GET", "/doacoes", { token })).dados.length;
  const casos = [
    { id_doador: 1, data_doacao: "2026-12-04", itens: [] },
    { id_doador: 1, data_doacao: "2026-02-30", itens: [{ id_item: 1, quantidade: 1 }] },
    { id_doador: 1, data_doacao: "2026-12-04", itens: [{ id_item: 1, quantidade: 0 }] },
    { id_doador: 9999, data_doacao: "2026-12-04", itens: [{ id_item: 1, quantidade: 1 }] },
    // segundo item inexistente: a transação desfaz também o primeiro
    {
      id_doador: 1,
      data_doacao: "2026-12-04",
      itens: [
        { id_item: 1, quantidade: 1 },
        { id_item: 9999, quantidade: 1 },
      ],
    },
  ];
  for (const corpo of casos) {
    assert.equal((await chamar("POST", "/doacoes", { token, corpo })).status, 400);
  }
  assert.equal((await chamar("GET", "/doacoes", { token })).dados.length, antes);
});

test("registra doação com dois itens e ela aparece na listagem", async () => {
  const r = await chamar("POST", "/doacoes", {
    token,
    corpo: {
      id_doador: 1,
      data_doacao: "2026-12-04",
      observacao: "Doação do teste automatizado",
      itens: [
        { id_item: 1, quantidade: 3 },
        { id_item: 5, quantidade: 2 },
      ],
    },
  });
  assert.equal(r.status, 201);
  const lista = (await chamar("GET", "/doacoes", { token })).dados;
  const nova = lista.find((d) => d.id_doacao === r.dados.id_doacao);
  assert.equal(nova.itens.length, 2);
  assert.equal(nova.doador.id_doador, 1);
});

// Recursos adicionados no refinamento
test("GET /auth/perfil devolve dados do voluntário e da sessão", async () => {
  assert.equal((await chamar("GET", "/auth/perfil")).status, 401);
  const r = await chamar("GET", "/auth/perfil", { token });
  assert.equal(r.status, 200);
  assert.equal(r.dados.email, DEMO.email);
  assert.equal(r.dados.senha_hash, undefined);
  assert.ok(new Date(r.dados.sessao.expira_em) > new Date());
});

test("respostas trazem cabeçalhos de segurança e escondem o Express", async () => {
  const r = await chamar("GET", "/health");
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.equal(r.headers.get("x-frame-options"), "DENY");
  assert.equal(r.headers.get("x-powered-by"), null);
});

test("JSON inválido e rota inexistente têm respostas claras", async () => {
  assert.equal((await chamar("POST", "/doadores", { token, corpo: "{nome" })).status, 400);
  assert.equal((await chamar("GET", "/nada", { token })).status, 404);
});

test("login bloqueia após 5 tentativas erradas para o mesmo e-mail (429)", async () => {
  const email = `bloqueio.${Date.now()}@exemplo.com`;
  for (let i = 0; i < 5; i++) {
    assert.equal(
      (await chamar("POST", "/auth/login", { corpo: { email, senha: "x" } })).status,
      401,
    );
  }
  const r = await chamar("POST", "/auth/login", { corpo: { email, senha: "x" } });
  assert.equal(r.status, 429);
  // outro e-mail (o de demonstração) continua funcionando
  assert.equal((await chamar("POST", "/auth/login", { corpo: DEMO })).status, 200);
});
