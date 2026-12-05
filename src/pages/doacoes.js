import { listarDoacoes, listarItens } from "../api.js";
import { totalMateriais } from "../dados.js";
import { cabecalhoPagina } from "../layout.js";
import { lerPreferencias, salvarPreferencia } from "../preferencias.js";
import {
  baixarArquivo,
  botao,
  botaoLink,
  campo,
  carregando,
  dataExtensa,
  el,
  formatarData,
  hoje,
  ico,
  iniciais,
  normalizar,
  notificar,
  numero,
  painelLateral,
  paraISO,
  plural,
  vazio,
  quantidadeComUnidade,
  unidadeConcordada,
  erroCarregamento,
} from "../ui.js";

const PERIODOS = {
  todos: "Todo o período",
  mes: "Este mês",
  d30: "Últimos 30 dias",
  d90: "Últimos 90 dias",
  ano: "Este ano",
  personalizado: "Personalizado...",
};

const ORDENS = {
  recentes: {
    rotulo: "Mais recentes",
    comparar: (a, b) => b.data_doacao.localeCompare(a.data_doacao) || b.id_doacao - a.id_doacao,
  },
  antigas: {
    rotulo: "Mais antigas",
    comparar: (a, b) => a.data_doacao.localeCompare(b.data_doacao) || a.id_doacao - b.id_doacao,
  },
  materiais: {
    rotulo: "Mais materiais",
    comparar: (a, b) => totalMateriais(b) - totalMateriais(a),
  },
};

// Intervalo [início, fim] em AAAA-MM-DD para o período escolhido
function intervalo(periodo, de, ate) {
  const agora = new Date();
  const dias = (n) => paraISO(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - n));
  switch (periodo) {
    case "mes":
      return [paraISO(new Date(agora.getFullYear(), agora.getMonth(), 1)), hoje()];
    case "d30":
      return [dias(29), hoje()];
    case "d90":
      return [dias(89), hoje()];
    case "ano":
      return [`${agora.getFullYear()}-01-01`, hoje()];
    case "personalizado":
      return [de || "0000-01-01", ate || "9999-12-31"];
    default:
      return ["0000-01-01", "9999-12-31"];
  }
}

