// Funções de apoio usadas por todas as telas: criação de elementos, formatação,
// notificações, janelas de confirmação, painéis laterais e menus de ações.
import { icone } from "./icones.js";

// Cria um elemento HTML. Exemplo: el("li", { class: "item" }, "Mariana Alves")
// Os textos entram como texto puro (textContent), nunca como HTML: isso protege contra XSS.
// A única exceção é o atributo "html", usado apenas com conteúdo fixo do próprio código.
export function el(tag, atributos = {}, ...filhos) {
  const elemento = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor === false || valor === null || valor === undefined) continue;
    if (nome.startsWith("on")) elemento.addEventListener(nome.slice(2), valor);
    else if (nome === "html") elemento.innerHTML = valor;
    else elemento.setAttribute(nome, valor === true ? "" : valor);
  }
  elemento.append(...filhos.flat().filter((f) => f !== null && f !== undefined && f !== false));
  return elemento;
}

// Ícone como elemento, para usar dentro de el()
export function ico(nome, classe) {
  return el("span", { class: "ico", html: icone(nome, classe) });
}

// Botão padronizado. variante: "", "secundario", "fantasma", "perigo"
export function botao(texto, { variante = "", icone: nomeIcone, tamanho, ...atributos } = {}) {
  const classes = ["btn", variante && `btn-${variante}`, tamanho && `btn-${tamanho}`]
    .filter(Boolean)
    .join(" ");
  return el(
    "button",
    { type: "button", class: classes, ...atributos },
    nomeIcone ? ico(nomeIcone) : null,
    texto ? el("span", {}, texto) : null,
  );
}

// Link com aparência de botão
export function botaoLink(texto, href, { variante = "", icone: nomeIcone, tamanho } = {}) {
  const classes = ["btn", variante && `btn-${variante}`, tamanho && `btn-${tamanho}`]
    .filter(Boolean)
    .join(" ");
  return el(
    "a",
    { class: classes, href },
    nomeIcone ? ico(nomeIcone) : null,
    el("span", {}, texto),
  );
}

// ---------- Formatação ----------
const numeroBR = new Intl.NumberFormat("pt-BR");
export const numero = (n) => numeroBR.format(n ?? 0);

export const plural = (n, singular, pluralTexto) =>
  `${numero(n)} ${n === 1 ? singular : pluralTexto}`;

// Unidade de medida concordando com a quantidade: 1 unidade, 3 unidades, 2 exemplares
export function unidadeConcordada(quantidade, unidade) {
  if (Number(quantidade) === 1) return unidade;
  return /[rz]$/.test(unidade) ? `${unidade}es` : `${unidade}s`;
}

export const quantidadeComUnidade = (quantidade, unidade) =>
  `${numero(quantidade)} ${unidadeConcordada(quantidade, unidade)}`;

