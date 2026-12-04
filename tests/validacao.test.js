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
