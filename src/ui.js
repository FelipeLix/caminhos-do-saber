// Funções de apoio usadas por todas as telas.
import { icone } from "./icones.js";

// Cria um elemento HTML. Exemplo: el("li", { class: "cartao" }, "Mariana Alves")
// Os textos entram como texto puro (como em textContent): nunca são interpretados como HTML.
// Isso protege contra XSS: um nome como <img onerror=...> aparece apenas como texto.
export function el(tag, atributos = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (nome.startsWith("on")) {
      elemento.addEventListener(nome.slice(2), valor); // onclick vira addEventListener("click")
    } else if (nome === "html") {
      elemento.innerHTML = valor; // usado só com ícones fixos do código, nunca com dados
    } else {
      elemento.setAttribute(nome, valor);
    }
  }
  elemento.append(...filhos.filter((filho) => filho !== null && filho !== undefined));
  return elemento;
}

// Ícone como elemento, para usar dentro de el()
export function ico(nome, classe) {
  const span = document.createElement("span");
  span.className = "ico";
  span.innerHTML = icone(nome, classe);
  return span;
}

// Mostra uma mensagem de sucesso, erro ou informação em uma caixa da tela
export function mostrarMensagem(caixa, texto, tipo = "sucesso") {
  const nomeIcone = { sucesso: "ok", erro: "alerta", info: "alerta" }[tipo];
  caixa.replaceChildren(ico(nomeIcone), el("span", {}, texto));
  caixa.className = `mensagem ${tipo}`;
  caixa.hidden = false;
}

export function esconderMensagem(caixa) {
  caixa.hidden = true;
}

// Item de lista para os estados "carregando" e "vazio"
export function estado(texto, tipo = "vazio") {
  if (tipo === "carregando") {
    return el("li", { class: "estado" }, el("span", { class: "spinner" }), texto);
  }
  return el("li", { class: "estado" }, ico("caixa", "icone grande"), el("span", {}, texto));
}

// "2026-10-22" vira "22/10/2026"
export function formatarData(data) {
  const [ano, mes, dia] = data.slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

// Data de hoje no fuso do computador, no formato do input type="date" (AAAA-MM-DD)
export function hoje() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

// Iniciais para o avatar: "Mariana Alves" vira "MA"
export function iniciais(nome) {
  const partes = nome.trim().split(/\s+/);
  const letras = partes.length > 1 ? partes[0][0] + partes.at(-1)[0] : partes[0].slice(0, 2);
  return letras.toUpperCase();
}

// Plural simples: plural(3, "doação", "doações") vira "3 doações"
export function plural(n, singular, plural) {
  return `${n.toLocaleString("pt-BR")} ${n === 1 ? singular : plural}`;
}

// Janela de confirmação (substitui o confirm() do navegador). Devolve true ou false.
export function confirmar({ titulo, texto, botao = "Confirmar" }) {
  return new Promise((resolver) => {
    const dialogo = el(
      "dialog",
      { class: "dialogo", "aria-labelledby": "dialogo-titulo" },
      el("h2", { id: "dialogo-titulo" }, titulo),
      el("p", {}, texto),
      el(
        "div",
        { class: "acoes" },
        el("button", { type: "button", class: "secundario", value: "nao" }, "Cancelar"),
        el("button", { type: "button", class: "perigo", value: "sim" }, botao),
      ),
    );
    dialogo.addEventListener("click", (evento) => {
      const valor = evento.target.closest("button")?.value;
      if (valor) dialogo.close(valor);
      else if (evento.target === dialogo) dialogo.close("nao"); // clique fora da caixa
    });
    dialogo.addEventListener("close", () => {
      resolver(dialogo.returnValue === "sim");
      dialogo.remove();
    });
    document.body.append(dialogo);
    dialogo.showModal();
  });
}