export async function telaDoacoes(conteudo, { params }) {
  const estado = {
    busca: "",
    periodo: "todos",
    de: "",
    ate: "",
    categoria: "",
    ordem: "recentes",
    visao: lerPreferencias().visualizacaoDoacoes,
  };
  let doacoes = [];
  let filtradas = [];
  let paginaAtual = []; // só a página visível vai para a tela (com milhares de doações, a lista continua leve)
  const POR_PAGINA = 20;
  let pagina = 1;

  const busca = el("input", {
    class: "entrada",
    type: "search",
    placeholder: "Buscar por doador, material ou observação",
    "aria-label": "Buscar doações",
  });
  const periodo = el(
    "select",
    { class: "selecao", "aria-label": "Período" },
    ...Object.entries(PERIODOS).map(([v, t]) => el("option", { value: v }, t)),
  );
  const categoria = el(
    "select",
    { class: "selecao", "aria-label": "Categoria" },
    el("option", { value: "" }, "Todas as categorias"),
  );
  const ordem = el(
    "select",
    { class: "selecao", "aria-label": "Ordenar doações" },
    ...Object.entries(ORDENS).map(([v, o]) => el("option", { value: v }, o.rotulo)),
  );
  const de = el("input", { class: "entrada", type: "date", max: hoje() });
  const ate = el("input", { class: "entrada", type: "date", max: hoje() });
  const intervaloPersonalizado = el(
    "div",
    { class: "intervalo-datas", hidden: true },
    campo({ rotulo: "De", controle: de }),
    campo({ rotulo: "Até", controle: ate }),
  );
  const limpar = botao("Limpar filtros", {
    variante: "fantasma",
    tamanho: "sm",
    icone: "fechar",
    hidden: true,
  });
  const visao = el("div", {
    class: "segmentado",
    role: "radiogroup",
    "aria-label": "Forma de visualização",
  });
  for (const [chave, texto, icone] of [
    ["lista", "Lista", "lista"],
    ["cartoes", "Cartões", "grade"],
  ]) {
    visao.append(
      el(
        "button",
        {
          type: "button",
          role: "radio",
          "data-visao": chave,
          "aria-checked": String(estado.visao === chave),
          onclick: () => mudarVisao(chave),
        },
        ico(icone),
        el("span", {}, texto),
      ),
    );
  }
  const exportar = botao("Exportar CSV", {
    variante: "secundario",
    icone: "baixar",
    disabled: true,
  });

  const resumo = el("div", { class: "resumo-selecao", role: "status", "aria-live": "polite" });
  const resultado = el("div", {}, carregando("Carregando doações..."));

  conteudo.append(
    cabecalhoPagina({
      titulo: "Doações",
      descricao: "Histórico das doações de materiais educativos recebidas pelo Instituto.",
      acoes: [exportar, botaoLink("Registrar doação", "#/doacoes/nova", { icone: "mais" })],
    }),
    el(
      "section",
      { class: "cartao", "aria-label": "Histórico de doações" },
      el(
        "div",
        { class: "barra-ferramentas" },
        el("div", { class: "busca com-icone" }, ico("busca"), busca),
        periodo,
        categoria,
        ordem,
        visao,
      ),
      intervaloPersonalizado,
      el("div", { class: "barra-resumo" }, resumo, limpar),
      resultado,
    ),
  );

  try {
    const [lista, itens] = await Promise.all([listarDoacoes(), listarItens()]);
    doacoes = lista;
    for (const c of [...new Set(itens.map((i) => i.categoria))].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    )) {
      categoria.append(el("option", { value: c }, c));
    }
  } catch (erro) {
    resultado.replaceChildren(
      el(
        "div",
        { class: "cartao-corpo" },
        erroCarregamento(erro, "Não foi possível carregar as doações"),
      ),
    );
    resumo.hidden = true;
    exportar.disabled = true;
    return;
  }

  function filtrosAtivos() {
    return Boolean(estado.busca.trim() || estado.periodo !== "todos" || estado.categoria);
  }

  function desenhar() {
    const termo = normalizar(estado.busca.trim());
    const [inicio, fim] = intervalo(estado.periodo, estado.de, estado.ate);
    filtradas = doacoes
      .filter((d) => d.data_doacao >= inicio && d.data_doacao <= fim)
      .filter((d) => !estado.categoria || d.itens.some((i) => i.categoria === estado.categoria))
      .filter(
        (d) =>
          !termo ||
          [d.doador.nome, d.observacao, ...d.itens.map((i) => i.nome)].some(
            (t) => t && normalizar(t).includes(termo),
          ),
      )
      .sort(ORDENS[estado.ordem].comparar);

    limpar.hidden = !filtrosAtivos();
    exportar.disabled = filtradas.length === 0;

    const materiais = filtradas.reduce((s, d) => s + totalMateriais(d), 0);
    const doadoresDistintos = new Set(filtradas.map((d) => d.doador.id_doador)).size;
    resumo.replaceChildren(
      el(
        "span",
        {},
        el("strong", { class: "numero" }, numero(filtradas.length)),
        filtradas.length === 1 ? " doação" : " doações",
      ),
      el("span", {}, el("strong", { class: "numero" }, numero(materiais)), " materiais"),
      el(
        "span",
        {},
        el("strong", { class: "numero" }, numero(doadoresDistintos)),
        doadoresDistintos === 1 ? " doador" : " doadores",
      ),
      // replaceChildren não ignora null: o selo só entra na lista quando há filtro ativo
      ...(filtrosAtivos()
        ? [el("span", { class: "selo" }, ico("filtro"), `filtrado de ${numero(doacoes.length)}`)]
        : []),
    );

    if (doacoes.length === 0) {
      resultado.replaceChildren(
        vazio({
          icone: "presente",
          titulo: "Nenhuma doação registrada",
          texto: "As doações registradas aparecerão aqui, da mais recente para a mais antiga.",
          acao: botaoLink("Registrar doação", "#/doacoes/nova", { icone: "mais" }),
        }),
      );
      return;
    }
    if (filtradas.length === 0) {
      resultado.replaceChildren(
        vazio({
          icone: "busca",
          titulo: "Nenhuma doação encontrada",
          texto: "Ajuste a busca, o período ou a categoria para ver outros resultados.",
          acao: botao("Limpar filtros", { variante: "secundario", onclick: limparFiltros }),
        }),
      );
      return;
    }
    // Paginação igual nas duas visualizações (lista e cartões): mesmos filtros, mesma página
    const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
    pagina = Math.min(pagina, paginas);
    const primeira = (pagina - 1) * POR_PAGINA;
    paginaAtual = filtradas.slice(primeira, primeira + POR_PAGINA);
    resultado.replaceChildren(
      estado.visao === "cartoes" ? visaoCartoes() : visaoLista(),
      el(
        "div",
        { class: "paginacao" },
        el(
          "span",
          { role: "status" },
          `Mostrando ${primeira + 1}–${primeira + paginaAtual.length} de ${plural(filtradas.length, "doação", "doações")}`,
        ),
        paginas > 1
          ? el(
              "div",
              { class: "acoes" },
              botao("Anterior", {
                variante: "secundario",
                tamanho: "sm",
                icone: "chevron_esq",
                disabled: pagina === 1,
                onclick: () => irParaPagina(pagina - 1),
              }),
              el("span", { class: "pagina-atual" }, `Página ${pagina} de ${paginas}`),
              botao("Próxima", {
                variante: "secundario",
                tamanho: "sm",
                icone: "chevron_dir",
                disabled: pagina === paginas,
                onclick: () => irParaPagina(pagina + 1),
              }),
            )
          : null,
      ),
    );
  }

  function irParaPagina(numeroPagina) {
    pagina = numeroPagina;
    desenhar();
    resultado.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  // Qualquer mudança de filtro ou ordem volta para a primeira página
  function aplicarFiltros() {
    pagina = 1;
    desenhar();
  }

  // Visualização em lista (tabela responsiva)
  function visaoLista() {
    return el(
      "div",
      { class: "tabela-envolve" },
      el(
        "table",
        { class: "tabela tabela-responsiva tabela-doacoes" },
        el("caption", { class: "sr-only" }, "Doações filtradas"),
        el(
          "thead",
          {},
          el(
            "tr",
            {},
            el("th", { scope: "col" }, "Doação"),
            el("th", { scope: "col" }, "Data"),
            el("th", { scope: "col" }, "Materiais"),
            el("th", { scope: "col", class: "num" }, "Total"),
            el(
              "th",
              { scope: "col", class: "acoes-col" },
              el("span", { class: "sr-only" }, "Ações"),
            ),
          ),
        ),
        el(
          "tbody",
          {},
          ...paginaAtual.map((d) =>
            el(
              "tr",
              {},
              el(
                "td",
                { class: "col-principal" },
                el(
                  "button",
                  {
                    type: "button",
                    class: "botao-linha celula-pessoa",
                    onclick: () => abrirDetalhes(d),
                  },
                  el("span", { class: "avatar avatar-ambar" }, iniciais(d.doador.nome)),
                  el(
                    "span",
                    {},
                    el("strong", {}, d.doador.nome),
                    el("span", { class: "sub" }, `Doação nº ${d.id_doacao}`),
                  ),
                ),
              ),
              el(
                "td",
                { "data-rotulo": "Data" },
                el("time", { datetime: d.data_doacao }, formatarData(d.data_doacao)),
              ),
              el("td", { "data-rotulo": "Materiais", class: "celula-materiais" }, resumoItens(d)),
              el(
                "td",
                { class: "num", "data-rotulo": "Total" },
                el("strong", {}, numero(totalMateriais(d))),
              ),
              el(
                "td",
                { class: "acoes-col" },
                el(
                  "button",
                  {
                    type: "button",
                    class: "btn btn-fantasma btn-sm btn-icone",
                    "aria-label": `Ver detalhes da doação nº ${d.id_doacao}`,
                    title: "Ver detalhes",
                    onclick: () => abrirDetalhes(d),
                  },
                  ico("chevron_dir"),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  function resumoItens(d) {
    const visiveis = d.itens.slice(0, 2).map((i) => `${numero(i.quantidade)} ${i.nome}`);
    const restantes = d.itens.length - visiveis.length;
    return el(
      "span",
      { class: "itens-resumo" },
      visiveis.join(" · "),
      restantes > 0 ? el("span", { class: "selo" }, `+${restantes}`) : null,
    );
  }

  // Visualização em cartões (compactos, altura definida pelo conteúdo)
  function visaoCartoes() {
    return el(
      "ul",
      { class: "cartoes-doacoes" },
      ...paginaAtual.map((d) =>
        el(
          "li",
          { class: "cartao-doacao" },
          el(
            "div",
            { class: "cartao-doacao-cabeca" },
            el("span", { class: "avatar avatar-ambar" }, iniciais(d.doador.nome)),
            el(
              "div",
              {},
              el("strong", {}, d.doador.nome),
              el("span", { class: "sub" }, `Doação nº ${d.id_doacao}`),
            ),
            el(
              "time",
              { class: "selo selo-destaque", datetime: d.data_doacao },
              ico("calendario"),
              formatarData(d.data_doacao),
            ),
          ),
          el(
            "ul",
            { class: "itens-cartao" },
            ...d.itens.map((i) =>
              el(
                "li",
                {},
                el("span", { class: "qtd numero" }, numero(i.quantidade)),
                el("span", { class: "nome" }, i.nome),
                el("span", { class: "unidade" }, unidadeConcordada(i.quantidade, i.unidade)),
              ),
            ),
          ),
          d.observacao ? el("p", { class: "observacao" }, d.observacao) : null,
          el(
            "div",
            { class: "cartao-doacao-rodape" },
            el(
              "span",
              {},
              el("strong", { class: "numero" }, numero(totalMateriais(d))),
              " materiais",
            ),
            botao("Detalhes", {
              variante: "fantasma",
              tamanho: "sm",
              icone: "chevron_dir",
              "aria-label": `Ver detalhes da doação nº ${d.id_doacao}`,
              onclick: () => abrirDetalhes(d),
            }),
          ),
        ),
      ),
    );
  }

  function abrirDetalhes(d) {
    const categorias = [...new Set(d.itens.map((i) => i.categoria))];
    painelLateral({
      titulo: `Doação nº ${d.id_doacao}`,
      subtitulo: dataExtensa(d.data_doacao),
      conteudo: el(
        "div",
        { class: "detalhes" },
        el(
          "a",
          { class: "detalhes-topo link-cartao", href: `#/doadores?id=${d.doador.id_doador}` },
          el("span", { class: "avatar avatar-lg avatar-ambar" }, iniciais(d.doador.nome)),
          el(
            "div",
            {},
            el("span", { class: "rotulo-pequeno" }, "Doador"),
            el("h3", {}, d.doador.nome),
            el("p", {}, "Ver cadastro e histórico"),
          ),
          ico("chevron_dir"),
        ),
        el(
          "div",
          { class: "mini-indicadores" },
          el(
            "div",
            {},
            el("strong", { class: "numero" }, numero(totalMateriais(d))),
            el("span", {}, "materiais"),
          ),
          el(
            "div",
            {},
            el("strong", { class: "numero" }, numero(d.itens.length)),
            el("span", {}, d.itens.length === 1 ? "tipo" : "tipos"),
          ),
          el(
            "div",
            {},
            el("strong", { class: "numero" }, numero(categorias.length)),
            el("span", {}, categorias.length === 1 ? "categoria" : "categorias"),
          ),
        ),
        el(
          "section",
          {},
          el("h4", { class: "subtitulo-secao" }, "Materiais"),
          el(
            "table",
            { class: "tabela" },
            el(
              "thead",
              {},
              el(
                "tr",
                {},
                el("th", {}, "Material"),
                el("th", {}, "Categoria"),
                el("th", { class: "num" }, "Qtd."),
              ),
            ),
            el(
              "tbody",
              {},
              ...d.itens.map((i) =>
                el(
                  "tr",
                  {},
                  el("td", {}, i.nome),
                  el("td", {}, i.categoria),
                  el("td", { class: "num" }, quantidadeComUnidade(i.quantidade, i.unidade)),
                ),
              ),
            ),
          ),
        ),
        el(
          "section",
          {},
          el("h4", { class: "subtitulo-secao" }, "Observação"),
          el("p", { class: d.observacao ? "" : "texto-vazio" }, d.observacao || "Sem observação."),
        ),
      ),
      rodape: [
        botaoLink(
          "Registrar nova doação deste doador",
          `#/doacoes/nova?doador=${d.doador.id_doador}`,
          { variante: "secundario", icone: "mais" },
        ),
      ],
    });
  }

  // Exporta as doações filtradas: uma linha por material, separador ";" (abre direto no Excel em português)
  function exportarCSV() {
    // Evita "injeção de fórmula": textos começando com = + - @ não viram fórmulas na planilha
    const celula = (valor) => {
      let texto = String(valor ?? "");
      if (/^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
      return `"${texto.replace(/"/g, '""')}"`;
    };
    const linhas = [
      ["Doação", "Data", "Doador", "Categoria", "Material", "Unidade", "Quantidade", "Observação"],
    ];
    for (const d of filtradas) {
      for (const i of d.itens)
        linhas.push([
          d.id_doacao,
          formatarData(d.data_doacao),
          d.doador.nome,
          i.categoria,
          i.nome,
          i.unidade,
          i.quantidade,
          d.observacao ?? "",
        ]);
    }
    const csv = "﻿" + linhas.map((l) => l.map(celula).join(";")).join("\r\n");
    baixarArquivo(`doacoes-caminhos-do-saber-${hoje()}.csv`, csv, "text/csv;charset=utf-8");
    notificar(`${plural(filtradas.length, "doação exportada", "doações exportadas")} em CSV.`);
  }

  function mudarVisao(chave) {
    estado.visao = chave;
    salvarPreferencia("visualizacaoDoacoes", chave);
    for (const b of visao.children)
      b.setAttribute("aria-checked", String(b.dataset.visao === chave));
    desenhar();
  }

  function limparFiltros() {
    Object.assign(estado, { busca: "", periodo: "todos", de: "", ate: "", categoria: "" });
    busca.value = "";
    periodo.value = "todos";
    categoria.value = "";
    de.value = "";
    ate.value = "";
    intervaloPersonalizado.hidden = true;
    aplicarFiltros();
    busca.focus();
  }

  // A busca espera uma pausa curta na digitação antes de filtrar
  let esperaBusca;
  busca.addEventListener("input", () => {
    clearTimeout(esperaBusca);
    esperaBusca = setTimeout(() => {
      estado.busca = busca.value;
      aplicarFiltros();
    }, 150);
  });
  periodo.addEventListener("change", () => {
    estado.periodo = periodo.value;
    intervaloPersonalizado.hidden = periodo.value !== "personalizado";
    if (!intervaloPersonalizado.hidden) de.focus();
    aplicarFiltros();
  });
  for (const [controle, chave] of [
    [de, "de"],
    [ate, "ate"],
  ]) {
    controle.addEventListener("change", () => {
      estado[chave] = controle.value;
      aplicarFiltros();
    });
  }
  categoria.addEventListener("change", () => {
    estado.categoria = categoria.value;
    aplicarFiltros();
  });
  ordem.addEventListener("change", () => {
    estado.ordem = ordem.value;
    aplicarFiltros();
  });
  limpar.addEventListener("click", limparFiltros);
  exportar.addEventListener("click", exportarCSV);

  desenhar();

  // ?id=N abre direto os detalhes de uma doação (links do painel e da confirmação)
  const id = Number(params.get("id"));
  const alvo = id ? doacoes.find((d) => d.id_doacao === id) : null;
  if (params.toString()) history.replaceState(null, "", "#/doacoes");
  if (alvo) abrirDetalhes(alvo);
  else if (id) notificar(`A doação nº ${id} não foi encontrada.`, "erro");
}
