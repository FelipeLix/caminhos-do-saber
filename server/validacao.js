// Cada função devolve a mensagem do primeiro erro encontrado, ou null se estiver tudo certo.

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;

// Confere o formato AAAA-MM-DD e se a data existe no calendário (recusa 2026-02-30)
function dataValida(texto) {
  if (typeof texto !== "string" || !FORMATO_DATA.test(texto)) return false;
  const data = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === texto;
}

export function validarDoador(dados = {}) {
  const { nome, email, telefone } = dados;
  if (typeof nome !== "string" || nome.trim() === "") return "Nome é obrigatório";
  if (nome.length > 150) return "Nome deve ter no máximo 150 caracteres";
  if (email && (typeof email !== "string" || !FORMATO_EMAIL.test(email))) return "E-mail inválido";
  if (email && email.length > 100) return "E-mail deve ter no máximo 100 caracteres";
  if (telefone && String(telefone).length > 20) return "Telefone deve ter no máximo 20 caracteres";
  return null;
}

export function validarDoacao(dados = {}) {
  const { id_doador, data_doacao, observacao, itens } = dados;
  if (!Number.isInteger(id_doador)) return "Selecione o doador";
  if (!dataValida(data_doacao)) return "Data inválida (use AAAA-MM-DD)";
  if (observacao && String(observacao).length > 255) {
    return "Observação deve ter no máximo 255 caracteres";
  }
  if (!Array.isArray(itens) || itens.length === 0) return "Informe pelo menos um item";
  for (const item of itens) {
    if (!Number.isInteger(item?.id_item)) return "Selecione o material de cada linha";
    if (!Number.isInteger(item.quantidade) || item.quantidade < 1) {
      return "A quantidade de cada item deve ser um número inteiro maior que zero";
    }
  }
  const ids = itens.map((item) => item.id_item);
  if (new Set(ids).size !== ids.length) return "O mesmo material aparece mais de uma vez";
  return null;
}

export function validarLogin(dados = {}) {
  if (!dados.email || !dados.senha) return "Informe e-mail e senha";
  return null;
}
