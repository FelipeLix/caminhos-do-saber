import {
  atualizarDoador,
  criarDoador,
  excluirDoador,
  listarDoacoes,
  listarDoadores,
} from "../api.js";
import { resumoPorDoador, totalMateriais } from "../dados.js";
import { cabecalhoPagina } from "../layout.js";
import {
  alerta,
  avisar,
  botao,
  botaoLink,
  campo,
  carregando,
  confirmar,
  dataExtensa,
  dataHora,
  el,
  erroCampo,
  ico,
  iniciais,
  menuAcoes,
  normalizar,
  notificar,
  numero,
  painelLateral,
  plural,
  vazio,
  erroCarregamento,
} from "../ui.js";

const POR_PAGINA = 8;
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ORDENACOES = {
  nome: { rotulo: "Nome (A–Z)", comparar: (a, b) => a.nome.localeCompare(b.nome, "pt-BR") },
  nome_desc: { rotulo: "Nome (Z–A)", comparar: (a, b) => b.nome.localeCompare(a.nome, "pt-BR") },
  materiais: {
    rotulo: "Mais materiais doados",
    comparar: (a, b) => b.resumo.materiais - a.resumo.materiais,
  },
  recente: {
    rotulo: "Doação mais recente",
    comparar: (a, b) => (b.resumo.ultima ?? "").localeCompare(a.resumo.ultima ?? ""),
  },
  cadastro: {
    rotulo: "Cadastro mais recente",
    comparar: (a, b) => b.data_cadastro.localeCompare(a.data_cadastro) || b.id_doador - a.id_doador,
  },
};

const FILTROS = {
  todos: { rotulo: "Todos os doadores", aceita: () => true },
  com: { rotulo: "Com doações", aceita: (d) => d.resumo.doacoes > 0 },
  sem: { rotulo: "Sem doações", aceita: (d) => d.resumo.doacoes === 0 },
  sem_email: { rotulo: "Sem e-mail", aceita: (d) => !d.email },
};

const RESUMO_VAZIO = { doacoes: 0, materiais: 0, ultima: null, categorias: new Map() };

