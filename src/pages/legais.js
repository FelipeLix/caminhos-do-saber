import { DOCUMENTOS_ATUALIZADOS_EM, DOCUMENTOS_VERSAO } from "../config.js";
import { botao, dataExtensa, el, ico } from "../ui.js";
import { DOCUMENTOS } from "./conteudo-legal.js";

const ORDEM = [
  ["termos", "Termos de uso"],
  ["privacidade", "Política de privacidade"],
  ["cookies", "Cookies e armazenamento"],
];

// Página de documento: índice lateral, seções numeradas, navegação entre documentos e impressão
export function telaDocumento(chave) {
  return function telaDoc(conteudo, { logado }) {
    const doc = DOCUMENTOS[chave];
    const indice = el(
      "nav",
      { class: "doc-indice", "aria-label": "Nesta página" },
      el("p", { class: "doc-indice-titulo" }, "Nesta página"),
      el(
        "ol",
        {},
        ...doc.secoes.map((s, i) =>
          el("li", {}, el("a", { href: `#${s.id}`, "data-secao": s.id }, `${i + 1}. ${s.titulo}`)),
        ),
      ),
    );
    // Os links do índice rolam até a seção sem alterar a rota (#/termos)
    indice.addEventListener("click", (evento) => {
      const link = evento.target.closest("a[data-secao]");
      if (!link) return;
      evento.preventDefault();
      const alvo = document.getElementById(link.dataset.secao);
      alvo?.scrollIntoView({ behavior: "smooth", block: "start" });
      alvo?.focus({ preventScroll: true });
    });

    const outros = ORDEM.filter(([c]) => c !== chave);
    conteudo.append(
      el(
        "div",
        { class: "doc" },
        el(
          "header",
          { class: "doc-cabeca" },
          el(
            "a",
            { class: "voltar nao-imprimir", href: logado ? "#/painel" : "#/login" },
            ico("voltar"),
            logado ? "Voltar ao painel" : "Voltar ao login",
          ),
          el("p", { class: "sobretitulo" }, "Documentos do Instituto"),
          el("h1", {}, doc.titulo),
          el("p", { class: "descricao" }, doc.descricao),
          el(
            "div",
            { class: "doc-meta" },
            el(
              "span",
              { class: "selo" },
              ico("calendario"),
              `Atualizado em ${dataExtensa(DOCUMENTOS_ATUALIZADOS_EM)}`,
            ),
            el("span", { class: "selo" }, ico("documento"), `Versão ${DOCUMENTOS_VERSAO}`),
            el(
              "span",
              { class: "selo selo-destaque" },
              ico("semente"),
              "Protótipo acadêmico · dados fictícios",
            ),
            botao("Imprimir", {
              variante: "fantasma",
              tamanho: "sm",
              icone: "impressora",
              class: "btn btn-fantasma btn-sm nao-imprimir",
              onclick: () => window.print(),
            }),
          ),
        ),
        el(
          "div",
          { class: "doc-corpo" },
          indice,
          el(
            "article",
            { class: "doc-texto" },
            ...doc.secoes.map((s, i) =>
              el(
                "section",
                { id: s.id, tabindex: "-1", "aria-labelledby": `${s.id}-t` },
                el(
                  "h2",
                  { id: `${s.id}-t` },
                  el("span", { class: "doc-num" }, `${i + 1}.`),
                  s.titulo,
                ),
                el("div", { html: s.html }),
              ),
            ),
            el(
              "nav",
              { class: "doc-outros nao-imprimir", "aria-label": "Outros documentos" },
              ...outros.map(([c, titulo]) =>
                el(
                  "a",
                  { class: "cartao doc-link", href: `#/${c}` },
                  el("span", {}, el("small", {}, "Leia também"), el("strong", {}, titulo)),
                  ico("seta"),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  };
}
