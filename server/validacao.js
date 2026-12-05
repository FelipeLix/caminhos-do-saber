// Cada função devolve a mensagem do primeiro erro encontrado, ou null se estiver tudo certo.

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;
const FORMATO_ID = /^[1-9]\d{0,9}$/;

export const LIMITES = {
  quantidadeMaxima: 100000, // por material, em uma doação
  materiaisPorDoacao: 50,
  dataMinima: "2000-01-01",
};

// Data de hoje no fuso do computador que roda a API (AAAA-MM-DD)
export function hojeLocal(agora = new Date()) {
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

// Confere o formato AAAA-MM-DD e se a data existe no calendário (recusa 2026-02-30)
function dataValida(texto) {
  if (typeof texto !== "string" || !FORMATO_DATA.test(texto)) return false;
  const data = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().slice(0, 10) === texto;
}

// Identificador numérico da URL: "12" é válido; "12abc", "0" e "-1" não.
// Sem esta checagem, em modo não estrito o MySQL converte "1abc" em 1.
export function idValido(texto) {
  return typeof texto === "string" && FORMATO_ID.test(texto) && Number(texto) <= 2147483647;
}

const textoOpcional = (valor) => valor === undefined || valor === null || typeof valor === "string";

export function validarDoador(dados = {}) {
  const { nome, email, telefone } = dados;
  if (typeof nome !== "string" || nome.trim() === "") return "Nome é obrigatório";
  if (nome.trim().length > 150) return "Nome deve ter no máximo 150 caracteres";
  if (!textoOpcional(email)) return "E-mail inválido";
  const emailLimpo = email?.trim();
  if (emailLimpo && !FORMATO_EMAIL.test(emailLimpo)) return "E-mail inválido";
  if (emailLimpo && emailLimpo.length > 100) return "E-mail deve ter no máximo 100 caracteres";
  if (!textoOpcional(telefone) && typeof telefone !== "number") return "Telefone inválido";
  if (telefone && String(telefone).trim().length > 20) {
    return "Telefone deve ter no máximo 20 caracteres";
  }
  return null;
}

export function validarDoacao(dados = {}, hoje = hojeLocal()) {
  const { id_doador, data_doacao, observacao, itens } = dados;
  if (!Number.isInteger(id_doador) || id_doador < 1) return "Selecione o doador";
  if (!dataValida(data_doacao)) return "Data inválida (use AAAA-MM-DD)";
  if (data_doacao > hoje) return "A data da doação não pode estar no futuro";
  if (data_doacao < LIMITES.dataMinima) return "A data da doação deve ser a partir de 01/01/2000";
  if (!textoOpcional(observacao)) return "Observação inválida";
  if (observacao && observacao.trim().length > 255) {
    return "Observação deve ter no máximo 255 caracteres";
  }
  if (!Array.isArray(itens) || itens.length === 0) return "Informe pelo menos um item";
  if (itens.length > LIMITES.materiaisPorDoacao) {
    return `Uma doação pode ter no máximo ${LIMITES.materiaisPorDoacao} materiais`;
  }
  for (const item of itens) {
    if (!Number.isInteger(item?.id_item) || item.id_item < 1) {
      return "Selecione o material de cada linha";
    }
    if (!Number.isInteger(item.quantidade) || item.quantidade < 1) {
      return "A quantidade de cada item deve ser um número inteiro maior que zero";
    }
    if (item.quantidade > LIMITES.quantidadeMaxima) {
      return `A quantidade de cada item deve ser no máximo ${LIMITES.quantidadeMaxima.toLocaleString("pt-BR")}`;
    }
  }
  const ids = itens.map((item) => item.id_item);
  if (new Set(ids).size !== ids.length) return "O mesmo material aparece mais de uma vez";
  return null;
}

export function validarLogin(dados = {}) {
  const { email, senha } = dados;
  if (typeof email !== "string" || typeof senha !== "string" || !email.trim() || !senha) {
    return "Informe e-mail e senha";
  }
  if (email.length > 100 || senha.length > 200) return "E-mail ou senha inválidos";
  return null;
}
