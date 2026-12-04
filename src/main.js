import "./style.css";
import { lerNomeUsuario, lerToken, quandoSessaoExpirar, sair, verificarSaude } from "./api.js";
import { icone, marca } from "./icones.js";
import { telaDoacoes, telaNovaDoacao } from "./pages/doacoes.js";
import { telaDoadores } from "./pages/doadores.js";
import { telaLogin } from "./pages/login.js";
import { telaPainel } from "./pages/painel.js";
import { iniciais } from "./ui.js";

const raiz = document.querySelector("#app");

// Cada endereço depois do # mostra uma tela
const rotas = {
  "#/painel": { tela: telaPainel, titulo: "Painel" },
  "#/doadores": { tela: telaDoadores, titulo: "Doadores" },
  "#/doacoes/nova": { tela: telaNovaDoacao, titulo: "Registrar doação" },
  "#/doacoes": { tela: telaDoacoes, titulo: "Doações" },
};

// Moldura do sistema: menu lateral (computador) ou superior (celular), conteúdo e rodapé
function mostrarSistema() {
  raiz.innerHTML = `
    <div class="sistema">
      <header class="topo">
        <a class="marca" href="#/painel">${marca}<span>Instituto<br /><strong>Caminhos do Saber</strong></span></a>
        <nav aria-label="Principal">
          <a href="#/painel">${icone("painel")}<span>Painel</span></a>
          <a href="#/doadores">${icone("doadores")}<span>Doadores</span></a>
          <a href="#/doacoes/nova">${icone("presente")}<span>Registrar doação</span></a>
          <a href="#/doacoes">${icone("lista")}<span>Doações</span></a>
        </nav>
        <div class="usuario">
          <span class="avatar pequeno" id="avatar-usuario"></span>
          <span class="usuario-nome" id="nome-topo"></span>
          <button id="sair" class="secundario icone-so" title="Sair" aria-label="Sair">${icone("sair")}</button>
        </div>
      </header>
      <main id="conteudo" class="conteudo" tabindex="-1"></main>
      <footer class="rodape">
        <span>Instituto Caminhos do Saber · PIE II</span>
        <span>Status da API: <span id="status-api" class="status">verificando...</span></span>
      </footer>
    </div>
  `;
  const nome = lerNomeUsuario() ?? "Voluntário";
  raiz.querySelector("#nome-topo").textContent = nome;
  raiz.querySelector("#avatar-usuario").textContent = iniciais(nome);
  raiz.querySelector("#sair").addEventListener("click", () => {
    sair();
    location.hash = "";
    iniciar();
  });
  void atualizarStatus();
  void navegar();
}

async function navegar() {
  // Sem token, qualquer endereço leva ao login
  if (!lerToken()) return iniciar();
  const conteudo = raiz.querySelector("#conteudo");
  if (!conteudo) return mostrarSistema();

  const rota = rotas[location.hash] ? location.hash : "#/painel";
  for (const link of raiz.querySelectorAll("nav a")) {
    if (link.getAttribute("href") === rota) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  document.title = `${rotas[rota].titulo} · Instituto Caminhos do Saber`;
  conteudo.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  await rotas[rota].tela(conteudo);
}

// Indicador no rodapé, herdado da Atividade 1: mostra se a API e o banco estão no ar
async function atualizarStatus() {
  const status = raiz.querySelector("#status-api");
  if (!status) return;
  try {
    const saude = await verificarSaude();
    const hora = new Date(saude.timestamp).toLocaleString("pt-BR");
    status.textContent = `${saude.status} · banco: ${saude.banco} (${hora})`;
    status.className = saude.banco === "ok" ? "status ok" : "status erro";
  } catch {
    status.textContent = "fora do ar";
    status.className = "status erro";
  }
}

function iniciar(aviso) {
  if (lerToken()) mostrarSistema();
  else telaLogin(raiz, () => mostrarSistema(), aviso);
}

// Token expirado durante o uso: volta ao login com um aviso
quandoSessaoExpirar(() => iniciar("Sua sessão expirou. Entre novamente."));

window.addEventListener("hashchange", () => {
  if (lerToken()) void navegar();
});

iniciar();
