import { listarDoacoes, listarDoadores, lerNomeUsuario } from "../api.js";
import { icone } from "../icones.js";
import { el, estado, formatarData, ico, mostrarMensagem, plural } from "../ui.js";

// Tela inicial: números gerais e últimas doações, calculados a partir das listas da API
export async function telaPainel(app) {
  const nome = (lerNomeUsuario() ?? "").split(" ")[0];
  app.innerHTML = `
    <div class="titulo-tela">
      <div>
        <h1>Olá, <span id="nome-usuario"></span>!</h1>
        <p class="subtitulo">Acompanhe as doações de materiais educativos do Instituto.</p>
      </div>
      <a class="botao" href="#/doacoes/nova">${icone("mais")} Registrar doação</a>
    </div>
    <p id="msg" class="mensagem" role="status" hidden></p>
    <div class="indicadores" id="indicadores">
      <div class="indicador esqueleto"></div><div class="indicador esqueleto"></div>
      <div class="indicador esqueleto"></div><div class="indicador esqueleto"></div>
    </div>
    <div class="painel-grade">
      <section class="cartao">
        <div class="cartao-topo"><h2>Últimas doações</h2><a href="#/doacoes">Ver todas</a></div>
        <ul id="ultimas" class="lista-simples"></ul>
      </section>
      <section class="cartao">
        <div class="cartao-topo"><h2>Materiais por categoria</h2></div>
        <ul id="categorias" class="barras"></ul>
      </section>
    </div>
  `;
  app.querySelector("#nome-usuario").textContent = nome || "voluntário";

  const msg = app.querySelector("#msg");
  const indicadores = app.querySelector("#indicadores");
  const ultimas = app.querySelector("#ultimas");
  const categorias = app.querySelector("#categorias");
  ultimas.replaceChildren(estado("Carregando...", "carregando"));

  try {
    const [doadores, doacoes] = await Promise.all([listarDoadores(), listarDoacoes()]);
    const itens = doacoes.flatMap((d) => d.itens);
    const totalMateriais = itens.reduce((soma, i) => soma + i.quantidade, 0);

    const porCategoria = new Map();
    for (const item of itens) {
      porCategoria.set(item.categoria, (porCategoria.get(item.categoria) ?? 0) + item.quantidade);
    }
    const ranking = [...porCategoria].sort((a, b) => b[1] - a[1]);

    indicadores.replaceChildren(
      indicador("doadores", "Doadores cadastrados", doadores.length, "azul"),
      indicador("presente", "Doações recebidas", doacoes.length, "ambar"),
      indicador("caixa", "Materiais recebidos", totalMateriais, "verde"),
      indicador("estrela", "Categoria mais doada", ranking[0]?.[0] ?? "—", "rosa"),
    );

    if (doacoes.length === 0) {
      ultimas.replaceChildren(estado("Nenhuma doação registrada ainda."));
    } else {
      ultimas.replaceChildren(
        ...doacoes.slice(0, 5).map((d) =>
          el(
            "li",
            {},
            el("span", { class: "avatar pequeno" }, ico("presente")),
            el(
              "div",
              {},
              el("strong", {}, d.doador.nome),
              el(
                "span",
                { class: "detalhe" },
                plural(
                  d.itens.reduce((s, i) => s + i.quantidade, 0),
                  "material",
                  "materiais",
                ),
              ),
            ),
            el("time", { datetime: d.data_doacao }, formatarData(d.data_doacao)),
          ),
        ),
      );
    }

    if (ranking.length === 0) {
      categorias.replaceChildren(estado("Sem materiais recebidos ainda."));
    } else {
      const maior = ranking[0][1];
      categorias.replaceChildren(
        ...ranking.map(([categoria, quantidade]) =>
          el(
            "li",
            {},
            el(
              "div",
              { class: "barra-rotulo" },
              el("span", {}, categoria),
              el("strong", {}, quantidade.toLocaleString("pt-BR")),
            ),
            el(
              "div",
              { class: "barra" },
              el("span", { style: `width: ${Math.max(4, (quantidade / maior) * 100)}%` }),
            ),
          ),
        ),
      );
    }
  } catch (erro) {
    indicadores.replaceChildren();
    ultimas.replaceChildren();
    mostrarMensagem(msg, erro.message, "erro");
  }
}

function indicador(nomeIcone, rotulo, valor, cor) {
  const texto = typeof valor === "number" ? valor.toLocaleString("pt-BR") : valor;
  return el(
    "div",
    { class: `indicador ${cor}` },
    el("span", { class: "indicador-icone" }, ico(nomeIcone)),
    el("div", {}, el("span", { class: "indicador-rotulo" }, rotulo), el("strong", {}, texto)),
  );
}
