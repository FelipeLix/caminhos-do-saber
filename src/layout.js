// Estrutura das telas: menu lateral, cabeçalho com trilha, conteúdo e rodapé institucional.
import { lerNomeUsuario, verificarSaude } from "./api.js";
import { VERSAO } from "./config.js";
import { icone, marcaCompleta, simbolo } from "./icones.js";
import { lerPreferencias, salvarPreferencia, temaEfetivo } from "./preferencias.js";
import { el, ico, iniciais, menuAcoes } from "./ui.js";

// Itens do menu, organizados em grupos
export const NAVEGACAO = [
  { titulo: "Visão geral", itens: [{ href: "#/painel", rotulo: "Painel", icone: "painel" }] },
  {
    titulo: "Gestão",
    itens: [
      { href: "#/doadores", rotulo: "Doadores", icone: "doadores" },
      { href: "#/doacoes/nova", rotulo: "Registrar doação", icone: "presente" },
      { href: "#/doacoes", rotulo: "Doações", icone: "historico" },
    ],
  },
  {
    titulo: "Instituto",
    itens: [
      { href: "#/sobre", rotulo: "Sobre o Instituto", icone: "instituto" },
      { href: "#/ajuda", rotulo: "Central de ajuda", icone: "ajuda" },
    ],
  },
];

function rodape() {
  const status = el(
    "span",
    { class: "status-servico", role: "status", title: "Situação da API e do banco de dados" },
    el("span", { class: "status-ponto", "aria-hidden": "true" }),
    el("span", { class: "status-texto" }, "Verificando serviços..."),
  );
  const elemento = el(
    "footer",
    { class: "rodape" },
    el(
      "div",
      { class: "rodape-id" },
      el("span", {}, "© 2026 Instituto Caminhos do Saber"),
      el("span", {}, "Projeto acadêmico PIE II"),
      el("span", {}, `Versão ${VERSAO}`),
    ),
    el(
      "nav",
      { "aria-label": "Documentos" },
      el("a", { href: "#/termos" }, "Termos de uso"),
      el("a", { href: "#/privacidade" }, "Privacidade"),
      el("a", { href: "#/cookies" }, "Cookies e armazenamento"),
    ),
    status,
  );
  return { elemento, status };
}

// "Status da API: ok (10/12/2026, 14:30:00) · banco: ok", como pede a Atividade 1
export function textoStatus(saude) {
  const hora = saude.timestamp ? ` (${new Date(saude.timestamp).toLocaleString("pt-BR")})` : "";
  const banco = saude.banco === "ok" ? "banco: ok" : "banco indisponível";
  return `Status da API: ${saude.status}${hora} · ${banco}`;
}

// Indicador discreto de saúde dos serviços, sem detalhes técnicos
let intervaloStatus;
async function atualizarStatus(status) {
  const texto = status.querySelector(".status-texto");
  try {
    const saude = await verificarSaude();
    const ok = saude.banco === "ok";
    status.className = `status-servico ${ok ? "ok" : "erro"}`;
    texto.textContent = textoStatus(saude);
  } catch {
    status.className = "status-servico erro";
    texto.textContent = "Status da API: indisponível";
  }
}

function vigiarStatus(status) {
  clearInterval(intervaloStatus);
  void atualizarStatus(status);
  // A cada 60 s, só com a aba visível: aba em segundo plano não gera requisições
  intervaloStatus = setInterval(() => {
    if (!document.hidden && status.isConnected) void atualizarStatus(status);
  }, 60000);
  document.onvisibilitychange = () => {
    if (!document.hidden && status.isConnected) void atualizarStatus(status);
  };
}

function botaoTema() {
  const desenhar = (btn) => {
    const escuro = temaEfetivo() === "escuro";
    btn.innerHTML = icone(escuro ? "sol" : "lua");
    btn.setAttribute("aria-label", escuro ? "Usar tema claro" : "Usar tema escuro");
    btn.title = escuro ? "Usar tema claro" : "Usar tema escuro";
  };
  const btn = el("button", {
    type: "button",
    class: "btn btn-fantasma btn-icone",
    onclick: () => {
      salvarPreferencia("tema", temaEfetivo() === "escuro" ? "claro" : "escuro");
      desenhar(btn);
    },
  });
  desenhar(btn);
  return btn;
}

