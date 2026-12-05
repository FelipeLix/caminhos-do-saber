import "./style.css";
import { lerToken, quandoSessaoExpirar, sair, sessaoValida, vigiarSessao } from "./api.js";
import { montarPublico, montarSistema } from "./layout.js";
import { telaAjuda } from "./pages/ajuda.js";
import { telaConfiguracoes } from "./pages/configuracoes.js";
import { telaDoacoes } from "./pages/doacoes.js";
import { telaDoadores } from "./pages/doadores.js";
import { telaDocumento } from "./pages/legais.js";
import { telaLogin } from "./pages/login.js";
import { telaNovaDoacao } from "./pages/nova-doacao.js";
import { telaPainel } from "./pages/painel.js";
import { telaSobre } from "./pages/sobre.js";
import { aplicarTema } from "./preferencias.js";
import {
  confirmarDescarte,
  haAlteracoesPendentes,
  liberarAlteracoes,
  limparNotificacoesDaTela,
  notificar,
  protegerTela,
} from "./ui.js";

// Cada endereço depois do # mostra uma tela.
// publica: também pode ser aberta sem login (termos, privacidade, ajuda...)
const ROTAS = {
  "/painel": { tela: telaPainel, titulo: "Painel", trilha: ["Visão geral"] },
  "/doadores": { tela: telaDoadores, titulo: "Doadores", trilha: ["Gestão"] },
  "/doacoes/nova": {
    tela: telaNovaDoacao,
    titulo: "Registrar doação",
    trilha: ["Gestão", { texto: "Doações", href: "#/doacoes" }],
  },
  "/doacoes": { tela: telaDoacoes, titulo: "Doações", trilha: ["Gestão"] },
  "/configuracoes": { tela: telaConfiguracoes, titulo: "Configurações", trilha: ["Conta"] },
  "/sobre": { tela: telaSobre, titulo: "Sobre o Instituto", trilha: ["Instituto"], publica: true },
  "/ajuda": { tela: telaAjuda, titulo: "Central de ajuda", trilha: ["Instituto"], publica: true },
  "/termos": {
    tela: telaDocumento("termos"),
    titulo: "Termos de uso",
    trilha: ["Documentos"],
    publica: true,
  },
  "/privacidade": {
    tela: telaDocumento("privacidade"),
    titulo: "Política de privacidade",
    trilha: ["Documentos"],
    publica: true,
  },
  "/cookies": {
    tela: telaDocumento("cookies"),
    titulo: "Cookies e armazenamento",
    trilha: ["Documentos"],
    publica: true,
  },
};

const raiz = document.querySelector("#app");
let moldura = null; // { tipo: "sistema" | "publico", conteudo, definirPagina }
let avisoLogin = null;
let enderecoAtual = location.hash; // usado para desfazer uma saída não confirmada
let ignorarProximaTroca = false;

// "#/doacoes?id=3" vira { caminho: "/doacoes", params: URLSearchParams }
function lerEndereco() {
  const [caminho, consulta = ""] = location.hash.slice(1).split("?");
  return { caminho: caminho || "/", params: new URLSearchParams(consulta) };
}

function encerrarSessao() {
  sair();
  moldura = null;
  location.hash = "#/login";
}

