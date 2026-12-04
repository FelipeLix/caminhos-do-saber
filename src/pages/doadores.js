import { atualizarDoador, criarDoador, excluirDoador, listarDoadores } from "../api.js";
import { icone } from "../icones.js";
import { confirmar, el, esconderMensagem, estado, ico, iniciais, mostrarMensagem } from "../ui.js";

// Tela de doadores: listar, cadastrar, editar e excluir
export async function telaDoadores(app) {
  app.innerHTML = `
    <div class="titulo-tela">
      <div>
        <h1>Doadores</h1>
        <p class="subtitulo">Pessoas e empresas que doam materiais educativos ao Instituto.</p>
      </div>
    </div>
    <div class="layout-doadores">
      <form id="form-doador" class="cartao formulario" novalidate>
        <h2 id="titulo-form">Novo doador</h2>
        <label>
          <span class="rotulo">Nome <span class="obrigatorio" aria-hidden="true">*</span></span>
          <input name="nome" required maxlength="150" autocomplete="name" placeholder="Nome da pessoa ou empresa" />
        </label>
        <label>
          <span class="rotulo">E-mail <span class="opcional">(opcional)</span></span>
          <input name="email" type="email" maxlength="100" autocomplete="email" placeholder="nome@exemplo.com" />
        </label>
        <label>
          <span class="rotulo">Telefone <span class="opcional">(opcional)</span></span>
          <input name="telefone" type="tel" maxlength="20" autocomplete="tel" placeholder="(11) 90000-0000" />
        </label>
        <p id="msg-form" class="mensagem" role="status" hidden></p>
        <div class="acoes">
          <button type="submit">${icone("ok")} <span id="texto-salvar">Cadastrar doador</span></button>
          <button type="button" id="cancelar" class="secundario" hidden>Cancelar edição</button>
        </div>
      </form>

      <section>
        <div class="barra-lista">
          <h2 id="contagem">Cadastrados</h2>
          <label class="busca">
            ${icone("busca")}
            <input id="busca" type="search" placeholder="Buscar por nome, e-mail ou telefone" aria-label="Buscar doador" />
          </label>
        </div>
        <p id="msg-lista" class="mensagem" role="status" hidden></p>
        <ul id="lista-doadores" class="lista"></ul>
      </section>
    </div>
  `;

  const form = app.querySelector("#form-doador");
  const titulo = app.querySelector("#titulo-form");
  const textoSalvar = app.querySelector("#texto-salvar");
  const botaoSalvar = form.querySelector('button[type="submit"]');
  const botaoCancelar = app.querySelector("#cancelar");
  const msgForm = app.querySelector("#msg-form");
  const msgLista = app.querySelector("#msg-lista");
  const lista = app.querySelector("#lista-doadores");
  const contagem = app.querySelector("#contagem");
  const busca = app.querySelector("#busca");
  let editandoId = null; // null: cadastrando. Um número: editando esse doador.
  let doadores = [];

  async function carregar() {
    lista.replaceChildren(estado("Carregando doadores...", "carregando"));
    try {
      doadores = await listarDoadores();
      desenhar();
    } catch (erro) {
      lista.replaceChildren();
      mostrarMensagem(msgLista, erro.message, "erro");
    }
  }

  function desenhar() {
    contagem.textContent = `Cadastrados (${doadores.length})`;
    const termo = busca.value.trim().toLowerCase();
    const filtrados = doadores.filter((d) =>
      [d.nome, d.email, d.telefone].some((campo) => campo?.toLowerCase().includes(termo)),
    );
    if (doadores.length === 0) {
      lista.replaceChildren(estado("Nenhum doador cadastrado ainda. Use o formulário ao lado."));
    } else if (filtrados.length === 0) {
      lista.replaceChildren(estado(`Nenhum doador encontrado para "${busca.value.trim()}".`));
    } else {
      lista.replaceChildren(...filtrados.map(cartaoDoador));
    }
  }

  function cartaoDoador(doador) {
    return el(
      "li",
      { class: `cartao doador${editandoId === doador.id_doador ? " editando" : ""}` },
      el("span", { class: "avatar" }, iniciais(doador.nome)),
      el(
        "div",
        { class: "doador-dados" },
        el("strong", {}, doador.nome),
        el("span", { class: "detalhe" }, ico("email"), doador.email ?? "sem e-mail"),
        el("span", { class: "detalhe" }, ico("telefone"), doador.telefone ?? "sem telefone"),
      ),
      el(
        "div",
        { class: "acoes" },
        el(
          "button",
          {
            type: "button",
            class: "secundario icone-so",
            title: "Editar",
            "aria-label": `Editar ${doador.nome}`,
            onclick: () => editar(doador),
          },
          ico("editar"),
        ),
        el(
          "button",
          {
            type: "button",
            class: "perigo icone-so",
            title: "Excluir",
            "aria-label": `Excluir ${doador.nome}`,
            onclick: () => excluir(doador),
          },
          ico("lixeira"),
        ),
      ),
    );
  }

  function editar(doador) {
    editandoId = doador.id_doador;
    form.elements.nome.value = doador.nome;
    form.elements.email.value = doador.email ?? "";
    form.elements.telefone.value = doador.telefone ?? "";
    titulo.textContent = "Editar doador";
    textoSalvar.textContent = "Salvar alterações";
    botaoCancelar.hidden = false;
    form.classList.add("editando");
    esconderMensagem(msgForm);
    desenhar();
    form.scrollIntoView({ behavior: "smooth", block: "start" });
    form.elements.nome.focus();
  }

  function limparFormulario() {
    editandoId = null;
    form.reset();
    titulo.textContent = "Novo doador";
    textoSalvar.textContent = "Cadastrar doador";
    botaoCancelar.hidden = true;
    form.classList.remove("editando");
  }

  async function excluir(doador) {
    const ok = await confirmar({
      titulo: "Excluir doador?",
      texto: `${doador.nome} será removido do cadastro. Esta ação não pode ser desfeita.`,
      botao: "Excluir",
    });
    if (!ok) return;
    esconderMensagem(msgLista);
    try {
      await excluirDoador(doador.id_doador);
      mostrarMensagem(msgLista, `${doador.nome} foi excluído.`);
      if (editandoId === doador.id_doador) limparFormulario();
      await carregar();
    } catch (erro) {
      mostrarMensagem(msgLista, erro.message, "erro");
    }
  }

  // Validação no navegador, com as mesmas regras da API (a API valida de novo)
  function validar(dados) {
    if (!dados.nome) return "Informe o nome do doador.";
    if (dados.email && !form.elements.email.checkValidity()) return "Informe um e-mail válido.";
    return null;
  }

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault(); // sem isso, o navegador recarrega a página
    const dados = {
      nome: form.elements.nome.value.trim(),
      email: form.elements.email.value.trim(),
      telefone: form.elements.telefone.value.trim(),
    };
    const erro = validar(dados);
    if (erro) {
      mostrarMensagem(msgForm, erro, "erro");
      return;
    }

    botaoSalvar.disabled = true; // evita cadastro duplicado por clique duplo
    esconderMensagem(msgForm);
    try {
      if (editandoId) {
        await atualizarDoador(editandoId, dados);
        mostrarMensagem(msgForm, `Dados de ${dados.nome} atualizados.`);
      } else {
        const novo = await criarDoador(dados);
        mostrarMensagem(msgForm, `${novo.nome} foi cadastrado.`);
      }
      limparFormulario();
      await carregar();
    } catch (erro) {
      mostrarMensagem(msgForm, erro.message, "erro");
    } finally {
      botaoSalvar.disabled = false;
    }
  });

  botaoCancelar.addEventListener("click", () => {
    limparFormulario();
    esconderMensagem(msgForm);
    desenhar();
  });

  busca.addEventListener("input", desenhar);

  await carregar();
}