// ---------- Moldura do sistema autenticado ----------
export function montarSistema(raiz, { aoSair }) {
  const nome = lerNomeUsuario();
  const app = el("div", { class: `app${lerPreferencias().menuRecolhido ? " recolhido" : ""}` });

  // Menu lateral
  const navegacao = el(
    "nav",
    { class: "menu-navegacao", "aria-label": "Principal" },
    ...NAVEGACAO.map((grupo) =>
      el(
        "div",
        { class: "menu-grupo" },
        el("p", { class: "menu-grupo-titulo", id: `grupo-${grupo.titulo}` }, grupo.titulo),
        el(
          "ul",
          { "aria-labelledby": `grupo-${grupo.titulo}` },
          ...grupo.itens.map((item) =>
            el(
              "li",
              {},
              el(
                "a",
                { class: "menu-item", href: item.href, "data-dica": item.rotulo },
                ico(item.icone),
                el("span", { class: "menu-rotulo" }, item.rotulo),
              ),
            ),
          ),
        ),
      ),
    ),
  );

  const botaoRecolher = el("button", {
    type: "button",
    class: "btn btn-fantasma btn-icone recolher",
    onclick: () => {
      const recolhido = !app.classList.contains("recolhido");
      app.classList.toggle("recolhido", recolhido);
      salvarPreferencia("menuRecolhido", recolhido);
      desenharRecolher();
    },
  });
  const desenharRecolher = () => {
    const recolhido = app.classList.contains("recolhido");
    botaoRecolher.innerHTML = icone(recolhido ? "expandir" : "recolher");
    botaoRecolher.setAttribute("aria-label", recolhido ? "Expandir menu" : "Recolher menu");
    botaoRecolher.title = recolhido ? "Expandir menu" : "Recolher menu";
    botaoRecolher.setAttribute("aria-expanded", String(!recolhido));
  };
  desenharRecolher();

  const fecharMenu = el(
    "button",
    {
      type: "button",
      class: "btn btn-fantasma btn-icone fechar-menu",
      "aria-label": "Fechar menu",
      onclick: () => alternarMenu(false),
    },
    ico("fechar"),
  );

  const usuario = el(
    "div",
    { class: "menu-usuario" },
    el(
      "a",
      {
        class: "avatar",
        href: "#/configuracoes",
        title: "Meu perfil",
        "aria-label": `Perfil de ${nome}`,
        "data-dica": "Meu perfil",
      },
      iniciais(nome),
    ),
    el(
      "a",
      { class: "menu-usuario-dados", href: "#/configuracoes", title: "Meu perfil e configurações" },
      el("strong", {}, nome),
      el("span", {}, "Ver perfil"),
    ),
    el(
      "button",
      {
        type: "button",
        class: "btn btn-fantasma btn-sm btn-icone sair-lateral",
        title: "Sair",
        "aria-label": "Sair do sistema",
        onclick: aoSair,
      },
      ico("sair"),
    ),
  );

  // O <aside> ocupa a coluna inteira; .menu-conteudo fica fixo enquanto a página rola
  const menu = el(
    "aside",
    { class: "menu-lateral", id: "menu-lateral", "aria-label": "Menu do sistema" },
    el(
      "div",
      { class: "menu-conteudo" },
      el(
        "div",
        { class: "menu-topo" },
        el("a", {
          class: "marca",
          href: "#/painel",
          html: marcaCompleta(),
          "aria-label": "Instituto Caminhos do Saber, ir para o painel",
        }),
        botaoRecolher,
        fecharMenu,
      ),
      navegacao,
      usuario,
    ),
  );

  const veu = el("div", {
    class: "veu-menu",
    "aria-hidden": "true",
    onclick: () => alternarMenu(false),
  });
  const abrirMenu = el(
    "button",
    {
      type: "button",
      class: "btn btn-fantasma btn-icone abrir-menu",
      "aria-label": "Abrir menu",
      "aria-controls": "menu-lateral",
      "aria-expanded": "false",
      onclick: () => alternarMenu(true),
    },
    ico("menu"),
  );

  function alternarMenu(abrir) {
    app.classList.toggle("menu-aberto", abrir);
    abrirMenu.setAttribute("aria-expanded", String(abrir));
    if (abrir) menu.querySelector("a")?.focus();
    else if (menu.contains(document.activeElement)) abrirMenu.focus();
  }
  menu.addEventListener("click", (evento) => {
    if (evento.target.closest("a")) alternarMenu(false);
  });
  app.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && app.classList.contains("menu-aberto")) alternarMenu(false);
  });

  // Cabeçalho
  const trilha = el("nav", { class: "trilha", "aria-label": "Você está em" });
  const menuUsuario = menuAcoes(
    [
      { texto: "Meu perfil", icone: "usuario", acao: () => (location.hash = "#/configuracoes") },
      {
        texto: "Preferências",
        icone: "engrenagem",
        acao: () => (location.hash = "#/configuracoes?aba=preferencias"),
      },
      { texto: "Central de ajuda", icone: "ajuda", acao: () => (location.hash = "#/ajuda") },
      "separador",
      { texto: "Sair", icone: "sair", acao: aoSair, perigo: true },
    ],
    "Menu da conta",
  );
  menuUsuario.className = "btn btn-fantasma btn-icone";
  menuUsuario.replaceChildren(
    el(
      "span",
      { class: "avatar", style: "width:30px;height:30px;font-size:.72rem" },
      iniciais(nome),
    ),
  );

  const topo = el(
    "header",
    { class: "topo" },
    abrirMenu,
    el("a", {
      class: "marca topo-marca",
      href: "#/painel",
      html: simbolo(),
      "aria-label": "Instituto Caminhos do Saber",
    }),
    trilha,
    el("div", { class: "topo-acoes" }, botaoTema(), menuUsuario),
  );

  const conteudo = el("main", { class: "conteudo", id: "conteudo", tabindex: "-1" });
  const { elemento: rodapeEl, status } = rodape();

  app.append(menu, veu, el("div", { class: "principal" }, topo, conteudo, rodapeEl));
  raiz.replaceChildren(
    el(
      "a",
      {
        class: "pular-conteudo",
        href: "#conteudo",
        onclick: (e) => {
          e.preventDefault();
          conteudo.focus();
        },
      },
      "Pular para o conteúdo",
    ),
    app,
  );
  vigiarStatus(status);

  return {
    conteudo,
    // Atualiza item ativo do menu e a trilha do cabeçalho
    definirPagina(rotaAtiva, passos) {
      for (const link of navegacao.querySelectorAll("a")) {
        if (link.getAttribute("href") === rotaAtiva) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      }
      trilha.replaceChildren(
        el(
          "ol",
          {},
          ...passos.map((passo, i) =>
            el(
              "li",
              {},
              i === passos.length - 1
                ? el("span", { "aria-current": "page" }, passo.texto)
                : passo.href
                  ? el("a", { href: passo.href }, passo.texto)
                  : el("span", {}, passo.texto),
            ),
          ),
        ),
      );
    },
  };
}

