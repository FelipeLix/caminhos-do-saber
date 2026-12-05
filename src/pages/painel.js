import { lerNomeUsuario, listarDoacoes, listarDoadores } from "../api.js";
import {
  materiaisPorCategoria,
  porMes,
  resumoPorDoador,
  totaisDoMes,
  totalMateriais,
} from "../dados.js";
import { graficoBarras, graficoColunas } from "../graficos.js";
import { cabecalhoPagina } from "../layout.js";
import {
  botaoLink,
  dataExtensa,
  el,
  esqueleto,
  formatarData,
  ico,
  iniciais,
  numero,
  plural,
  vazio,
  erroCarregamento,
} from "../ui.js";

// Painel: visão geral calculada a partir dos registros reais do banco
export async function telaPainel(conteudo) {
  const primeiroNome = lerNomeUsuario().split(" ")[0];
  const hojeExtenso = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const corpo = el(
    "div",
    { class: "painel" },
    el("div", { class: "grade-indicadores" }, ...esqueleto(108, 4)),
    ...esqueleto(320, 1),
  );
  conteudo.append(
    cabecalhoPagina({
      titulo: `Olá, ${primeiroNome}!`,
      descricao: `${hojeExtenso[0].toUpperCase()}${hojeExtenso.slice(1)} · visão geral das doações de materiais educativos`,
      acoes: [
        botaoLink("Novo doador", "#/doadores?novo=1", {
          variante: "secundario",
          icone: "doador_mais",
        }),
        botaoLink("Registrar doação", "#/doacoes/nova", { icone: "mais" }),
      ],
    }),
    corpo,
  );

  let doadores;
  let doacoes;
  try {
    [doadores, doacoes] = await Promise.all([listarDoadores(), listarDoacoes()]);
  } catch (erro) {
    corpo.replaceChildren(erroCarregamento(erro, "Não foi possível carregar o painel"));
    return;
  }

  const porDoador = resumoPorDoador(doacoes);
  const materiais = doacoes.reduce((s, d) => s + totalMateriais(d), 0);
  const categorias = materiaisPorCategoria(doacoes);
  const ultima = doacoes[0]; // a API já devolve da mais recente para a mais antiga
  const doadoresAtivos = porDoador.size;

  // ---------- Indicadores ----------
  const indicadores = el(
    "div",
    { class: "grade-indicadores" },
    indicador({
      icone: "doadores",
      rotulo: "Doadores cadastrados",
      valor: numero(doadores.length),
      detalhe: doadores.length
        ? `${plural(doadoresAtivos, "já doou", "já doaram")}`
        : "Nenhum cadastro ainda",
      href: "#/doadores",
    }),
    indicador({
      icone: "presente",
      rotulo: "Doações registradas",
      valor: numero(doacoes.length),
      detalhe: ultima ? `Última em ${formatarData(ultima.data_doacao)}` : "Nenhuma doação ainda",
      cor: "ambar",
      href: "#/doacoes",
    }),
    indicador({
      icone: "caixa",
      rotulo: "Materiais recebidos",
      valor: numero(materiais),
      detalhe: doacoes.length
        ? `Soma das quantidades · média de ${numero(Math.round(materiais / doacoes.length))} por doação`
        : "Soma das quantidades doadas",
      cor: "verde",
    }),
    indicador({
      icone: "categoria",
      rotulo: "Categoria mais doada",
      valor: categorias[0]?.categoria ?? "—",
      detalhe: categorias[0]
        ? `${numero(categorias[0].quantidade)} materiais · ${Math.round((categorias[0].quantidade / materiais) * 100)}% do total`
        : "Sem materiais registrados",
      pequeno: true,
    }),
  );

  if (doacoes.length === 0) {
    corpo.replaceChildren(
      indicadores,
      el(
        "section",
        { class: "cartao" },
        vazio({
          icone: "presente",
          titulo: "Nenhuma doação registrada ainda",
          texto:
            "Quando as primeiras doações forem registradas, os gráficos e rankings aparecerão aqui.",
          acao: botaoLink("Registrar a primeira doação", "#/doacoes/nova", { icone: "mais" }),
        }),
      ),
    );
    return;
  }

  // ---------- Evolução mensal (uma métrica por vez, sem eixo duplo) ----------
  const meses = porMes(doacoes, 6);
  const areaGrafico = el("div");
  const metricas = {
    materiais: { titulo: "Materiais recebidos por mês", unidade: ["material", "materiais"] },
    doacoes: { titulo: "Doações registradas por mês", unidade: ["doação", "doações"] },
  };
  const seletor = el("div", {
    class: "segmentado",
    role: "radiogroup",
    "aria-label": "Métrica do gráfico",
  });
  function desenharGrafico(chave) {
    for (const b of seletor.children)
      b.setAttribute("aria-checked", String(b.dataset.metrica === chave));
    areaGrafico.replaceChildren(
      graficoColunas({
        dados: meses.map((m) => ({
          rotulo: m.rotulo,
          rotuloLongo: m.rotuloLongo,
          valor: m[chave],
        })),
        unidade: metricas[chave].unidade,
        titulo: metricas[chave].titulo,
      }),
    );
  }
  for (const [chave, texto] of [
    ["materiais", "Materiais"],
    ["doacoes", "Doações"],
  ]) {
    seletor.append(
      el(
        "button",
        {
          type: "button",
          role: "radio",
          "data-metrica": chave,
          "aria-checked": "false",
          onclick: () => desenharGrafico(chave),
        },
        texto,
      ),
    );
  }
  desenharGrafico("materiais");

  const evolucao = el(
    "section",
    { class: "cartao area-evolucao", "aria-labelledby": "titulo-evolucao" },
    el(
      "div",
      { class: "cartao-cabeca" },
      el(
        "div",
        {},
        el("h2", { id: "titulo-evolucao" }, "Evolução mensal"),
        el("p", { class: "descricao" }, "Últimos 6 meses, pela data de cada doação"),
      ),
      seletor,
    ),
    el("div", { class: "cartao-corpo" }, areaGrafico),
  );

  // ---------- Resumo do mês atual e comparação com o anterior ----------
  const atual = totaisDoMes(doacoes, 0);
  const anterior = totaisDoMes(doacoes, -1);
  const resumoMes = el(
    "section",
    { class: "cartao area-mes", "aria-labelledby": "titulo-mes" },
    el(
      "div",
      { class: "cartao-cabeca" },
      el(
        "div",
        {},
        el("h2", { id: "titulo-mes" }, "Resumo do mês"),
        el("p", { class: "descricao" }, atual.rotulo[0].toUpperCase() + atual.rotulo.slice(1)),
      ),
      el("span", { class: "caixa-icone" }, ico("calendario")),
    ),
    el(
      "div",
      { class: "cartao-corpo" },
      el(
        "dl",
        { class: "resumo-mes" },
        linhaResumo("Doações", atual.doacoes, anterior.doacoes),
        linhaResumo("Materiais", atual.materiais, anterior.materiais),
        linhaResumo("Doadores que doaram", atual.doadores, anterior.doadores),
      ),
      el(
        "p",
        { class: "nota" },
        atual.doacoes === 0
          ? `Ainda não há doações registradas em ${atual.mes}. Os números ao lado de cada linha são de ${anterior.mes}, para comparação.`
          : `Os números menores são de ${anterior.mes}, para comparação.`,
      ),
      botaoLink("Registrar doação", "#/doacoes/nova", {
        variante: "secundario",
        icone: "mais",
        tamanho: "sm",
      }),
    ),
  );

  // ---------- Últimas doações ----------
  const ultimas = el(
    "section",
    { class: "cartao", "aria-labelledby": "titulo-ultimas" },
    el(
      "div",
      { class: "cartao-cabeca" },
      el("h2", { id: "titulo-ultimas" }, "Últimas doações"),
      el("a", { href: "#/doacoes", class: "link-discreto" }, "Ver todas"),
    ),
    el(
      "ul",
      { class: "lista-linhas" },
      ...doacoes
        .slice(0, 5)
        .map((d) =>
          el(
            "li",
            {},
            el(
              "a",
              { href: `#/doacoes?id=${d.id_doacao}`, class: "linha-link" },
              el("span", { class: "avatar avatar-ambar" }, ico("presente")),
              el(
                "span",
                { class: "linha-texto" },
                el("strong", {}, d.doador.nome),
                el(
                  "span",
                  {},
                  `${plural(totalMateriais(d), "material", "materiais")} · ${plural(d.itens.length, "tipo", "tipos")}`,
                ),
              ),
              el("time", { datetime: d.data_doacao }, dataExtensa(d.data_doacao)),
            ),
          ),
        ),
    ),
  );

  // ---------- Distribuição por categoria ----------
  const distribuicao = el(
    "section",
    { class: "cartao", "aria-labelledby": "titulo-categorias" },
    el(
      "div",
      { class: "cartao-cabeca" },
      el(
        "div",
        {},
        el("h2", { id: "titulo-categorias" }, "Materiais por categoria"),
        el(
          "p",
          { class: "descricao" },
          `${numero(materiais)} no total, somando unidades, kits, caixas e exemplares`,
        ),
      ),
    ),
    el(
      "div",
      { class: "cartao-corpo" },
      graficoBarras({
        dados: categorias.map((c) => ({ rotulo: c.categoria, valor: c.quantidade })),
        unidade: "materiais",
      }),
    ),
  );

  // ---------- Principais doadores ----------
  const nomes = new Map(doadores.map((d) => [d.id_doador, d.nome]));
  const ranking = [...porDoador]
    .map(([id, r]) => ({ id, nome: nomes.get(id) ?? "Doador removido", ...r }))
    .sort((a, b) => b.materiais - a.materiais || b.doacoes - a.doacoes)
    .slice(0, 5);
  const principais = el(
    "section",
    { class: "cartao", "aria-labelledby": "titulo-principais" },
    el(
      "div",
      { class: "cartao-cabeca" },
      el(
        "div",
        {},
        el("h2", { id: "titulo-principais" }, "Principais doadores"),
        el("p", { class: "descricao" }, "Por quantidade de materiais doados"),
      ),
    ),
    el(
      "ol",
      { class: "lista-linhas ranking" },
      ...ranking.map((r, i) =>
        el(
          "li",
          {},
          el(
            "a",
            { href: `#/doadores?id=${r.id}`, class: "linha-link" },
            el("span", { class: "posicao", "aria-label": `${i + 1}º lugar` }, String(i + 1)),
            el("span", { class: "avatar" }, iniciais(r.nome)),
            el(
              "span",
              { class: "linha-texto" },
              el("strong", {}, r.nome),
              el("span", {}, plural(r.doacoes, "doação", "doações")),
            ),
            el("span", { class: "linha-valor numero" }, numero(r.materiais)),
          ),
        ),
      ),
    ),
  );

  corpo.replaceChildren(
    indicadores,
    el("div", { class: "painel-linha painel-linha-1" }, evolucao, resumoMes),
    el("div", { class: "painel-linha painel-linha-2" }, ultimas, distribuicao, principais),
  );
}

function indicador({ icone, rotulo, valor, detalhe, cor = "", href, pequeno }) {
  const conteudo = [
    el("span", { class: `caixa-icone ${cor}` }, ico(icone)),
    el(
      "div",
      { class: "indicador-texto" },
      el("span", { class: "indicador-rotulo" }, rotulo),
      el("strong", { class: `indicador-valor numero${pequeno ? " pequeno" : ""}` }, valor),
      el("span", { class: "indicador-detalhe" }, detalhe),
    ),
  ];
  return href
    ? el(
        "a",
        {
          class: "indicador cartao indicador-link",
          href,
          "aria-label": `${rotulo}: ${valor}. ${detalhe}`,
        },
        ...conteudo,
      )
    : el("div", { class: "indicador cartao" }, ...conteudo);
}

function linhaResumo(rotulo, atual, anterior) {
  return el(
    "div",
    {},
    el("dt", {}, rotulo),
    el(
      "dd",
      {},
      el("strong", { class: "numero" }, numero(atual)),
      el("span", { class: "anterior", title: "Mês anterior" }, `anterior: ${numero(anterior)}`),
    ),
  );
}