export async function telaDoadores(conteudo, { params }) {
  const estado = { busca: "", filtro: "todos", ordem: "nome", pagina: 1 };
  let doadores = [];
  let doacoes = [];

  const indicadores = el("div", { class: "grade-indicadores compacta" });
  const corpoLista = el("div", {}, carregando("Carregando doadores..."));
  const busca = el("input", {
    class: "entrada",
    type: "search",
    placeholder: "Buscar por nome, e-mail ou telefone",
    "aria-label": "Buscar doadores",
  });
  const filtro = el(
    "select",
    { class: "selecao", "aria-label": "Filtrar doadores" },
    ...Object.entries(FILTROS).map(([v, f]) => el("option", { value: v }, f.rotulo)),
  );
  const ordem = el(
    "select",
    { class: "selecao", "aria-label": "Ordenar doadores" },
    ...Object.entries(ORDENACOES).map(([v, o]) => el("option", { value: v }, o.rotulo)),
  );

  conteudo.append(
    cabecalhoPagina({
      titulo: "Doadores",
      descricao: "Pessoas e empresas que doam materiais educativos ao Instituto.",
      acoes: [botao("Novo doador", { icone: "doador_mais", onclick: () => abrirFormulario() })],
    }),
    indicadores,
    el(
      "section",
      { class: "cartao", "aria-label": "Lista de doadores" },
      el(
        "div",
        { class: "barra-ferramentas" },
        el("div", { class: "busca com-icone" }, ico("busca"), busca),
        filtro,
        ordem,
      ),
      corpoLista,
    ),
  );

  async function carregar() {
    try {
      [doadores, doacoes] = await Promise.all([listarDoadores(), listarDoacoes()]);
    } catch (erro) {
      corpoLista.replaceChildren(
        el(
          "div",
          { class: "cartao-corpo" },
          erroCarregamento(erro, "Não foi possível carregar os doadores"),
        ),
      );
      return false;
    }
    const resumos = resumoPorDoador(doacoes);
    for (const d of doadores) d.resumo = resumos.get(d.id_doador) ?? RESUMO_VAZIO;
    desenharIndicadores();
    desenhar();
    return true;
  }

  function desenharIndicadores() {
    const comDoacao = doadores.filter((d) => d.resumo.doacoes > 0).length;
    const materiais = doadores.reduce((s, d) => s + d.resumo.materiais, 0);
    indicadores.replaceChildren(
      miniIndicador("doadores", "Cadastrados", numero(doadores.length)),
      miniIndicador("ok", "Com doações", numero(comDoacao), "verde"),
      miniIndicador("relogio", "Ainda sem doação", numero(doadores.length - comDoacao), "ambar"),
      miniIndicador("caixa", "Materiais doados", numero(materiais)),
    );
  }

  function desenhar() {
    const termo = normalizar(estado.busca.trim());
    const filtrados = doadores
      .filter(FILTROS[estado.filtro].aceita)
      .filter(
        (d) =>
          !termo || [d.nome, d.email, d.telefone].some((c) => c && normalizar(c).includes(termo)),
      )
      .sort(ORDENACOES[estado.ordem].comparar);

    if (doadores.length === 0) {
      corpoLista.replaceChildren(
        vazio({
          icone: "doadores",
          titulo: "Nenhum doador cadastrado",
          texto: "Cadastre a primeira pessoa ou empresa que doa materiais ao Instituto.",
          acao: botao("Cadastrar doador", {
            icone: "doador_mais",
            onclick: () => abrirFormulario(),
          }),
        }),
      );
      return;
    }
    if (filtrados.length === 0) {
      corpoLista.replaceChildren(
        vazio({
          icone: "busca",
          titulo: "Nenhum doador encontrado",
          texto: "Nenhum doador corresponde à busca e ao filtro escolhidos.",
          acao: botao("Limpar busca e filtro", { variante: "secundario", onclick: limparFiltros }),
        }),
      );
      return;
    }

    const paginas = Math.ceil(filtrados.length / POR_PAGINA);
    estado.pagina = Math.min(estado.pagina, paginas);
    const inicio = (estado.pagina - 1) * POR_PAGINA;
    const pagina = filtrados.slice(inicio, inicio + POR_PAGINA);

    const tabela = el(
      "table",
      { class: "tabela tabela-responsiva" },
      el("caption", { class: "sr-only" }, "Doadores cadastrados"),
      el(
        "thead",
        {},
        el(
          "tr",
          {},
          el("th", { scope: "col" }, "Doador"),
          el("th", { scope: "col" }, "Contato"),
          el("th", { scope: "col", class: "num" }, "Doações"),
          el("th", { scope: "col", class: "num" }, "Materiais"),
          el("th", { scope: "col" }, "Última doação"),
          el("th", { scope: "col", class: "acoes-col" }, el("span", { class: "sr-only" }, "Ações")),
        ),
      ),
      el("tbody", {}, ...pagina.map(linhaDoador)),
    );

    corpoLista.replaceChildren(
      el("div", { class: "tabela-envolve" }, tabela),
      el(
        "div",
        { class: "paginacao" },
        el(
          "span",
          { role: "status" },
          `Mostrando ${inicio + 1}–${inicio + pagina.length} de ${plural(filtrados.length, "doador", "doadores")}`,
        ),
        paginas > 1
          ? el(
              "div",
              { class: "acoes" },
              botao("Anterior", {
                variante: "secundario",
                tamanho: "sm",
                icone: "chevron_esq",
                disabled: estado.pagina === 1,
                onclick: () => irPara(estado.pagina - 1),
              }),
              el("span", { class: "pagina-atual" }, `Página ${estado.pagina} de ${paginas}`),
              botao("Próxima", {
                variante: "secundario",
                tamanho: "sm",
                icone: "chevron_dir",
                disabled: estado.pagina === paginas,
                onclick: () => irPara(estado.pagina + 1),
              }),
            )
          : null,
      ),
    );
  }

  function irPara(pagina) {
    estado.pagina = pagina;
    desenhar();
    corpoLista.querySelector("table")?.focus?.();
  }

  function limparFiltros() {
    estado.busca = "";
    estado.filtro = "todos";
    busca.value = "";
    filtro.value = "todos";
    desenhar();
    busca.focus();
  }

  function linhaDoador(d) {
    return el(
      "tr",
      {},
      el(
        "td",
        { class: "col-principal" },
        el(
          "button",
          { type: "button", class: "botao-linha celula-pessoa", onclick: () => abrirDetalhes(d) },
          el("span", { class: "avatar" }, iniciais(d.nome)),
          el(
            "span",
            {},
            el("strong", {}, d.nome),
            el("span", { class: "sub" }, `Cadastrado em ${dataExtensa(d.data_cadastro)}`),
          ),
        ),
      ),
      el(
        "td",
        { "data-rotulo": "Contato" },
        el(
          "span",
          { class: "contato" },
          el("span", {}, d.email ?? el("span", { class: "texto-vazio" }, "sem e-mail")),
          el("span", { class: "sub" }, d.telefone ?? "sem telefone"),
        ),
      ),
      el("td", { class: "num", "data-rotulo": "Doações" }, numero(d.resumo.doacoes)),
      el("td", { class: "num", "data-rotulo": "Materiais" }, numero(d.resumo.materiais)),
      el(
        "td",
        { "data-rotulo": "Última doação" },
        d.resumo.ultima
          ? dataExtensa(d.resumo.ultima)
          : el("span", { class: "selo" }, "Ainda não doou"),
      ),
      el(
        "td",
        { class: "acoes-col" },
        menuAcoes(
          [
            { texto: "Ver detalhes", icone: "info", acao: () => abrirDetalhes(d) },
            { texto: "Editar", icone: "editar", acao: () => abrirFormulario(d) },
            {
              texto: "Registrar doação",
              icone: "presente",
              acao: () => (location.hash = `#/doacoes/nova?doador=${d.id_doador}`),
            },
            "separador",
            { texto: "Excluir", icone: "lixeira", perigo: true, acao: () => excluir(d) },
          ],
          `Ações para ${d.nome}`,
        ),
      ),
    );
  }

  // ---------- Formulário (cadastro e edição) em painel lateral ----------
  function abrirFormulario(doador) {
    const editando = Boolean(doador);
    const nome = el("input", {
      class: "entrada",
      name: "nome",
      maxlength: "150",
      autocomplete: "name",
      required: true,
      placeholder: "Nome da pessoa ou empresa",
    });
    const email = el("input", {
      class: "entrada",
      name: "email",
      type: "email",
      maxlength: "100",
      autocomplete: "email",
      placeholder: "nome@exemplo.com",
    });
    const telefone = el("input", {
      class: "entrada",
      name: "telefone",
      type: "tel",
      maxlength: "20",
      autocomplete: "tel",
      placeholder: "(11) 90000-0000",
    });
    nome.value = doador?.nome ?? "";
    email.value = doador?.email ?? "";
    telefone.value = doador?.telefone ?? "";
    // Valores iniciais: fechar o painel depois de mudar algo pede confirmação
    const inicial = [nome.value, email.value, telefone.value].join("\u0000");
    const alterado = () => [nome.value, email.value, telefone.value].join("\u0000") !== inicial;
    let enviando = false;
    const mensagem = el("div");
    const salvar = botao(editando ? "Salvar alterações" : "Cadastrar doador", {
      icone: "check",
      type: "submit",
      form: "form-doador",
    });

    const form = el(
      "form",
      { class: "formulario", id: "form-doador", novalidate: true },
      mensagem,
      campo({ rotulo: "Nome", controle: nome, obrigatorio: true }),
      campo({
        rotulo: "E-mail",
        controle: email,
        opcional: true,
        ajuda: "Usado apenas para contato sobre doações.",
      }),
      campo({ rotulo: "Telefone", controle: telefone, opcional: true }),
      el(
        "p",
        { class: "ajuda" },
        "Cadastre somente o necessário. Não registre CPF, endereço ou outros dados pessoais.",
      ),
    );

    const painel = painelLateral({
      titulo: editando ? "Editar doador" : "Novo doador",
      subtitulo: editando ? doador.nome : "Preencha os dados de contato do doador.",
      conteudo: form,
      alterado,
      rodape: [
        botao("Cancelar", {
          variante: "secundario",
          onclick: () => void painel.pedirFechamento(),
        }),
        salvar,
      ],
    });
    nome.focus();

    for (const c of [nome, email, telefone]) c.addEventListener("input", () => erroCampo(c, ""));

    form.addEventListener("submit", async (evento) => {
      evento.preventDefault();
      mensagem.replaceChildren();
      const dados = {
        nome: nome.value.trim(),
        email: email.value.trim(),
        telefone: telefone.value.trim(),
      };
      let valido = true;
      if (!dados.nome) {
        erroCampo(nome, "Informe o nome do doador.");
        valido = false;
      }
      if (dados.email && !FORMATO_EMAIL.test(dados.email)) {
        erroCampo(email, "Informe um e-mail válido, como nome@exemplo.com.");
        valido = false;
      }
      if (!valido) return void form.querySelector("[aria-invalid='true']")?.focus();
      if (enviando) return; // evita dois cadastros iguais com Enter ou clique repetido
      enviando = true;

      salvar.disabled = true;
      salvar.classList.add("carregando");
      try {
        if (editando) await atualizarDoador(doador.id_doador, dados);
        else await criarDoador(dados);
        painel.close();
        notificar(
          editando ? `Dados de ${dados.nome} atualizados.` : `${dados.nome} foi cadastrado.`,
        );
        await carregar();
      } catch (erro) {
        if (erro.status === 409) erroCampo(email, erro.message);
        else mensagem.replaceChildren(alerta(erro.message, "erro"));
        form.querySelector("[aria-invalid='true']")?.focus();
      } finally {
        enviando = false;
        salvar.disabled = false;
        salvar.classList.remove("carregando");
      }
    });
  }

  // ---------- Detalhes do doador ----------
  function abrirDetalhes(d) {
    const historico = doacoes.filter((x) => x.doador.id_doador === d.id_doador);
    const categorias = [...d.resumo.categorias].sort((a, b) => b[1] - a[1]);
    const conteudoDetalhes = el(
      "div",
      { class: "detalhes" },
      el(
        "div",
        { class: "detalhes-topo" },
        el("span", { class: "avatar avatar-lg" }, iniciais(d.nome)),
        el(
          "div",
          {},
          el("h3", {}, d.nome),
          el("p", {}, `Cadastrado em ${dataHora(d.data_cadastro)}`),
        ),
      ),
      el(
        "dl",
        { class: "lista-dados" },
        el(
          "div",
          {},
          el("dt", {}, ico("email"), "E-mail"),
          el("dd", {}, d.email ?? "Não informado"),
        ),
        el(
          "div",
          {},
          el("dt", {}, ico("telefone"), "Telefone"),
          el("dd", {}, d.telefone ?? "Não informado"),
        ),
      ),
      el(
        "div",
        { class: "mini-indicadores" },
        el(
          "div",
          {},
          el("strong", { class: "numero" }, numero(d.resumo.doacoes)),
          el("span", {}, d.resumo.doacoes === 1 ? "doação" : "doações"),
        ),
        el(
          "div",
          {},
          el("strong", { class: "numero" }, numero(d.resumo.materiais)),
          el("span", {}, "materiais"),
        ),
        el(
          "div",
          {},
          el("strong", {}, d.resumo.ultima ? dataExtensa(d.resumo.ultima) : "—"),
          el("span", {}, "última doação"),
        ),
      ),
      categorias.length
        ? el(
            "section",
            {},
            el("h4", { class: "subtitulo-secao" }, "Categorias doadas"),
            el(
              "div",
              { class: "selos" },
              ...categorias.map(([c, q]) =>
                el("span", { class: "selo selo-primario" }, `${c} · ${numero(q)}`),
              ),
            ),
          )
        : null,
      el(
        "section",
        {},
        el("h4", { class: "subtitulo-secao" }, "Histórico de doações"),
        historico.length
          ? el(
              "ul",
              { class: "historico" },
              ...historico.map((x) =>
                el(
                  "li",
                  {},
                  el(
                    "a",
                    { href: `#/doacoes?id=${x.id_doacao}` },
                    el("strong", {}, dataExtensa(x.data_doacao)),
                    el(
                      "span",
                      {},
                      `${plural(totalMateriais(x), "material", "materiais")} · Doação nº ${x.id_doacao}`,
                    ),
                  ),
                  el("p", {}, x.itens.map((i) => `${numero(i.quantidade)} ${i.nome}`).join(", ")),
                ),
              ),
            )
          : el("p", { class: "texto-vazio" }, "Este doador ainda não tem doações registradas."),
      ),
    );

    const painel = painelLateral({
      titulo: "Detalhes do doador",
      subtitulo: d.resumo.doacoes
        ? plural(d.resumo.doacoes, "doação registrada", "doações registradas")
        : "Nenhuma doação registrada",
      conteudo: conteudoDetalhes,
      rodape: [
        botao("Excluir", {
          variante: "fantasma",
          icone: "lixeira",
          class: "btn btn-fantasma texto-perigo",
          onclick: () => {
            painel.close();
            void excluir(d);
          },
        }),
        botao("Editar", {
          variante: "secundario",
          icone: "editar",
          onclick: () => {
            painel.close();
            abrirFormulario(d);
          },
        }),
        botaoLink("Registrar doação", `#/doacoes/nova?doador=${d.id_doador}`, {
          icone: "presente",
        }),
      ],
    });
  }

  // ---------- Exclusão ----------
  async function excluir(d) {
    if (d.resumo.doacoes > 0) {
      avisar({
        titulo: "Este doador não pode ser excluído",
        texto: `${d.nome} tem ${plural(d.resumo.doacoes, "doação registrada", "doações registradas")}. Para manter o histórico de doações correto, doadores com doações não podem ser excluídos. Você ainda pode editar os dados de contato.`,
        icone: "cadeado",
      });
      return;
    }
    const ok = await confirmar({
      titulo: `Excluir ${d.nome}?`,
      texto: "O cadastro será removido definitivamente. Esta ação não pode ser desfeita.",
      botaoConfirmar: "Excluir doador",
    });
    if (!ok) return;
    try {
      await excluirDoador(d.id_doador);
      notificar(`${d.nome} foi excluído.`);
      await carregar();
    } catch (erro) {
      notificar(erro.message, "erro");
      await carregar();
    }
  }

  busca.addEventListener("input", () => {
    estado.busca = busca.value;
    estado.pagina = 1;
    desenhar();
  });
  filtro.addEventListener("change", () => {
    estado.filtro = filtro.value;
    estado.pagina = 1;
    desenhar();
  });
  ordem.addEventListener("change", () => {
    estado.ordem = ordem.value;
    desenhar();
  });

  const ok = await carregar();
  // Atalhos vindos de outras telas: ?novo=1 abre o cadastro, ?id=N abre os detalhes
  if (ok && params.get("novo")) abrirFormulario();
  const id = Number(params.get("id"));
  const alvo = ok && id ? doadores.find((d) => d.id_doador === id) : null;
  if (alvo) abrirDetalhes(alvo);
  if (params.toString()) history.replaceState(null, "", "#/doadores");
}

function miniIndicador(icone, rotulo, valor, cor = "") {
  return el(
    "div",
    { class: "indicador indicador-mini cartao" },
    el("span", { class: `caixa-icone ${cor}` }, ico(icone)),
    el(
      "div",
      { class: "indicador-texto" },
      el("span", { class: "indicador-rotulo" }, rotulo),
      el("strong", { class: "indicador-valor numero" }, valor),
    ),
  );
}
