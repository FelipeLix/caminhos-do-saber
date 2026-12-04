// Cálculos feitos a partir dos registros reais devolvidos pela API.
// Nenhum número é inventado: tudo vem das listas de doadores e de doações.
import { paraISO } from "./ui.js";

export const totalMateriais = (doacao) =>
  doacao.itens.reduce((soma, item) => soma + item.quantidade, 0);

// Resumo por doador: quantas doações, quantos materiais, última data e categorias
export function resumoPorDoador(doacoes) {
  const mapa = new Map();
  for (const doacao of doacoes) {
    const id = doacao.doador.id_doador;
    if (!mapa.has(id))
      mapa.set(id, { doacoes: 0, materiais: 0, ultima: null, categorias: new Map() });
    const r = mapa.get(id);
    r.doacoes += 1;
    r.materiais += totalMateriais(doacao);
    if (!r.ultima || doacao.data_doacao > r.ultima) r.ultima = doacao.data_doacao;
    for (const item of doacao.itens) {
      r.categorias.set(item.categoria, (r.categorias.get(item.categoria) ?? 0) + item.quantidade);
    }
  }
  return mapa;
}

// Quantidade de materiais por categoria, da maior para a menor
export function materiaisPorCategoria(doacoes) {
  const mapa = new Map();
  for (const item of doacoes.flatMap((d) => d.itens)) {
    mapa.set(item.categoria, (mapa.get(item.categoria) ?? 0) + item.quantidade);
  }
  return [...mapa]
    .map(([categoria, quantidade]) => ({ categoria, quantidade }))
    .sort((a, b) => b.quantidade - a.quantidade);
}

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const nomeMes = (indice) => MESES_LONGOS[indice];

// Doações e materiais por mês nos últimos N meses (inclui o mês atual, mesmo sem registros)
export function porMes(doacoes, meses = 6, referencia = new Date()) {
  const lista = [];
  for (let i = meses - 1; i >= 0; i--) {
    const data = new Date(referencia.getFullYear(), referencia.getMonth() - i, 1);
    const chave = paraISO(data).slice(0, 7);
    lista.push({
      chave,
      rotulo: `${MESES[data.getMonth()]}/${String(data.getFullYear()).slice(2)}`,
      rotuloLongo: `${MESES_LONGOS[data.getMonth()]} de ${data.getFullYear()}`,
      doacoes: 0,
      materiais: 0,
    });
  }
  const indice = new Map(lista.map((m) => [m.chave, m]));
  for (const doacao of doacoes) {
    const mes = indice.get(doacao.data_doacao.slice(0, 7));
    if (mes) {
      mes.doacoes += 1;
      mes.materiais += totalMateriais(doacao);
    }
  }
  return lista;
}

// Totais de um mês específico (deslocamento 0 = mês atual, -1 = mês anterior)
export function totaisDoMes(doacoes, deslocamento = 0, referencia = new Date()) {
  const data = new Date(referencia.getFullYear(), referencia.getMonth() + deslocamento, 1);
  const chave = paraISO(data).slice(0, 7);
  const doMes = doacoes.filter((d) => d.data_doacao.startsWith(chave));
  return {
    rotulo: `${MESES_LONGOS[data.getMonth()]} de ${data.getFullYear()}`,
    mes: MESES_LONGOS[data.getMonth()],
    doacoes: doMes.length,
    materiais: doMes.reduce((s, d) => s + totalMateriais(d), 0),
    doadores: new Set(doMes.map((d) => d.doador.id_doador)).size,
  };
}
