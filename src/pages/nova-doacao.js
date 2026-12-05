import { listarDoadores, listarItens, registrarDoacao } from "../api.js";
import { cabecalhoPagina } from "../layout.js";
import {
  alerta,
  botao,
  botaoLink,
  campo,
  carregando,
  dataExtensa,
  el,
  erroCampo,
  hoje,
  ico,
  janela,
  numero,
  plural,
  protegerTela,
  vazio,
  quantidadeComUnidade,
  erroCarregamento,
} from "../ui.js";

// Registrar doação: formulário à esquerda e resumo em tempo real à direita
export async function telaNovaDoacao(conteudo, { params }) {
  const area = el("div", {}, carregando("Carregando doadores e materiais..."));
  conteudo.append(
    cabecalhoPagina({
      titulo: "Registrar doação",
      descricao:
        "Informe quem doou, a data e os materiais recebidos. A doação é gravada de uma só vez.",
      acoes: [
        botaoLink("Ver doações", "#/doacoes", { variante: "secundario", icone: "historico" }),
      ],
    }),
    area,
  );

  let doadores;
  let catalogo;
  try {
    [doadores, catalogo] = await Promise.all([listarDoadores(), listarItens()]);
  } catch (erro) {
    area.replaceChildren(erroCarregamento(erro, "Não foi possível carregar o formulário"));
    return;
  }

  if (doadores.length === 0) {
    area.replaceChildren(
      el(
        "section",
        { class: "cartao" },
        vazio({
          icone: "doadores",
          titulo: "Cadastre um doador primeiro",
          texto: "Toda doação precisa estar ligada a um doador cadastrado.",
          acao: botaoLink("Cadastrar doador", "#/doadores?novo=1", { icone: "doador_mais" }),
        }),
      ),
    );
    return;
  }

  const itensPorId = new Map(catalogo.map((i) => [i.id_item, i]));

  // ---------- Campos ----------
  const doador = el(
    "select",
    { class: "selecao", name: "id_doador", required: true },
    el("option", { value: "" }, "Selecione o doador"),
    ...doadores.map((d) => el("option", { value: d.id_doador }, d.nome)),
  );
  const data = el("input", {
    class: "entrada",
    name: "data_doacao",
    type: "date",
    required: true,
    min: "2000-01-01",
    max: hoje(),
  });
  data.value = hoje();
  const observacao = el("textarea", {
    class: "area-texto",
    name: "observacao",
    maxlength: "255",
    rows: "3",
    placeholder: "Ex.: campanha de volta às aulas, entregue na sede",
  });
  const contador = el("span", { class: "ajuda contador", "aria-live": "polite" }, "0/255");
  const linhas = el("ol", { class: "linhas-materiais", "aria-label": "Materiais doados" });
  const erroMateriais = el("div", { id: "erro-materiais" });
  const mensagem = el("div");
  const adicionar = botao("Adicionar material", {
    variante: "secundario",
    icone: "mais",
    class: "btn btn-secundario adicionar-material",
  });
  const registrar = botao("Registrar doação", { icone: "check", type: "submit" });
  const QUANTIDADE_MAXIMA = 100000; // mesmo limite da API
  let enviando = false;
  let salvo = false;
  // Sair da tela com dados preenchidos e não registrados pede confirmação
  protegerTela(() => {
    if (salvo) return false;
    const algumMaterial = lerItens().some((i) => i.id_item);
    const doadorEscolhido = doador.value && doador.value !== String(preSelecionado || "");
    return Boolean(doadorEscolhido || observacao.value.trim() || algumMaterial);
  });

  const preSelecionado = Number(params.get("doador"));
  if (doadores.some((d) => d.id_doador === preSelecionado)) doador.value = String(preSelecionado);
  if (params.toString()) history.replaceState(null, "", "#/doacoes/nova");

  // Uma linha = um material + quantidade. Materiais já escolhidos ficam indisponíveis nas outras linhas.
  function novaLinha() {
    const grupos = new Map();
    for (const item of catalogo) {
      if (!grupos.has(item.categoria))
        grupos.set(item.categoria, el("optgroup", { label: item.categoria }));
      grupos
        .get(item.categoria)
        .append(el("option", { value: item.id_item }, `${item.nome} (${item.unidade})`));
    }
    const indice = linhas.children.length + 1;
    const material = el(
      "select",
      { class: "selecao", required: true, "aria-label": `Material ${indice}` },
      el("option", { value: "" }, "Selecione o material"),
      ...grupos.values(),
    );
    const quantidade = el("input", {
      class: "entrada",
      type: "number",
      min: "1",
      step: "1",
      value: "1",
      inputmode: "numeric",
      required: true,
      "aria-label": `Quantidade do material ${indice}`,
    });
    const unidade = el("span", { class: "unidade-linha" }, "un.");
    const remover = el(
      "button",
      {
        type: "button",
        class: "btn btn-fantasma btn-icone",
        "aria-label": `Remover material ${indice}`,
        title: "Remover material",
      },
      ico("lixeira"),
    );
    const linha = el(
      "li",
      { class: "linha-material" },
      el("span", { class: "linha-numero", "aria-hidden": "true" }, String(indice)),
      material,
      el("div", { class: "quantidade" }, quantidade, unidade),
      remover,
    );
    material.addEventListener("change", () => {
      unidade.textContent = itensPorId.get(Number(material.value))?.unidade ?? "un.";
      material.removeAttribute("aria-invalid");
      atualizar();
    });
    quantidade.addEventListener("input", () => {
      quantidade.removeAttribute("aria-invalid");
      atualizar();
    });
    remover.addEventListener("click", () => {
      if (linhas.children.length === 1) {
        material.value = "";
        quantidade.value = "1";
        unidade.textContent = "un.";
      } else {
        const anterior = linha.previousElementSibling ?? linha.nextElementSibling;
        linha.remove();
        renumerar();
        anterior?.querySelector("select")?.focus();
      }
      atualizar();
    });
    linhas.append(linha);
    atualizar();
    return material;
  }

  function renumerar() {
    [...linhas.children].forEach((linha, i) => {
      linha.querySelector(".linha-numero").textContent = String(i + 1);
      linha.querySelector("select").setAttribute("aria-label", `Material ${i + 1}`);
      linha.querySelector("input").setAttribute("aria-label", `Quantidade do material ${i + 1}`);
      linha.querySelector("button").setAttribute("aria-label", `Remover material ${i + 1}`);
    });
  }

  function lerItens() {
    return [...linhas.children].map((linha) => ({
      id_item: Number(linha.querySelector("select").value),
      quantidade: Number(linha.querySelector("input").value),
    }));
  }

  // ---------- Resumo em tempo real ----------
  const resumo = el("aside", { class: "cartao resumo-doacao", "aria-labelledby": "titulo-resumo" });
  function atualizar() {
    const itens = lerItens().filter((i) => i.id_item);
    const escolhidos = new Set(itens.map((i) => i.id_item));
    // Desabilita nas outras linhas os materiais já escolhidos
    for (const linha of linhas.children) {
      const select = linha.querySelector("select");
      for (const opcao of select.querySelectorAll("option[value]")) {
        if (!opcao.value) continue;
        opcao.disabled = escolhidos.has(Number(opcao.value)) && select.value !== opcao.value;
      }
    }
    adicionar.disabled = linhas.children.length >= catalogo.length;
    contador.textContent = `${observacao.value.length}/255`;

    const total = itens.reduce(
      (s, i) => s + (Number.isInteger(i.quantidade) && i.quantidade > 0 ? i.quantidade : 0),
      0,
    );
    const categorias = [...new Set(itens.map((i) => itensPorId.get(i.id_item)?.categoria))];
    const nomeDoador = doador.selectedOptions[0]?.value
      ? doador.selectedOptions[0].textContent
      : null;
    resumo.replaceChildren(
      el(
        "div",
        { class: "cartao-cabeca" },
        el("h2", { id: "titulo-resumo" }, "Resumo da doação"),
        el("span", { class: "caixa-icone ambar" }, ico("presente")),
      ),
      el(
        "div",
        { class: "cartao-corpo" },
        el(
          "dl",
          { class: "lista-dados" },
          el(
            "div",
            {},
            el("dt", {}, "Doador"),
            el("dd", {}, nomeDoador ?? el("span", { class: "texto-vazio" }, "Não selecionado")),
          ),
          el(
            "div",
            {},
            el("dt", {}, "Data"),
            el("dd", {}, data.value ? dataExtensa(data.value) : "—"),
          ),
          el(
            "div",
            {},
            el("dt", {}, "Tipos de material"),
            el("dd", { class: "numero" }, numero(itens.length)),
          ),
          el(
            "div",
            { class: "destaque-total" },
            el("dt", {}, "Total de materiais"),
            el("dd", { class: "numero" }, numero(total)),
          ),
        ),
        categorias.length
          ? el(
              "div",
              { class: "selos" },
              ...categorias.map((c) => el("span", { class: "selo selo-primario" }, c)),
            )
          : el("p", { class: "texto-vazio" }, "Escolha os materiais para ver as categorias."),
        itens.length
          ? el(
              "ul",
              { class: "resumo-itens" },
              ...lerItens()
                .filter((i) => i.id_item)
                .map((i) => {
                  const item = itensPorId.get(i.id_item);
                  return el(
                    "li",
                    {},
                    el("span", {}, item.nome),
                    el(
                      "strong",
                      { class: "numero" },
                      quantidadeComUnidade(i.quantidade || 0, item.unidade),
                    ),
                  );
                }),
            )
          : null,
      ),
    );
  }

  const form = el(
    "form",
    { class: "cartao formulario-doacao", novalidate: true, "aria-label": "Dados da doação" },
    el(
      "div",
      { class: "cartao-corpo formulario" },
      mensagem,
      el(
        "div",
        { class: "grade-campos" },
        campo({ rotulo: "Doador", controle: doador, obrigatorio: true }),
        campo({ rotulo: "Data da doação", controle: data, obrigatorio: true }),
      ),
      el(
        "fieldset",
        { class: "grupo-materiais", "aria-describedby": "erro-materiais" },
        el(
          "legend",
          {},
          "Materiais doados",
          el("span", { class: "obrigatorio", "aria-hidden": "true" }, "*"),
        ),
        el(
          "p",
          { class: "ajuda" },
          "Cada material aparece uma vez por doação. Para mais unidades, aumente a quantidade.",
        ),
        linhas,
        erroMateriais,
        adicionar,
      ),
      el(
        "div",
        { class: "campo-com-contador" },
        campo({ rotulo: "Observação", controle: observacao, opcional: true }),
        contador,
      ),
    ),
    el(
      "div",
      { class: "janela-acoes form-acoes" },
      botaoLink("Cancelar", "#/doacoes", { variante: "secundario" }),
      registrar,
    ),
  );

  area.replaceChildren(el("div", { class: "layout-registro" }, form, resumo));

  adicionar.addEventListener("click", () => novaLinha().focus());
  doador.addEventListener("change", () => {
    erroCampo(doador, "");
    atualizar();
  });
  data.addEventListener("input", () => {
    erroCampo(data, "");
    atualizar();
  });
  observacao.addEventListener("input", atualizar);
  novaLinha();

  // ---------- Envio ----------
  function validar(doacao) {
    let ok = true;
    erroMateriais.replaceChildren();
    if (!doacao.id_doador) {
      erroCampo(doador, "Selecione quem fez a doação.");
      ok = false;
    }
    if (!doacao.data_doacao) {
      erroCampo(data, "Informe a data da doação.");
      ok = false;
    } else if (doacao.data_doacao > hoje()) {
      erroCampo(data, "A data da doação não pode estar no futuro.");
      ok = false;
    } else if (doacao.data_doacao < "2000-01-01") {
      erroCampo(data, "A data da doação deve ser a partir de 01/01/2000.");
      ok = false;
    }
    const problemas = [];
    doacao.itens.forEach((item, i) => {
      const linha = linhas.children[i];
      const select = linha.querySelector("select");
      const qtd = linha.querySelector("input");
      select.toggleAttribute("aria-invalid", !item.id_item);
      const qtdInvalida =
        !Number.isInteger(item.quantidade) ||
        item.quantidade < 1 ||
        item.quantidade > QUANTIDADE_MAXIMA;
      qtd.toggleAttribute("aria-invalid", qtdInvalida);
      if (!item.id_item) problemas.push(`Linha ${i + 1}: selecione o material.`);
      if (qtdInvalida)
        problemas.push(
          `Linha ${i + 1}: a quantidade deve ser um número inteiro entre 1 e ${numero(QUANTIDADE_MAXIMA)}.`,
        );
    });
    for (const elemento of linhas.querySelectorAll("[aria-invalid]"))
      elemento.setAttribute("aria-invalid", "true");
    if (problemas.length) {
      erroMateriais.replaceChildren(alerta(problemas.join(" "), "erro"));
      ok = false;
    }
    return ok;
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem.replaceChildren();
    const doacao = {
      id_doador: Number(doador.value),
      data_doacao: data.value,
      observacao: observacao.value.trim(),
      itens: lerItens(),
    };
    if (!validar(doacao)) {
      form.querySelector("[aria-invalid='true']")?.focus();
      return;
    }
    if (enviando) return; // evita registro duplicado com Enter ou clique repetido
    enviando = true;
    registrar.disabled = true;
    registrar.classList.add("carregando");
    try {
      const nova = await registrarDoacao(doacao);
      salvo = true; // a janela de confirmação já informa o sucesso; sem notificação repetida
      confirmarSucesso(nova, doador.selectedOptions[0].textContent);
    } catch (erro) {
      mensagem.replaceChildren(alerta(erro.message, "erro", "A doação não foi registrada"));
      mensagem.scrollIntoView({ block: "center", behavior: "smooth" });
    } finally {
      enviando = false;
      registrar.disabled = false;
      registrar.classList.remove("carregando");
    }
  });

  function reiniciar() {
    salvo = false;
    form.reset();
    data.value = hoje();
    linhas.replaceChildren();
    novaLinha();
    doador.focus();
  }

  // Confirmação com resumo e próximos passos
  function confirmarSucesso(nova, nomeDoador) {
    const total = nova.itens.reduce((s, i) => s + i.quantidade, 0);
    const dialogo = janela({
      titulo: "Doação registrada",
      conteudo: el(
        "div",
        { class: "sucesso-doacao" },
        el("span", { class: "janela-icone sucesso" }, ico("ok")),
        el("h2", {}, `Doação nº ${nova.id_doacao} registrada`),
        el("p", {}, `${nomeDoador} · ${dataExtensa(nova.data_doacao)}`),
        el(
          "ul",
          { class: "resumo-itens" },
          ...nova.itens.map((i) => {
            const item = itensPorId.get(i.id_item);
            return el(
              "li",
              {},
              el("span", {}, item.nome),
              el("strong", { class: "numero" }, quantidadeComUnidade(i.quantidade, item.unidade)),
            );
          }),
        ),
        el(
          "p",
          { class: "total-sucesso" },
          `Total: ${plural(total, "material", "materiais")}. Obrigado por registrar!`,
        ),
      ),
      acoes: [
        botao("Registrar outra", {
          variante: "secundario",
          icone: "mais",
          onclick: () => {
            dialogo.close();
            reiniciar();
          },
        }),
        botaoLink("Ver doação", `#/doacoes?id=${nova.id_doacao}`, { icone: "seta" }),
      ],
    });
    dialogo.querySelector("a")?.focus();
  }
}
