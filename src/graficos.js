// Gráficos simples feitos com HTML e CSS, sem bibliotecas.
// Regras: uma série por gráfico, uma única cor (magnitude), dica ao passar o mouse
// ou focar com o teclado e os mesmos dados disponíveis em forma de tabela.
import { el, numero } from "./ui.js";

// Arredonda o máximo do eixo para um valor "redondo" (1, 2, 5 × 10ⁿ)
function maximoRedondo(valor) {
  if (valor <= 0) return 1;
  const potencia = 10 ** Math.floor(Math.log10(valor));
  for (const passo of [1, 2, 2.5, 5, 10]) {
    if (valor <= passo * potencia) return passo * potencia;
  }
  return 10 * potencia;
}

// Gráfico de colunas verticais. dados: [{ rotulo, rotuloLongo, valor }]
export function graficoColunas({ dados, unidade, titulo }) {
  const maximo = maximoRedondo(Math.max(...dados.map((d) => d.valor)));
  const linhas = [maximo, maximo / 2, 0];
  const dica = el("div", { class: "grafico-dica", role: "status", hidden: true });

  const colunas = dados.map((d) => {
    const altura = (d.valor / maximo) * 100;
    const texto = `${d.rotuloLongo}: ${numero(d.valor)} ${d.valor === 1 ? unidade[0] : unidade[1]}`;
    const coluna = el(
      "div",
      { class: "coluna", tabindex: "0", role: "listitem", "aria-label": texto },
      el(
        "div",
        { class: "coluna-area" },
        d.valor > 0
          ? el("span", { class: "coluna-barra", style: `height:${Math.max(altura, 1.5)}%` })
          : el("span", { class: "coluna-zero" }),
      ),
      el("span", { class: "coluna-rotulo", "aria-hidden": "true" }, d.rotulo),
    );
    const mostrar = () => {
      dica.textContent = texto;
      dica.hidden = false;
      const caixa = coluna.getBoundingClientRect();
      const pai = coluna.parentElement.getBoundingClientRect();
      dica.style.left = `${caixa.left - pai.left + caixa.width / 2}px`;
      coluna.classList.add("ativa");
    };
    const esconder = () => {
      dica.hidden = true;
      coluna.classList.remove("ativa");
    };
    coluna.addEventListener("mouseenter", mostrar);
    coluna.addEventListener("focus", mostrar);
    coluna.addEventListener("mouseleave", esconder);
    coluna.addEventListener("blur", esconder);
    return coluna;
  });

  return el(
    "figure",
    { class: "grafico" },
    el(
      "div",
      { class: "grafico-plano" },
      el(
        "div",
        { class: "grafico-eixo", "aria-hidden": "true" },
        ...linhas.map((v) => el("span", {}, numero(v))),
      ),
      el(
        "div",
        { class: "grafico-area" },
        el(
          "div",
          { class: "grafico-grade", "aria-hidden": "true" },
          ...linhas.map(() => el("span")),
        ),
        el("div", { class: "grafico-colunas", role: "list", "aria-label": titulo }, ...colunas),
        dica,
      ),
    ),
    tabelaDados(
      ["Mês", unidade[1][0].toUpperCase() + unidade[1].slice(1)],
      dados.map((d) => [d.rotuloLongo, numero(d.valor)]),
    ),
  );
}

// Barras horizontais com rótulo, valor e participação. dados: [{ rotulo, valor }]
export function graficoBarras({ dados, unidade }) {
  const total = dados.reduce((s, d) => s + d.valor, 0) || 1;
  const maior = Math.max(...dados.map((d) => d.valor), 1);
  return el(
    "figure",
    { class: "grafico" },
    el(
      "ul",
      { class: "barras" },
      ...dados.map((d) =>
        el(
          "li",
          {},
          el(
            "div",
            { class: "barra-rotulo" },
            el("span", {}, d.rotulo),
            el(
              "span",
              { class: "barra-valor" },
              el("strong", { class: "numero" }, numero(d.valor)),
              el("span", {}, ` ${unidade} · ${Math.round((d.valor / total) * 100)}%`),
            ),
          ),
          el(
            "div",
            { class: "barra", "aria-hidden": "true" },
            el("span", { style: `width:${Math.max((d.valor / maior) * 100, 2)}%` }),
          ),
        ),
      ),
    ),
  );
}

// Tabela com os mesmos dados do gráfico (acessível e útil para conferência)
function tabelaDados(cabecalho, linhas) {
  return el(
    "details",
    { class: "grafico-tabela" },
    el("summary", {}, "Ver dados em tabela"),
    el(
      "table",
      { class: "tabela" },
      el(
        "thead",
        {},
        el("tr", {}, ...cabecalho.map((c, i) => el("th", { class: i ? "num" : "" }, c))),
      ),
      el(
        "tbody",
        {},
        ...linhas.map((linha) =>
          el("tr", {}, ...linha.map((c, i) => el("td", { class: i ? "num" : "" }, c))),
        ),
      ),
    ),
  );
}
