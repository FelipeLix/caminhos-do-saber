import { listarDoacoes, listarDoadores, listarItens, registrarDoacao } from "../api.js";
import { icone } from "../icones.js";
import {
  el,
  esconderMensagem,
  estado,
  formatarData,
  hoje,
  ico,
  mostrarMensagem,
  plural,
} from "../ui.js";

// Tela: registrar doação com um ou mais materiais
export async function telaNovaDoacao(app) {
  app.innerHTML = `
    <div class="titulo-tela">
      <div>
        <h1>Registrar doação</h1>
        <p class="subtitulo">Informe quem doou, a data e os materiais recebidos.</p>
      </div>
    </div>
    <form id="form-doacao" class="cartao formulario formulario-doacao" novalidate>
      <div class="grade-2">
        <label>
          <span class="rotulo">Doador <span class="obrigatorio" aria-hidden="true">*</span></span>
          <select name="id_doador" required>
            <option value="">Carregando...</option>
          </select>
        </label>
        <label>
          <span class="rotulo">Data da doação <span class="obrigatorio" aria-hidden="true">*</span></span>
          <input name="data_doacao" type="date" required />
        </label>
      </div>
      <fieldset>
        <legend>${icone("livro")} Materiais doados</legend>
        <div id="linhas-itens" class="linhas-itens"></div>
        <button type="button" id="adicionar-item" class="secundario">${icone("mais")} Adicionar material</button>
      </fieldset>
      <label>
        <span class="rotulo">Observação <span class="opcional">(opcional)</span></span>
        <textarea name="observacao" maxlength="255" rows="2" placeholder="Ex.: campanha de volta às aulas"></textarea>
      </label>
      <p id="msg" class="mensagem" role="status" hidden></p>
      <div class="acoes">
        <button type="submit">${icone("ok")} Registrar doação</button>
        <a class="botao secundario" href="#/doacoes">Ver doações registradas</a>
      </div>
    </form>
  `;

  const form = app.querySelector("#form-doacao");
  const selectDoador = form.elements.id_doador;
  const linhasItens = app.querySelector("#linhas-itens");
  const botaoSalvar = form.querySelector('button[type="submit"]');
  const botaoAdicionar = app.querySelector("#adicionar-item");
  const msg = app.querySelector("#msg");
  let catalogo = [];

  form.elements.data_doacao.value = hoje();
  form.elements.data_doacao.max = hoje();

  // Cada linha tem um select com o catálogo, agrupado por categoria, e a quantidade
  function adicionarLinha() {
    const grupos = new Map();
    for (const item of catalogo) {
      if (!grupos.has(item.categoria)) {
        grupos.set(item.categoria, el("optgroup", { label: item.categoria }));
      }
      grupos
        .get(item.categoria)
        .append(el("option", { value: item.id_item }, `${item.nome} (${item.unidade})`));
    }

    const linha = el(
      "div",
      { class: "linha-item" },
      el(
        "label",
        {},
        "Material",
        el(
          "select",
          { required: "" },
          el("option", { value: "" }, "Selecione o material"),
          ...grupos.values(),
        ),
      ),
      el(
        "label",
        { class: "qtd" },
        "Quantidade",
        el("input", { type: "number", min: "1", step: "1", value: "1", required: "" }),
      ),
      el(
        "button",
        {
          type: "button",
          class: "secundario icone-so",
          title: "Remover material",
          "aria-label": "Remover material",
          onclick: () => removerLinha(linha),
        },
        ico("lixeira"),
      ),
    );
    linhasItens.append(linha);
  }

  function removerLinha(linha) {
    if (linhasItens.children.length === 1) {
      mostrarMensagem(msg, "A doação precisa de pelo menos um material.", "erro");
      return;
    }
    linha.remove();
  }

  botaoAdicionar.addEventListener("click", adicionarLinha);

  // Confere o formulário antes de enviar (a API valida de novo)
  function validar(doacao) {
    if (!doacao.id_doador) return "Selecione o doador.";
    if (!doacao.data_doacao) return "Informe a data da doação.";
    if (doacao.data_doacao > hoje()) return "A data da doação não pode ser no futuro.";
    if (doacao.itens.some((i) => !i.id_item)) return "Selecione o material de cada linha.";
    if (doacao.itens.some((i) => !Number.isInteger(i.quantidade) || i.quantidade < 1)) {
      return "A quantidade deve ser um número inteiro maior que zero.";
    }
    const ids = doacao.itens.map((i) => i.id_item);
    if (new Set(ids).size !== ids.length) return "O mesmo material aparece mais de uma vez.";
    return null;
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const linhas = [...linhasItens.querySelectorAll(".linha-item")];

    // A API espera números inteiros: o valor dos campos é sempre texto, por isso o Number()
    const doacao = {
      id_doador: Number(form.elements.id_doador.value),
      data_doacao: form.elements.data_doacao.value,
      observacao: form.elements.observacao.value.trim(),
      itens: linhas.map((linha) => ({
        id_item: Number(linha.querySelector("select").value),
        quantidade: Number(linha.querySelector("input").value),
      })),
    };
    const erro = validar(doacao);
    if (erro) {
      mostrarMensagem(msg, erro, "erro");
      return;
    }

    botaoSalvar.disabled = true;
    esconderMensagem(msg);
    try {
      const nova = await registrarDoacao(doacao);
      mostrarMensagem(
        msg,
        `Doação nº ${nova.id_doacao} registrada com ${plural(nova.itens.length, "material", "materiais")}. Obrigado!`,
      );
      form.reset();
      form.elements.data_doacao.value = hoje();
      linhasItens.replaceChildren();
      adicionarLinha();
    } catch (erro) {
      mostrarMensagem(msg, erro.message, "erro");
    } finally {
      botaoSalvar.disabled = false;
    }
  });

  // Carrega doadores e catálogo ao mesmo tempo
  try {
    const [doadores, itens] = await Promise.all([listarDoadores(), listarItens()]);
    catalogo = itens;
    if (doadores.length === 0) {
      selectDoador.replaceChildren(el("option", { value: "" }, "Nenhum doador cadastrado"));
      mostrarMensagem(msg, "Cadastre um doador antes de registrar uma doação.", "erro");
      botaoSalvar.disabled = true;
      botaoAdicionar.disabled = true;
      return;
    }
    selectDoador.replaceChildren(
      el("option", { value: "" }, "Selecione o doador"),
      ...doadores.map((doador) => el("option", { value: doador.id_doador }, doador.nome)),
    );
    adicionarLinha();
  } catch (erro) {
    mostrarMensagem(msg, erro.message, "erro");
    botaoSalvar.disabled = true;
    botaoAdicionar.disabled = true;
  }
}