// ---------- Moldura das páginas públicas (sem login) ----------
export function montarPublico(raiz) {
  const conteudo = el("main", { class: "conteudo", id: "conteudo", tabindex: "-1" });
  const { elemento: rodapeEl, status } = rodape();
  raiz.replaceChildren(
    el(
      "div",
      { class: "publico" },
      el(
        "header",
        { class: "publico-topo" },
        el("a", {
          class: "marca",
          href: "#/login",
          html: marcaCompleta(),
          "aria-label": "Instituto Caminhos do Saber, ir para o login",
        }),
        el(
          "div",
          { class: "topo-acoes" },
          botaoTema(),
          el(
            "a",
            { class: "btn btn-secundario btn-sm", href: "#/login" },
            ico("cadeado"),
            el("span", {}, "Entrar"),
          ),
        ),
      ),
      conteudo,
      rodapeEl,
    ),
  );
  vigiarStatus(status);
  return { conteudo };
}

// Cabeçalho padrão de página: título, descrição e ações
export function cabecalhoPagina({ titulo, descricao, acoes = [] }) {
  return el(
    "header",
    { class: "cabecalho-pagina" },
    el(
      "div",
      {},
      el("h1", {}, titulo),
      descricao ? el("p", { class: "descricao" }, descricao) : null,
    ),
    acoes.length ? el("div", { class: "acoes" }, ...acoes) : null,
  );
}
