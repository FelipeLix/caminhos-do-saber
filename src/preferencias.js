// Preferências de interface guardadas no navegador (localStorage).
// São apenas ajustes visuais: nenhuma informação pessoal é salva aqui.
const CHAVE = "caminhos_preferencias";
const PADRAO = { tema: "claro", menuRecolhido: false, visualizacaoDoacoes: "lista" };
const ouvintes = new Set();

export function lerPreferencias() {
  try {
    return { ...PADRAO, ...JSON.parse(localStorage.getItem(CHAVE) || "{}") };
  } catch {
    return { ...PADRAO };
  }
}

export function salvarPreferencia(nome, valor) {
  const atuais = { ...lerPreferencias(), [nome]: valor };
  try {
    localStorage.setItem(CHAVE, JSON.stringify(atuais));
  } catch {
    // Navegador sem armazenamento (ex.: modo restrito): a preferência vale só nesta visita
  }
  if (nome === "tema") aplicarTema();
  for (const ouvinte of ouvintes) ouvinte(atuais);
}

export function restaurarPreferencias() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    // ignorado: nada a remover
  }
  aplicarTema();
  for (const ouvinte of ouvintes) ouvinte({ ...PADRAO });
}

export function aoMudarPreferencias(funcao) {
  ouvintes.add(funcao);
  return () => ouvintes.delete(funcao);
}

const consultaEscuro = window.matchMedia("(prefers-color-scheme: dark)");

export function temaEfetivo() {
  const { tema } = lerPreferencias();
  if (tema === "auto") return consultaEscuro.matches ? "escuro" : "claro";
  return tema === "escuro" ? "escuro" : "claro";
}

export function aplicarTema() {
  document.documentElement.dataset.tema = temaEfetivo();
}

// No modo automático, acompanha a troca de tema do sistema operacional em tempo real
consultaEscuro.addEventListener("change", () => {
  if (lerPreferencias().tema === "auto") aplicarTema();
});