async function navegar() {
  if (ignorarProximaTroca) {
    ignorarProximaTroca = false;
    return;
  }
  // Dados preenchidos e não salvos: volta ao endereço anterior e pergunta antes de sair
  if (location.hash !== enderecoAtual && lerToken() && haAlteracoesPendentes()) {
    const destino = location.hash;
    ignorarProximaTroca = true;
    location.hash = enderecoAtual;
    if (!(await confirmarDescarte())) return;
    liberarAlteracoes();
    location.hash = destino; // dispara navegar() de novo, agora sem pendências
    return;
  }
  enderecoAtual = location.hash;
  protegerTela(null);
  limparNotificacoesDaTela();
  const { caminho, params } = lerEndereco();
  // Fecha janelas e menus abertos da tela anterior
  for (const dialogo of document.querySelectorAll("dialog[open]")) dialogo.close();
  for (const menu of document.querySelectorAll(".menu-lista")) menu.remove();
  const logado = Boolean(lerToken()) && sessaoValida();
  // Token vencido guardado no navegador: descarta e avisa no login
  if (lerToken() && !logado) {
    sair();
    moldura = null;
    avisoLogin = "Sua sessão expirou por segurança. Entre novamente para continuar.";
  }

  // Login
  if (caminho === "/login" || caminho === "/") {
    if (logado) return void (location.hash = "#/painel");
    moldura = null;
    document.title = "Entrar · Instituto Caminhos do Saber";
    telaLogin(raiz, {
      aviso: avisoLogin,
      aoEntrar: () => {
        vigiarSessao();
        const destino = sessionStorageSeguro("caminhos_destino");
        location.hash = destino && !destino.includes("/login") ? destino : "#/painel";
      },
    });
    avisoLogin = null;
    return;
  }

  const rota = ROTAS[caminho];
  if (!rota) return void (location.hash = logado ? "#/painel" : "#/login");

  // Páginas privadas sem login: guarda o destino e manda para o login
  if (!rota.publica && !logado) {
    guardarDestino(location.hash);
    location.hash = "#/login";
    return;
  }

  if (logado) {
    if (moldura?.tipo !== "sistema") {
      moldura = { tipo: "sistema", ...montarSistema(raiz, { aoSair: () => void sairComAviso() }) };
    }
    const href = `#${caminho}`;
    moldura.definirPagina(href, [
      ...rota.trilha.map((p) => (typeof p === "string" ? { texto: p } : p)),
      { texto: rota.titulo },
    ]);
  } else if (moldura?.tipo !== "publico") {
    moldura = { tipo: "publico", ...montarPublico(raiz) };
  }

  document.title = `${rota.titulo} · Instituto Caminhos do Saber`;
  const conteudo = moldura.conteudo;
  conteudo.replaceChildren();
  // Reinicia a animação de entrada a cada troca de tela
  conteudo.style.animation = "none";
  void conteudo.offsetWidth;
  conteudo.style.animation = "";
  window.scrollTo(0, 0);
  conteudo.focus({ preventScroll: true });
  await rota.tela(conteudo, { params, logado, sair: sairComAviso });
}

async function sairComAviso() {
  if (haAlteracoesPendentes() && !(await confirmarDescarte())) return;
  liberarAlteracoes();
  encerrarSessao();
  notificar("Você saiu do sistema. Até logo!", "info");
}

// O destino pedido antes do login fica só nesta aba (sessionStorage) e é apagado ao usar
function guardarDestino(hash) {
  try {
    sessionStorage.setItem("caminhos_destino", hash);
  } catch {
    // sem armazenamento: depois do login, vai para o painel
  }
}

function sessionStorageSeguro(chave) {
  try {
    const valor = sessionStorage.getItem(chave);
    sessionStorage.removeItem(chave);
    return valor;
  } catch {
    return null;
  }
}

// Token expirou durante o uso: volta ao login com aviso
quandoSessaoExpirar(() => {
  avisoLogin = "Sua sessão expirou por segurança. Entre novamente para continuar.";
  liberarAlteracoes();
  guardarDestino(location.hash);
  moldura = null;
  if (location.hash === "#/login") void navegar();
  else location.hash = "#/login";
});

aplicarTema();
window.addEventListener("hashchange", () => void navegar());

// Recarregar ou fechar a aba com dados não salvos: o navegador pede confirmação
window.addEventListener("beforeunload", (evento) => {
  if (lerToken() && haAlteracoesPendentes()) evento.preventDefault();
});

// Várias abas abertas: sair, entrar ou mudar o tema em uma aba vale para as outras
window.addEventListener("storage", (evento) => {
  if (evento.key === "caminhos_preferencias") {
    aplicarTema();
    return;
  }
  if (evento.key !== "caminhos_token" && evento.key !== null) return;
  const naTelaDeLogin = ["#/login", "#/", ""].includes(location.hash);
  if (!evento.newValue && moldura?.tipo === "sistema") {
    liberarAlteracoes();
    avisoLogin = "Sua sessão foi encerrada em outra aba. Entre novamente para continuar.";
    moldura = null;
    if (naTelaDeLogin) void navegar();
    else location.hash = "#/login";
  } else if (evento.newValue && naTelaDeLogin) {
    vigiarSessao();
    location.hash = "#/painel";
  }
});
// Só agenda a expiração de uma sessão ainda válida; token vencido é tratado em navegar()
if (lerToken() && sessaoValida()) vigiarSessao();
void navegar();