// Tela: listagem de doações
export async function telaDoacoes(app) {
  app.innerHTML = `
    <div class="titulo-tela">
      <div>
        <h1>Doações</h1>
        <p id="resumo" class="subtitulo">Materiais educativos recebidos pelo Instituto.</p>
      </div>
      <a class="botao" href="#/doacoes/nova">${icone("mais")} Registrar doação</a>
    </div>
    <p id="msg" class="mensagem" role="status" hidden></p>
    <ul id="lista-doacoes" class="lista lista-doacoes"></ul>
  `;

  const lista = app.querySelector("#lista-doacoes");
  const resumo = app.querySelector("#resumo");
  const msg = app.querySelector("#msg");

  lista.replaceChildren(estado("Carregando doações...", "carregando"));
  try {
    const doacoes = await listarDoacoes();
    if (doacoes.length === 0) {
      lista.replaceChildren(estado("Nenhuma doação registrada ainda."));
      return;
    }
    const total = doacoes.flatMap((d) => d.itens).reduce((s, i) => s + i.quantidade, 0);
    resumo.textContent = `${plural(doacoes.length, "doação registrada", "doações registradas")} · ${plural(total, "material recebido", "materiais recebidos")}`;
    lista.replaceChildren(...doacoes.map(cartaoDoacao));
  } catch (erro) {
    lista.replaceChildren();
    mostrarMensagem(msg, erro.message, "erro");
  }
}

function cartaoDoacao(doacao) {
  return el(
    "li",
    { class: "cartao doacao" },
    el(
      "div",
      { class: "doacao-topo" },
      el(
        "div",
        { class: "doacao-doador" },
        el("span", { class: "avatar pequeno" }, ico("presente")),
        el("strong", {}, doacao.doador.nome),
      ),
      el(
        "time",
        { datetime: doacao.data_doacao, class: "etiqueta" },
        ico("calendario"),
        formatarData(doacao.data_doacao),
      ),
    ),
    el(
      "ul",
      { class: "itens" },
      ...doacao.itens.map((item) =>
        el(
          "li",
          {},
          el("span", { class: "qtd" }, item.quantidade.toLocaleString("pt-BR")),
          el("span", { class: "item-nome" }, item.nome),
          el("span", { class: "unidade" }, item.unidade),
        ),
      ),
    ),
    doacao.observacao ? el("p", { class: "observacao" }, doacao.observacao) : null,
  );
}
