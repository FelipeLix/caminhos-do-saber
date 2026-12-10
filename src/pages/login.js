import { entrar, verificarSaude } from "../api.js";
import { VERSAO } from "../config.js";
import { icone, marcaCompleta } from "../icones.js";
import { alerta } from "../ui.js";
import { textoStatus } from "../layout.js";

const DEMO = { email: "voluntario@caminhosdosaber.org", senha: "caminhos123" };

export function telaLogin(raiz, { aviso, aoEntrar }) {
  raiz.innerHTML = `
    <div class="login">
      <section class="login-marca" aria-label="Apresentação do Instituto">
        <div class="login-marca-topo"><span class="marca marca-clara">${marcaCompleta()}</span></div>
        <div class="login-mensagem">
          <p class="sobretitulo">Gestão de doações educativas</p>
          <h1>Cada material doado abre um caminho.</h1>
          <p>Organize os doadores e as doações de materiais que chegam às crianças e jovens atendidos pelo Instituto.</p>
          <ul class="login-destaques">
            <li>${icone("doadores")}<span><strong>Doadores organizados</strong>Cadastro, contatos e histórico de cada doador.</span></li>
            <li>${icone("presente")}<span><strong>Doações por material</strong>Cada item registrado com quantidade e categoria.</span></li>
            <li>${icone("grafico")}<span><strong>Visão do impacto</strong>Indicadores calculados com os registros reais.</span></li>
          </ul>
        </div>
        <p class="login-nota">Projeto acadêmico · PIE II · Análise e Desenvolvimento de Sistemas</p>
      </section>

      <section class="login-area">
        <div class="login-cartao">
          <div class="login-cabeca">
            <span class="marca login-marca-movel">${marcaCompleta()}</span>
            <h2 id="titulo-login">Acesse sua conta</h2>
            <p>Área restrita aos voluntários do Instituto.</p>
          </div>
          <div id="msg-login"></div>
          <form id="form-login" novalidate aria-labelledby="titulo-login">
            <div class="campo">
              <label for="login-email">E-mail</label>
              <div class="com-icone">
                <span class="ico">${icone("email")}</span>
                <input id="login-email" class="entrada" name="email" type="email" required autocomplete="username" placeholder="voce@caminhosdosaber.org" aria-describedby="erro-email" />
              </div>
              <p class="erro-campo" id="erro-email" hidden></p>
            </div>
            <div class="campo">
              <label for="login-senha">Senha</label>
              <div class="com-botao">
                <input id="login-senha" class="entrada" name="senha" type="password" required autocomplete="current-password" placeholder="Sua senha" aria-describedby="erro-senha aviso-caps" />
                <button type="button" class="btn btn-fantasma" id="mostrar-senha" aria-label="Mostrar senha" aria-pressed="false" title="Mostrar senha">${icone("olho")}</button>
              </div>
              <p class="erro-campo" id="erro-senha" hidden></p>
              <p class="ajuda" id="aviso-caps" hidden>${icone("alerta", "icone")} Caps Lock está ativado.</p>
            </div>
            <button type="submit" class="btn btn-bloco" id="entrar">Entrar ${icone("seta")}</button>
          </form>

          <aside class="demo" aria-labelledby="titulo-demo">
            <div class="demo-cabeca">
              <span class="selo selo-destaque">${icone("semente")} Recurso acadêmico</span>
              <h3 id="titulo-demo">Acesso de demonstração</h3>
            </div>
            <p>Conta fictícia criada para a avaliação do projeto. Não use dados pessoais reais.</p>
            <dl>
              <div><dt>E-mail</dt><dd><code>${DEMO.email}</code></dd></div>
              <div><dt>Senha</dt><dd><code>${DEMO.senha}</code></dd></div>
            </dl>
            <button type="button" class="btn btn-secundario btn-sm" id="preencher-demo">${icone("check")} Preencher automaticamente</button>
          </aside>
        </div>
        <footer class="login-rodape">
          <nav aria-label="Documentos">
            <a href="#/termos">Termos de uso</a>
            <a href="#/privacidade">Privacidade</a>
            <a href="#/cookies">Cookies</a>
            <a href="#/sobre">Sobre</a>
            <a href="#/ajuda">Ajuda</a>
          </nav>
          <span>Versão ${VERSAO}</span>
          <span class="status-servico" role="status" id="status-login">
            <span class="status-ponto" aria-hidden="true"></span>
            <span class="status-texto">Verificando a API...</span>
          </span>
        </footer>
      </section>
    </div>
  `;

  // Status da API com data e hora já na página inicial (Atividade 1)
  const statusLogin = raiz.querySelector("#status-login");
  verificarSaude()
    .then((saude) => {
      statusLogin.classList.add(saude.banco === "ok" ? "ok" : "erro");
      statusLogin.querySelector(".status-texto").textContent = textoStatus(saude);
    })
    .catch(() => {
      statusLogin.classList.add("erro");
      statusLogin.querySelector(".status-texto").textContent = "Status da API: indisponível";
    });

  const form = raiz.querySelector("#form-login");
  const email = form.elements.email;
  const senha = form.elements.senha;
  const botaoEntrar = raiz.querySelector("#entrar");
  const caixaMsg = raiz.querySelector("#msg-login");
  const mostrarSenha = raiz.querySelector("#mostrar-senha");
  const avisoCaps = raiz.querySelector("#aviso-caps");

  const mensagem = (texto, tipo = "erro") =>
    caixaMsg.replaceChildren(texto ? alerta(texto, tipo) : "");
  if (aviso) mensagem(aviso, "aviso");

  function erroDe(campo, texto) {
    const erro = raiz.querySelector(`#erro-${campo.name}`);
    if (texto) campo.setAttribute("aria-invalid", "true");
    else campo.removeAttribute("aria-invalid");
    erro.textContent = texto ?? "";
    erro.hidden = !texto;
  }

  mostrarSenha.addEventListener("click", () => {
    const visivel = senha.type === "password";
    senha.type = visivel ? "text" : "password";
    mostrarSenha.innerHTML = icone(visivel ? "olho_fechado" : "olho");
    mostrarSenha.setAttribute("aria-pressed", String(visivel));
    mostrarSenha.setAttribute("aria-label", visivel ? "Ocultar senha" : "Mostrar senha");
    mostrarSenha.title = visivel ? "Ocultar senha" : "Mostrar senha";
    senha.focus();
  });

  senha.addEventListener("keyup", (evento) => {
    avisoCaps.hidden = !evento.getModifierState?.("CapsLock");
  });

  raiz.querySelector("#preencher-demo").addEventListener("click", () => {
    email.value = DEMO.email;
    senha.value = DEMO.senha;
    erroDe(email);
    erroDe(senha);
    botaoEntrar.focus();
  });

  for (const campo of [email, senha]) campo.addEventListener("input", () => erroDe(campo));

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    mensagem("");
    const valorEmail = email.value.trim();
    let invalido = false;
    if (!valorEmail) {
      erroDe(email, "Informe seu e-mail.");
      invalido = true;
    } else if (!email.checkValidity()) {
      erroDe(email, "Informe um e-mail válido, como nome@exemplo.org.");
      invalido = true;
    }
    if (!senha.value) {
      erroDe(senha, "Informe sua senha.");
      invalido = true;
    }
    if (invalido) {
      form.querySelector("[aria-invalid='true']")?.focus();
      return;
    }

    if (botaoEntrar.disabled) return; // uma tentativa por vez, mesmo com Enter repetido
    botaoEntrar.disabled = true;
    botaoEntrar.classList.add("carregando");
    botaoEntrar.setAttribute("aria-busy", "true");
    try {
      await entrar(valorEmail, senha.value);
      aoEntrar();
    } catch (erro) {
      mensagem(erro.message, erro.status === 429 ? "aviso" : "erro");
      senha.value = "";
      senha.focus();
    } finally {
      botaoEntrar.disabled = false;
      botaoEntrar.classList.remove("carregando");
      botaoEntrar.removeAttribute("aria-busy");
    }
  });

  email.focus();
}
