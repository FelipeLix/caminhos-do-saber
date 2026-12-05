import { buscarPerfil, dadosSessao } from "../api.js";
import { VERSAO } from "../config.js";
import { cabecalhoPagina } from "../layout.js";
import { lerPreferencias, restaurarPreferencias, salvarPreferencia } from "../preferencias.js";
import { alerta, botao, carregando, dataHora, el, ico, iniciais, notificar } from "../ui.js";

const ABAS = [
  ["perfil", "Meu perfil", "usuario"],
  ["preferencias", "Preferências", "engrenagem"],
  ["sessao", "Sessão e segurança", "escudo"],
  ["privacidade", "Privacidade", "cadeado"],
];

export async function telaConfiguracoes(conteudo, { params, sair }) {
  const abaInicial = ABAS.some(([c]) => c === params.get("aba")) ? params.get("aba") : "perfil";
  const lista = el("div", {
    class: "abas",
    role: "tablist",
    "aria-label": "Seções das configurações",
    "aria-orientation": "vertical",
  });
  const painel = el("div", { class: "aba-painel", role: "tabpanel", tabindex: "0" });
  let relogio;

  function selecionar(chave, focar = false) {
    clearInterval(relogio);
    for (const b of lista.children) {
      const ativa = b.dataset.aba === chave;
      b.setAttribute("aria-selected", String(ativa));
      b.tabIndex = ativa ? 0 : -1;
      if (ativa && focar) b.focus();
    }
    painel.setAttribute("aria-labelledby", `aba-${chave}`);
    history.replaceState(null, "", `#/configuracoes${chave === "perfil" ? "" : `?aba=${chave}`}`);
    painel.replaceChildren();
    void PAINEIS[chave](painel);
  }

  for (const [chave, texto, icone] of ABAS) {
    lista.append(
      el(
        "button",
        {
          type: "button",
          role: "tab",
          id: `aba-${chave}`,
          "data-aba": chave,
          "aria-controls": "painel-config",
          onclick: () => selecionar(chave),
        },
        ico(icone),
        el("span", {}, texto),
      ),
    );
  }
  painel.id = "painel-config";
  // Setas do teclado navegam entre as abas
  lista.addEventListener("keydown", (evento) => {
    const botoes = [...lista.children];
    const atual = botoes.indexOf(document.activeElement);
    const mapa = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (!(evento.key in mapa) || atual < 0) return;
    evento.preventDefault();
    const proxima = botoes.at((atual + mapa[evento.key]) % botoes.length);
    selecionar(proxima.dataset.aba, true);
  });

  // ---------- Perfil ----------
  async function painelPerfil(alvo) {
    alvo.append(carregando("Carregando perfil..."));
    let perfil;
    try {
      perfil = await buscarPerfil();
    } catch (erro) {
      alvo.replaceChildren(alerta(erro.message, "erro"));
      return;
    }
    alvo.replaceChildren(
      secao(
        "Meu perfil",
        "Dados do voluntário autenticado, vindos do banco de dados.",
        el(
          "div",
          { class: "perfil-topo" },
          el("span", { class: "avatar avatar-lg" }, iniciais(perfil.nome)),
          el(
            "div",
            {},
            el("strong", {}, perfil.nome),
            el("span", {}, perfil.email),
            el("span", { class: "selo selo-primario" }, ico("usuario"), "Voluntário"),
          ),
        ),
        el(
          "dl",
          { class: "lista-dados" },
          el("div", {}, el("dt", {}, "Nome"), el("dd", {}, perfil.nome)),
          el("div", {}, el("dt", {}, "E-mail de acesso"), el("dd", {}, perfil.email)),
          el("div", {}, el("dt", {}, "Conta criada em"), el("dd", {}, dataHora(perfil.criado_em))),
          el(
            "div",
            {},
            el("dt", {}, "Perfil de acesso"),
            el("dd", {}, "Voluntário: acesso completo à gestão de doadores e doações"),
          ),
        ),
        alerta(
          "Nesta versão, nome, e-mail e senha não podem ser alterados pela interface. A senha de demonstração é definida no script do banco (database/seed.sql).",
          "info",
        ),
        el(
          "div",
          { class: "acoes-secao" },
          botao("Sair do sistema", { variante: "secundario", icone: "sair", onclick: sair }),
        ),
      ),
    );
  }

  // ---------- Preferências ----------
  function painelPreferencias(alvo) {
    const prefs = lerPreferencias();
    const opcoesTema = el("div", {
      class: "opcoes-tema",
      role: "radiogroup",
      "aria-label": "Tema",
    });
    for (const [valor, rotulo, icone, texto] of [
      ["claro", "Claro", "sol", "Padrão do sistema, com fundo em tons de papel."],
      ["escuro", "Escuro", "lua", "Menos brilho, ideal para ambientes com pouca luz."],
      ["auto", "Automático", "monitor", "Segue o tema do seu sistema operacional."],
    ]) {
      opcoesTema.append(
        el(
          "button",
          {
            type: "button",
            role: "radio",
            class: "opcao-tema",
            "aria-checked": String(prefs.tema === valor),
            onclick: (evento) => {
              salvarPreferencia("tema", valor);
              for (const b of opcoesTema.children)
                b.setAttribute("aria-checked", String(b === evento.currentTarget));
              notificar(`Tema ${rotulo.toLowerCase()} aplicado.`);
            },
          },
          el(
            "span",
            { class: `previa-tema previa-${valor}`, "aria-hidden": "true" },
            el("span"),
            el("span"),
          ),
          el(
            "span",
            { class: "opcao-texto" },
            el("strong", {}, ico(icone), rotulo),
            el("span", {}, texto),
          ),
        ),
      );
    }

    const menu = interruptor(
      "Manter o menu lateral recolhido",
      "Mostra só os ícones do menu em telas grandes, deixando mais espaço para o conteúdo.",
      prefs.menuRecolhido,
      (valor) => {
        salvarPreferencia("menuRecolhido", valor);
        document.querySelector(".app")?.classList.toggle("recolhido", valor);
      },
    );

    const visao = el(
      "select",
      {
        class: "selecao",
        id: "pref-visao",
        onchange: (e) => {
          salvarPreferencia("visualizacaoDoacoes", e.target.value);
          notificar("Preferência salva.");
        },
      },
      el("option", { value: "lista" }, "Lista"),
      el("option", { value: "cartoes" }, "Cartões"),
    );
    visao.value = prefs.visualizacaoDoacoes;

    alvo.append(
      secao(
        "Aparência",
        "Escolha como o sistema aparece para você. As preferências ficam salvas neste navegador.",
        opcoesTema,
      ),
      secao(
        "Interface",
        null,
        menu,
        el(
          "div",
          { class: "campo campo-linha" },
          el(
            "label",
            { for: "pref-visao" },
            "Visualização padrão das doações",
            el("span", { class: "ajuda" }, "Forma como a central de doações abre."),
          ),
          visao,
        ),
      ),
      el(
        "div",
        { class: "acoes-secao" },
        botao("Restaurar padrões", {
          variante: "secundario",
          icone: "historico",
          onclick: () => {
            restaurarPreferencias();
            document.querySelector(".app")?.classList.remove("recolhido");
            notificar("Preferências restauradas.");
            selecionar("preferencias");
          },
        }),
      ),
    );
  }

  // ---------- Sessão e segurança ----------
  function painelSessao(alvo) {
    const sessao = dadosSessao();
    const restante = el("strong", { class: "numero" });
    const atualizarRestante = () => {
      const ms = sessao ? sessao.expiraEm - Date.now() : 0;
      const horas = Math.floor(ms / 3600000);
      const minutos = Math.floor((ms % 3600000) / 60000);
      restante.textContent =
        ms > 0 ? `${horas} h ${String(minutos).padStart(2, "0")} min` : "expirada";
    };
    atualizarRestante();
    relogio = setInterval(atualizarRestante, 30000);

    alvo.append(
      secao(
        "Sessão atual",
        "Informações da sessão aberta neste navegador.",
        el(
          "dl",
          { class: "lista-dados" },
          el(
            "div",
            {},
            el("dt", {}, "Iniciada em"),
            el("dd", {}, sessao ? sessao.emitidaEm.toLocaleString("pt-BR") : "—"),
          ),
          el(
            "div",
            {},
            el("dt", {}, "Expira em"),
            el("dd", {}, sessao ? sessao.expiraEm.toLocaleString("pt-BR") : "—"),
          ),
          el("div", {}, el("dt", {}, "Tempo restante"), el("dd", {}, restante)),
        ),
        el(
          "p",
          { class: "nota" },
          "Quando a sessão expira, o sistema volta ao login com um aviso e, depois de entrar, retorna à página em que você estava.",
        ),
        el(
          "div",
          { class: "acoes-secao" },
          botao("Encerrar sessão", { variante: "secundario", icone: "sair", onclick: sair }),
        ),
      ),
      secao(
        "Como seus dados de acesso são protegidos",
        null,
        el(
          "ul",
          { class: "lista-check" },
          ...[
            "A senha fica no banco apenas como hash bcrypt, nunca em texto.",
            "O token de acesso (JWT) é assinado e conferido pela API em todas as requisições, com validade de 8 horas.",
            "Depois de 5 tentativas de login sem sucesso para o mesmo e-mail (ou 50 vindas do mesmo computador), novas tentativas ficam bloqueadas por 15 minutos.",
            "Ao sair, o token é apagado deste navegador imediatamente.",
          ].map((t) => el("li", {}, ico("check"), t)),
        ),
        alerta(
          "O token fica guardado no localStorage do navegador. Para reduzir riscos, o sistema exibe dados apenas como texto e só executa scripts próprios (CSP). Em uma implantação real, o recomendado seria um cookie HttpOnly com HTTPS.",
          "aviso",
          "Ponto de atenção",
        ),
      ),
    );
  }

  // ---------- Privacidade ----------
  function painelPrivacidade(alvo) {
    const itens = [
      ["localStorage", "caminhos_token", "Token de acesso da sessão", "Essencial"],
      ["localStorage", "caminhos_usuario", "Nome exibido no menu", "Essencial"],
      ["localStorage", "caminhos_preferencias", "Tema e preferências de tela", "Preferência"],
      ["sessionStorage", "caminhos_destino", "Página a abrir após o login", "Essencial"],
    ];
    const presente = (tipo, chave) => {
      try {
        return (tipo === "localStorage" ? localStorage : sessionStorage).getItem(chave) !== null;
      } catch {
        return false;
      }
    };
    alvo.append(
      secao(
        "Dados guardados neste navegador",
        "Levantamento em tempo real. O sistema não usa cookies nem ferramentas de rastreamento.",
        el(
          "div",
          { class: "tabela-envolve" },
          el(
            "table",
            { class: "tabela tabela-responsiva" },
            el(
              "thead",
              {},
              el(
                "tr",
                {},
                el("th", {}, "Chave"),
                el("th", {}, "Finalidade"),
                el("th", {}, "Tipo"),
                el("th", {}, "Agora"),
              ),
            ),
            el(
              "tbody",
              {},
              ...itens.map(([tipo, chave, finalidade, categoria]) =>
                el(
                  "tr",
                  {},
                  el(
                    "td",
                    { class: "col-principal" },
                    el("code", {}, chave),
                    el("span", { class: "sub" }, ` ${tipo}`),
                  ),
                  el("td", { "data-rotulo": "Finalidade" }, finalidade),
                  el(
                    "td",
                    { "data-rotulo": "Tipo" },
                    el(
                      "span",
                      { class: `selo ${categoria === "Essencial" ? "selo-primario" : ""}` },
                      categoria,
                    ),
                  ),
                  el(
                    "td",
                    { "data-rotulo": "Agora" },
                    presente(tipo, chave)
                      ? el("span", { class: "selo selo-sucesso" }, "Guardado")
                      : el("span", { class: "selo" }, "Vazio"),
                  ),
                ),
              ),
            ),
          ),
        ),
        el(
          "div",
          { class: "acoes-secao" },
          botao("Apagar preferências", {
            variante: "secundario",
            icone: "lixeira",
            onclick: () => {
              restaurarPreferencias();
              document.querySelector(".app")?.classList.remove("recolhido");
              notificar("Preferências apagadas deste navegador.");
              selecionar("privacidade");
            },
          }),
        ),
      ),
      secao(
        "Documentos",
        null,
        el(
          "ul",
          { class: "lista-links" },
          el("li", {}, el("a", { href: "#/privacidade" }, "Política de privacidade")),
          el("li", {}, el("a", { href: "#/cookies" }, "Cookies e armazenamento local")),
          el("li", {}, el("a", { href: "#/termos" }, "Termos de uso")),
        ),
        el(
          "p",
          { class: "nota" },
          `Protótipo acadêmico, versão ${VERSAO}. Não cadastre dados pessoais reais no ambiente de demonstração.`,
        ),
      ),
    );
  }

  const PAINEIS = {
    perfil: painelPerfil,
    preferencias: painelPreferencias,
    sessao: painelSessao,
    privacidade: painelPrivacidade,
  };

  conteudo.append(
    cabecalhoPagina({
      titulo: "Configurações",
      descricao: "Seu perfil, preferências de interface, sessão e privacidade.",
    }),
    el("div", { class: "layout-config" }, lista, painel),
  );
  selecionar(abaInicial);
}

function secao(titulo, descricao, ...filhos) {
  return el(
    "section",
    { class: "cartao secao-config" },
    el(
      "div",
      { class: "cartao-corpo" },
      el("h2", {}, titulo),
      descricao ? el("p", { class: "descricao" }, descricao) : null,
      ...filhos,
    ),
  );
}

function interruptor(rotulo, ajuda, ligado, aoMudar) {
  const id = `interruptor-${Math.random().toString(36).slice(2, 7)}`;
  const entrada = el("input", {
    type: "checkbox",
    role: "switch",
    id,
    class: "interruptor-entrada",
    checked: ligado,
    onchange: (e) => {
      aoMudar(e.target.checked);
      notificar("Preferência salva.");
    },
  });
  return el(
    "div",
    { class: "interruptor" },
    el("label", { for: id }, el("strong", {}, rotulo), el("span", { class: "ajuda" }, ajuda)),
    el(
      "span",
      { class: "interruptor-trilho" },
      entrada,
      el("span", { class: "interruptor-bola", "aria-hidden": "true" }),
    ),
  );
}
