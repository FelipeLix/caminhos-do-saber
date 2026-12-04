import { VERSAO } from "../config.js";
import { icone, simbolo } from "../icones.js";
import { el } from "../ui.js";

// Página institucional. O Instituto é conceitual: não há números, parceiros ou resultados inventados.
export function telaSobre(conteudo, { logado }) {
  conteudo.append(
    el("div", {
      class: "sobre",
      html: `
      <section class="sobre-hero">
        <div class="sobre-hero-texto">
          <p class="sobretitulo">Sobre o Instituto</p>
          <h1>Educação que começa com o material certo nas mãos certas.</h1>
          <p class="descricao">O Instituto Caminhos do Saber é uma organização educacional sem fins lucrativos, criada como conceito para o Projeto Integrador Extensionista II. Sua proposta é apoiar o desenvolvimento de crianças e jovens por meio da educação, inspirada no trabalho de instituições como o Instituto Ayrton Senna.</p>
          <span class="selo selo-destaque">${icone("semente")} Organização conceitual · projeto acadêmico</span>
        </div>
        <div class="sobre-hero-marca" aria-hidden="true">${simbolo("sobre-simbolo")}</div>
      </section>

      <section class="sobre-pilares" aria-label="Missão e proposta">
        <article class="cartao">
          <span class="caixa-icone">${icone("coracao")}</span>
          <h2>Missão (conceitual)</h2>
          <p>Ampliar as oportunidades de aprendizagem de crianças e jovens, garantindo que tenham os materiais de que precisam para estudar, ler, criar e se desenvolver.</p>
        </article>
        <article class="cartao">
          <span class="caixa-icone ambar">${icone("livro")}</span>
          <h2>Proposta educacional</h2>
          <p>Apoio ao estudo com material escolar, incentivo à leitura com acervo literário, acesso a tecnologia e atividades de arte e esporte como parte da formação integral.</p>
        </article>
        <article class="cartao">
          <span class="caixa-icone verde">${icone("presente")}</span>
          <h2>Por que doar materiais</h2>
          <p>Um caderno, um livro ou um computador revisado mudam a rotina de quem estuda. Organizar bem cada doação ajuda a saber o que chegou, o que falta e a agradecer a quem contribuiu.</p>
        </article>
      </section>

      <section class="cartao sobre-sistema">
        <div class="cartao-corpo">
          <h2>O que este sistema faz</h2>
          <p class="descricao">Substitui planilhas e anotações em papel por um registro organizado e seguro.</p>
          <ul class="lista-check">
            <li>${icone("check")} Cadastro de doadores com contatos e histórico de doações.</li>
            <li>${icone("check")} Registro de cada doação com materiais, quantidades e categorias.</li>
            <li>${icone("check")} Painel com indicadores calculados a partir dos registros reais.</li>
            <li>${icone("check")} Acesso restrito a voluntários, com proteção dos dados dos doadores.</li>
          </ul>
        </div>
      </section>

      <section class="cartao sobre-academico">
        <div class="cartao-corpo">
          <h2>Contexto acadêmico</h2>
          <dl class="lista-dados">
            <div><dt>Projeto</dt><dd>Projeto Integrador Extensionista II (PIE II)</dd></div>
            <div><dt>Curso</dt><dd>Análise e Desenvolvimento de Sistemas</dd></div>
            <div><dt>Aluno</dt><dd>Felipe Domingues Rodrigues</dd></div>
            <div><dt>Tecnologias</dt><dd>Vite+, JavaScript, Node.js com Express, MySQL/MariaDB e autenticação JWT</dd></div>
            <div><dt>Versão</dt><dd>${VERSAO}</dd></div>
          </dl>
          <p class="nota">Todos os doadores, doações e usuários presentes no ambiente de demonstração são fictícios. O Instituto não possui CNPJ, endereço ou equipe real.</p>
        </div>
      </section>
    `,
    }),
  );
  if (!logado) {
    conteudo
      .querySelector(".sobre-academico .cartao-corpo")
      .append(el("a", { class: "btn", href: "#/login" }, "Acessar o sistema"));
  }
}