// "2026-10-22" vira "22/10/2026"
export function formatarData(data) {
  if (!data) return "—";
  const [ano, mes, dia] = String(data).slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

// "2026-10-22" vira "22 de out. de 2026"
export function dataExtensa(data) {
  if (!data) return "—";
  const [ano, mes, dia] = String(data).slice(0, 10).split("-").map(Number);
  return new Date(ano, mes - 1, dia).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Data e hora completas: "04/12/2026 19:15"
export function dataHora(valor) {
  const data = new Date(String(valor).replace(" ", "T"));
  if (Number.isNaN(data.getTime())) return "—";
  return data.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

// Data de hoje no fuso do computador, no formato AAAA-MM-DD
export function hoje() {
  return paraISO(new Date());
}

export function paraISO(data) {
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  return `${data.getFullYear()}-${mes}-${dia}`;
}

// Iniciais para o avatar: "Mariana Alves" vira "MA"
export function iniciais(nome = "") {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const letras = partes.length > 1 ? partes[0][0] + partes.at(-1)[0] : partes[0].slice(0, 2);
  return letras.toUpperCase();
}

// Compara textos ignorando maiúsculas e acentos (para buscas)
export function normalizar(texto = "") {
  return String(texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

// ---------- Estados de carregamento e vazio ----------
export function esqueleto(altura = 72, quantidade = 1) {
  return Array.from({ length: quantidade }, () =>
    el("div", { class: "esqueleto", style: `height:${altura}px`, "aria-hidden": "true" }),
  );
}

export function carregando(texto = "Carregando...") {
  return el(
    "div",
    { class: "vazio", role: "status" },
    el("span", { class: "giro" }),
    el("p", {}, texto),
  );
}

export function vazio({ icone: nomeIcone = "caixa", titulo, texto, acao }) {
  return el(
    "div",
    { class: "vazio" },
    el("span", { class: "vazio-icone" }, ico(nomeIcone)),
    el("h3", {}, titulo),
    texto ? el("p", {}, texto) : null,
    acao ?? null,
  );
}

export function alerta(texto, tipo = "erro", titulo) {
  const nomes = { erro: "alerta", sucesso: "ok", aviso: "alerta", info: "info" };
  return el(
    "div",
    { class: `alerta alerta-${tipo}`, role: tipo === "erro" ? "alert" : "status" },
    ico(nomes[tipo]),
    el("div", {}, titulo ? el("strong", {}, titulo) : null, el("span", {}, texto)),
  );
}

// Falha ao carregar uma tela: mensagem clara e botão para tentar de novo (recarrega só a tela)
export function erroCarregamento(erro, titulo) {
  return el(
    "div",
    { class: "erro-carregamento" },
    alerta(erro.message, "erro", titulo),
    botao("Tentar novamente", {
      variante: "secundario",
      icone: "historico",
      onclick: () => window.dispatchEvent(new HashChangeEvent("hashchange")),
    }),
  );
}

// ---------- Notificações (toast) ----------
let regiaoToasts;
export function notificar(texto, tipo = "sucesso") {
  if (!regiaoToasts) {
    regiaoToasts = el("div", { class: "toasts" });
    document.body.append(regiaoToasts);
  }
  // A mesma mensagem já visível não se repete: só reinicia o tempo dela
  const repetida = [...regiaoToasts.children].find(
    (t) => t.dataset.texto === texto && t.dataset.tipo === tipo && !t.classList.contains("saindo"),
  );
  if (repetida) {
    repetida.reiniciar();
    return;
  }
  const nomes = { sucesso: "ok", erro: "alerta", info: "info" };
  // Erros são anunciados na hora pelo leitor de tela (alert); os demais, sem interromper (status)
  const toast = el(
    "div",
    {
      class: `toast ${tipo}`,
      role: tipo === "erro" ? "alert" : "status",
      "data-texto": texto,
      "data-tipo": tipo,
    },
    ico(nomes[tipo]),
    el("p", { class: "toast-texto" }, texto),
  );
  toast.criadoEm = Date.now();
  let temporizador;
  const duracao = tipo === "erro" ? 9000 : 4000;
  const fechar = () => {
    clearTimeout(temporizador);
    if (toast.classList.contains("saindo")) return;
    toast.classList.add("saindo");
    setTimeout(() => toast.remove(), 220);
  };
  toast.fechar = fechar;
  toast.reiniciar = () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(fechar, duracao);
  };
  // Pausa enquanto o mouse ou o foco estão na notificação, para dar tempo de ler
  toast.addEventListener("mouseenter", () => clearTimeout(temporizador));
  toast.addEventListener("mouseleave", toast.reiniciar);
  toast.addEventListener("focusin", () => clearTimeout(temporizador));
  toast.addEventListener("focusout", toast.reiniciar);
  toast.append(
    el(
      "button",
      {
        type: "button",
        class: "btn btn-fantasma btn-sm btn-icone",
        "aria-label": "Fechar notificação",
        onclick: fechar,
      },
      ico("fechar"),
    ),
  );
  regiaoToasts.append(toast);
  // No máximo três visíveis: a mais antiga sai primeiro
  const ativas = [...regiaoToasts.children].filter((t) => !t.classList.contains("saindo"));
  if (ativas.length > 3) ativas[0].fechar();
  toast.reiniciar();
}

// Ao trocar de tela, confirmações da tela anterior saem; erros continuam até serem lidos.
// Mensagens criadas há menos de 1 segundo ficam (ex.: "Você saiu do sistema" antes de ir ao login).
export function limparNotificacoesDaTela() {
  if (!regiaoToasts) return;
  for (const toast of regiaoToasts.children) {
    if (toast.dataset.tipo !== "erro" && Date.now() - toast.criadoEm > 1000) toast.fechar?.();
  }
}

// ---------- Janelas ----------
// Abre um <dialog> modal: o navegador cuida do foco preso, da tecla Esc e do retorno do foco
// alterado: função opcional que diz se há informações não salvas no diálogo.
// Nesse caso, fechar (Esc, clique no fundo, X ou Cancelar) pede confirmação antes.
function abrirDialogo(dialogo, { alterado } = {}) {
  document.body.append(dialogo);
  dialogo.alterado = alterado ?? null;
  dialogo.pedirFechamento = async (valor = "cancelar") => {
    if (dialogo.alterado?.() && !(await confirmarDescarte())) return false;
    dialogo.close(valor);
    return true;
  };
  dialogo.addEventListener("cancel", (evento) => {
    if (dialogo.alterado?.()) {
      evento.preventDefault();
      void dialogo.pedirFechamento();
    }
  });
  dialogo.addEventListener("close", () => setTimeout(() => dialogo.remove(), 50));
  dialogo.addEventListener("click", (evento) => {
    if (evento.target === dialogo) void dialogo.pedirFechamento(); // clique no fundo escurecido
  });
  dialogo.showModal();
  return dialogo;
}

export function confirmarDescarte() {
  return confirmar({
    titulo: "Descartar alterações?",
    texto: "As informações preenchidas ainda não foram salvas e serão perdidas.",
    botaoConfirmar: "Descartar",
  });
}

// Proteção da tela atual contra saída com dados não salvos (ex.: registro de doação).
// A tela registra uma função que diz se há alterações; o roteador consulta antes de sair.
let protecaoTela = null;
export function protegerTela(funcao) {
  protecaoTela = funcao;
}
export function haAlteracoesPendentes() {
  const emDialogo = [...document.querySelectorAll("dialog[open]")].some((d) => d.alterado?.());
  return emDialogo || Boolean(protecaoTela?.());
}
export function liberarAlteracoes() {
  protecaoTela = null;
  for (const d of document.querySelectorAll("dialog[open]")) d.alterado = null;
}

// Confirmação: devolve true se a pessoa confirmar
export function confirmar({
  titulo,
  texto,
  botaoConfirmar = "Confirmar",
  perigo = true,
  icone: nomeIcone = "alerta",
}) {
  return new Promise((resolver) => {
    const confirmarBotao = botao(botaoConfirmar, {
      variante: perigo ? "perigo" : "",
      onclick: () => dialogo.close("sim"),
    });
    const dialogo = el(
      "dialog",
      { class: "janela", "aria-labelledby": "janela-titulo", "aria-describedby": "janela-texto" },
      el(
        "div",
        { class: "janela-corpo" },
        el("span", { class: `janela-icone ${perigo ? "" : "info"}` }, ico(nomeIcone)),
        el("h2", { id: "janela-titulo" }, titulo),
        el("p", { id: "janela-texto" }, texto),
      ),
      el(
        "div",
        { class: "janela-acoes" },
        botao("Cancelar", { variante: "secundario", onclick: () => dialogo.close("cancelar") }),
        confirmarBotao,
      ),
    );
    dialogo.addEventListener("close", () => resolver(dialogo.returnValue === "sim"));
    abrirDialogo(dialogo);
    confirmarBotao.focus();
  });
}

// Aviso simples com um único botão (ex.: explicar por que algo não pode ser feito)
export function avisar({ titulo, texto, icone: nomeIcone = "info" }) {
  const dialogo = el(
    "dialog",
    { class: "janela", "aria-labelledby": "janela-titulo" },
    el(
      "div",
      { class: "janela-corpo" },
      el("span", { class: "janela-icone info" }, ico(nomeIcone)),
      el("h2", { id: "janela-titulo" }, titulo),
      el("p", {}, texto),
    ),
    el("div", { class: "janela-acoes" }, botao("Entendi", { onclick: () => dialogo.close() })),
  );
  abrirDialogo(dialogo);
}

// Janela livre: recebe o conteúdo já montado e devolve o <dialog>
export function janela({ titulo, conteudo, acoes = [], rotulo }) {
  const dialogo = el(
    "dialog",
    { class: "janela", "aria-label": rotulo ?? titulo },
    el("div", { class: "janela-corpo" }, conteudo),
    acoes.length ? el("div", { class: "janela-acoes" }, ...acoes) : null,
  );
  return abrirDialogo(dialogo);
}

// Painel lateral (drawer) com cabeçalho, conteúdo rolável e rodapé de ações
export function painelLateral({ titulo, subtitulo, conteudo, rodape = [], alterado }) {
  const id = `painel-${Math.random().toString(36).slice(2, 8)}`;
  const dialogo = el(
    "dialog",
    { class: "janela painel-lateral", "aria-labelledby": id },
    el(
      "header",
      { class: "painel-cabeca" },
      el("div", {}, el("h2", { id }, titulo), subtitulo ? el("p", {}, subtitulo) : null),
      el(
        "button",
        {
          type: "button",
          class: "btn btn-fantasma btn-icone",
          "aria-label": "Fechar painel",
          onclick: () => void dialogo.pedirFechamento(),
        },
        ico("fechar"),
      ),
    ),
    el("div", { class: "painel-conteudo" }, conteudo),
    rodape.length ? el("footer", { class: "painel-rodape" }, ...rodape) : null,
  );
  return abrirDialogo(dialogo, { alterado });
}

// ---------- Menu de ações (três pontos) ----------
// itens: [{ texto, icone, acao, perigo, desabilitado }] ou "separador"
export function menuAcoes(itens, rotulo = "Mais ações") {
  const gatilho = el(
    "button",
    {
      type: "button",
      class: "btn btn-fantasma btn-sm btn-icone",
      "aria-label": rotulo,
      "aria-haspopup": "menu",
      "aria-expanded": "false",
    },
    ico("pontos"),
  );
  let lista;

  function fechar(devolverFoco = true) {
    if (!lista) return;
    lista.remove();
    lista = null;
    gatilho.setAttribute("aria-expanded", "false");
    document.removeEventListener("click", foraDoMenu, true);
    window.removeEventListener("scroll", fecharSemFoco, true);
    if (devolverFoco) gatilho.focus();
  }
  const fecharSemFoco = () => fechar(false);
  const foraDoMenu = (evento) => {
    if (lista && !lista.contains(evento.target) && !gatilho.contains(evento.target)) fechar(false);
  };

  gatilho.addEventListener("click", () => {
    if (lista) return fechar();
    lista = el("div", { class: "menu-lista", role: "menu", "aria-label": rotulo });
    for (const item of itens) {
      if (item === "separador") {
        lista.append(el("hr"));
        continue;
      }
      lista.append(
        el(
          "button",
          {
            type: "button",
            role: "menuitem",
            class: item.perigo ? "perigo" : "",
            disabled: item.desabilitado,
            onclick: () => {
              fechar(false);
              item.acao();
            },
          },
          ico(item.icone),
          item.texto,
        ),
      );
    }
    // Navegação por setas dentro do menu
    lista.addEventListener("keydown", (evento) => {
      const botoes = [...lista.querySelectorAll("button:not(:disabled)")];
      const atual = botoes.indexOf(document.activeElement);
      if (evento.key === "ArrowDown") botoes[(atual + 1) % botoes.length]?.focus();
      else if (evento.key === "ArrowUp") botoes.at((atual - 1) % botoes.length)?.focus();
      else if (evento.key === "Escape" || evento.key === "Tab") fechar(evento.key === "Escape");
      else return;
      evento.preventDefault();
    });
    document.body.append(lista);
    const caixa = gatilho.getBoundingClientRect();
    const largura = lista.offsetWidth;
    const altura = lista.offsetHeight;
    const abaixo = caixa.bottom + 6 + altura < window.innerHeight;
    lista.style.top = `${abaixo ? caixa.bottom + 6 : caixa.top - altura - 6}px`;
    lista.style.left = `${Math.max(8, Math.min(caixa.right - largura, window.innerWidth - largura - 8))}px`;
    gatilho.setAttribute("aria-expanded", "true");
    lista.querySelector("button:not(:disabled)")?.focus();
    setTimeout(() => {
      document.addEventListener("click", foraDoMenu, true);
      window.addEventListener("scroll", fecharSemFoco, true);
    });
  });
  return gatilho;
}

// ---------- Campos de formulário ----------
// Cria rótulo + controle + mensagem de erro já ligados por id (acessibilidade)
let contadorCampos = 0;
export function campo({ rotulo, controle, obrigatorio, opcional, ajuda }) {
  const id = controle.id || `campo-${++contadorCampos}`;
  controle.id = id;
  const erro = el("p", { class: "erro-campo", id: `${id}-erro`, hidden: true });
  const ajudaEl = ajuda ? el("p", { class: "ajuda", id: `${id}-ajuda` }, ajuda) : null;
  if (ajudaEl) controle.setAttribute("aria-describedby", ajudaEl.id);
  const wrapper = el(
    "div",
    { class: "campo" },
    el(
      "label",
      { for: id },
      rotulo,
      obrigatorio ? el("span", { class: "obrigatorio", "aria-hidden": "true" }, "*") : null,
      opcional ? el("span", { class: "opcional" }, " (opcional)") : null,
    ),
    controle,
    ajudaEl,
    erro,
  );
  return wrapper;
}

// Mostra (ou limpa, com mensagem vazia) o erro de um campo criado por campo()
export function erroCampo(controle, mensagem) {
  const erro = document.getElementById(`${controle.id}-erro`);
  const ajudaId = document.getElementById(`${controle.id}-ajuda`) ? `${controle.id}-ajuda` : "";
  if (mensagem) {
    controle.setAttribute("aria-invalid", "true");
    controle.setAttribute("aria-describedby", `${controle.id}-erro ${ajudaId}`.trim());
    if (erro) {
      erro.replaceChildren(ico("alerta"), el("span", {}, mensagem));
      erro.hidden = false;
    }
  } else {
    controle.removeAttribute("aria-invalid");
    if (ajudaId) controle.setAttribute("aria-describedby", ajudaId);
    else controle.removeAttribute("aria-describedby");
    if (erro) erro.hidden = true;
  }
}

// Gera e baixa um arquivo (usado na exportação CSV)
export function baixarArquivo(nome, conteudo, tipo) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = el("a", { href: url, download: nome, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
