import { entrar } from "../api.js";
import { icone, marca } from "../icones.js";
import { esconderMensagem, mostrarMensagem } from "../ui.js";

export function telaLogin(raiz, aoEntrar, aviso) {
  document.title = "Entrar · Instituto Caminhos do Saber";
  raiz.innerHTML = `
    <main class="login">
      <section class="login-marca">
        <div class="login-logo">${marca}<span>Instituto<br /><strong>Caminhos do Saber</strong></span></div>
        <h1>Cada material doado abre um caminho.</h1>
        <p>Sistema de gestão de doações de materiais educativos para crianças e jovens atendidos pelo Instituto.</p>
        <ul class="login-destaques">
          <li>${icone("doadores")} Cadastro de doadores</li>
          <li>${icone("presente")} Registro de doações por item</li>
          <li>${icone("cadeado")} Acesso restrito a voluntários</li>
        </ul>
      </section>

      <section class="login-form">
        <form id="form-login" class="cartao" novalidate>
          <h2>Entrar</h2>
          <p class="subtitulo">Acesso para voluntários do Instituto</p>
          <label>
            E-mail
            <input name="email" type="email" required autocomplete="username" placeholder="voce@caminhosdosaber.org" />
          </label>
          <label>
            Senha
            <input name="senha" type="password" required autocomplete="current-password" placeholder="Sua senha" />
          </label>
          <p id="msg-login" class="mensagem" role="status" hidden></p>
          <button type="submit" class="largo">Entrar ${icone("seta")}</button>
          <div class="demo">
            <strong>Acesso de demonstração</strong>
            <span>E-mail: <code>voluntario@caminhosdosaber.org</code></span>
            <span>Senha: <code>caminhos123</code></span>
            <button type="button" id="preencher-demo" class="link">Preencher automaticamente</button>
          </div>
        </form>
      </section>
    </main>
  `;

  const form = raiz.querySelector("#form-login");
  const msg = raiz.querySelector("#msg-login");
  const botao = form.querySelector('button[type="submit"]');
  if (aviso) mostrarMensagem(msg, aviso, "info");

  raiz.querySelector("#preencher-demo").addEventListener("click", () => {
    form.elements.email.value = "voluntario@caminhosdosaber.org";
    form.elements.senha.value = "caminhos123";
    botao.focus();
  });

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const email = form.elements.email.value.trim();
    const senha = form.elements.senha.value;
    if (!email || !senha) {
      mostrarMensagem(msg, "Informe e-mail e senha.", "erro");
      return;
    }
    botao.disabled = true; // evita dois cliques enquanto a requisição está em andamento
    esconderMensagem(msg);
    botao.classList.add("carregando");
    try {
      await entrar(email, senha);
      aoEntrar();
    } catch (erro) {
      mostrarMensagem(msg, erro.message, "erro");
      form.elements.senha.value = "";
      form.elements.senha.focus();
    } finally {
      botao.disabled = false;
      botao.classList.remove("carregando");
    }
  });

  form.elements.email.focus();
}
