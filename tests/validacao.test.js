// Testes das regras de validação (não precisam de banco nem da API rodando)
// Rode com: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { validarDoacao, validarDoador, validarLogin } from "../server/validacao.js";

test("doador: nome é obrigatório", () => {
  assert.equal(validarDoador({ nome: "" }), "Nome é obrigatório");
  assert.equal(validarDoador({ nome: "   " }), "Nome é obrigatório");
  assert.equal(validarDoador({}), "Nome é obrigatório");
});

test("doador: e-mail e telefone são opcionais, mas validados", () => {
  assert.equal(validarDoador({ nome: "Ana" }), null);
  assert.equal(validarDoador({ nome: "Ana", email: "ana@exemplo.com" }), null);
  assert.equal(validarDoador({ nome: "Ana", email: "ana" }), "E-mail inválido");
  assert.match(validarDoador({ nome: "Ana", telefone: "1".repeat(21) }), /Telefone/);
  assert.match(validarDoador({ nome: "a".repeat(151) }), /150/);
});

const base = { id_doador: 1, data_doacao: "2026-12-04", itens: [{ id_item: 1, quantidade: 2 }] };

test("doação válida passa", () => {
  assert.equal(validarDoacao(base), null);
});

test("doação: doador e data obrigatórios, data precisa existir", () => {
  assert.equal(validarDoacao({ ...base, id_doador: "1" }), "Selecione o doador");
  assert.match(validarDoacao({ ...base, data_doacao: "04/12/2026" }), /Data inválida/);
  assert.match(validarDoacao({ ...base, data_doacao: "2026-02-30" }), /Data inválida/);
  assert.equal(validarDoacao({ ...base, data_doacao: "2024-02-29" }), null);
});

test("doação: itens obrigatórios, quantidade inteira > 0, sem repetição", () => {
  assert.equal(validarDoacao({ ...base, itens: [] }), "Informe pelo menos um item");
  assert.match(validarDoacao({ ...base, itens: [{ id_item: 1, quantidade: 0 }] }), /quantidade/);
  assert.match(validarDoacao({ ...base, itens: [{ id_item: 1, quantidade: 1.5 }] }), /quantidade/);
  assert.match(
    validarDoacao({
      ...base,
      itens: [
        { id_item: 1, quantidade: 1 },
        { id_item: 1, quantidade: 2 },
      ],
    }),
    /mais de uma vez/,
  );
  assert.match(validarDoacao({ ...base, observacao: "x".repeat(256) }), /255/);
});

test("login: e-mail e senha obrigatórios", () => {
  assert.equal(validarLogin({ email: "a@b.c" }), "Informe e-mail e senha");
  assert.equal(validarLogin({ email: "a@b.c", senha: "x" }), null);
});

// ---------- Regressões da auditoria 2.1 ----------
import { hojeLocal, idValido } from "../server/validacao.js";
import {
  loginBloqueado,
  registrarFalha,
  limparFalhas,
  reiniciarTentativas,
} from "../server/seguranca.js";

const doacaoBase = (extra = {}) => ({
  id_doador: 1,
  data_doacao: "2026-01-10",
  itens: [{ id_item: 1, quantidade: 1 }],
  ...extra,
});

test("ids da URL: só inteiros positivos (bug: '1abc' alterava o doador 1 no XAMPP)", () => {
  assert.equal(idValido("12"), true);
  for (const ruim of ["1abc", "0", "-1", "1.5", "", "99999999999", " 1"]) {
    assert.equal(idValido(ruim), false, ruim);
  }
});

test("doação: quantidade acima do limite é recusada (bug: era truncada no XAMPP)", () => {
  assert.match(
    validarDoacao(doacaoBase({ itens: [{ id_item: 1, quantidade: 99999999999 }] })),
    /no máximo/,
  );
  assert.equal(validarDoacao(doacaoBase({ itens: [{ id_item: 1, quantidade: 100000 }] })), null);
});

test("doação: data futura e anterior a 2000 são recusadas; hoje é aceito", () => {
  assert.match(validarDoacao(doacaoBase({ data_doacao: "2026-05-02" }), "2026-05-01"), /futuro/);
  assert.equal(validarDoacao(doacaoBase({ data_doacao: "2026-05-01" }), "2026-05-01"), null);
  assert.match(validarDoacao(doacaoBase({ data_doacao: "1999-12-31" })), /2000/);
});

test("data de hoje usa o fuso local, não UTC (23h30 em Brasília continua sendo o mesmo dia)", () => {
  // Date(ano, mês, dia, hora) é sempre hora local, em qualquer fuso
  assert.equal(hojeLocal(new Date(2026, 11, 4, 23, 30)), "2026-12-04");
  assert.equal(hojeLocal(new Date(2026, 0, 1, 0, 5)), "2026-01-01");
});

test("tipos inesperados no corpo são recusados (bug: observação objeto gerava erro 500)", () => {
  assert.match(validarDoacao(doacaoBase({ observacao: { x: 1 } })), /Observação/);
  assert.match(validarDoador({ nome: "Ana", telefone: { a: 1 } }), /Telefone/);
  assert.match(validarDoador({ nome: "Ana", email: ["a@b.com"] }), /E-mail/);
  assert.equal(validarLogin({ email: ["a"], senha: ["b"] }), "Informe e-mail e senha");
});

test("e-mail com espaços nas pontas é aceito (o servidor remove os espaços)", () => {
  assert.equal(validarDoador({ nome: "Ana", email: "  ana@exemplo.com " }), null);
});

test("doação com materiais demais é recusada", () => {
  const itens = Array.from({ length: 51 }, (_, i) => ({ id_item: i + 1, quantidade: 1 }));
  assert.match(validarDoacao(doacaoBase({ itens })), /no máximo 50/);
});

test("bloqueio de login: por e-mail+IP não afeta outro IP; limite por IP cobre vários e-mails", () => {
  reiniciarTentativas();
  const req = (ip, email) => ({ ip, body: { email } });
  for (let i = 0; i < 5; i++) registrarFalha(req("10.0.0.1", "vitima@exemplo.com"));
  assert.ok(loginBloqueado(req("10.0.0.1", "vitima@exemplo.com")) > 0);
  // Outro computador não fica bloqueado para o mesmo e-mail (não dá para bloquear a vítima de fora)
  assert.equal(loginBloqueado(req("10.0.0.2", "vitima@exemplo.com")), 0);
  // 50 erros com e-mails diferentes bloqueiam o IP de origem
  for (let i = 0; i < 50; i++) registrarFalha(req("10.0.0.3", `conta${i}@exemplo.com`));
  assert.ok(loginBloqueado(req("10.0.0.3", "outra@exemplo.com")) > 0);
  // Depois de 15 minutos, libera
  assert.equal(loginBloqueado(req("10.0.0.3", "outra@exemplo.com"), Date.now() + 16 * 60000), 0);
  limparFalhas(req("10.0.0.1", "vitima@exemplo.com"));
  assert.equal(loginBloqueado(req("10.0.0.1", "vitima@exemplo.com")), 0);
  reiniciarTentativas();
});
