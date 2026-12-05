import { icone } from "../icones.js";
import { cabecalhoPagina } from "../layout.js";
import { el, ico, normalizar } from "../ui.js";

// Central de ajuda: perguntas frequentes em acordeão, com busca
const TOPICOS = [
  {
    grupo: "Primeiros passos",
    perguntas: [
      {
        p: "Como acesso o sistema?",
        r: `<p>Na tela de login, informe seu e-mail e senha de voluntário e clique em <strong>Entrar</strong>. Para a avaliação do projeto existe uma conta de demonstração; use o botão <strong>Preencher automaticamente</strong> na própria tela de login.</p>`,
      },
      {
        p: "O que é o ambiente de demonstração?",
        r: `<p>É uma instalação do sistema com dados <strong>fictícios</strong> (6 doadores e 5 doações) e um usuário de teste. Ele serve para avaliar o funcionamento. Não cadastre dados pessoais reais. Para recriar os dados originais, rode <code>npm run banco:recriar</code>.</p>`,
      },
    ],
  },
  {
    grupo: "Doadores",
    perguntas: [
      {
        p: "Como cadastro um doador?",
        r: `<ol><li>Abra <strong>Doadores</strong> no menu.</li><li>Clique em <strong>Novo doador</strong>.</li><li>Informe o nome (obrigatório) e, se quiser, e-mail e telefone.</li><li>Clique em <strong>Cadastrar doador</strong>.</li></ol><p>O e-mail não pode se repetir entre doadores.</p>`,
      },
      {
        p: "Como edito um doador?",
        r: `<p>Na lista de doadores, abra o menu <strong>⋮</strong> da linha e escolha <strong>Editar</strong>, ou clique no nome para ver os detalhes e use o botão <strong>Editar</strong>.</p>`,
      },
      {
        p: "Por que não consigo excluir alguns doadores?",
        r: `<p>Doadores que já têm doações registradas não podem ser excluídos. Se fossem, o histórico de doações ficaria sem dono e os totais deixariam de bater. Você continua podendo editar os dados de contato desse doador.</p>`,
      },
    ],
  },
  {
    grupo: "Doações",
    perguntas: [
      {
        p: "Como registro uma doação?",
        r: `<ol><li>Clique em <strong>Registrar doação</strong> (menu ou painel).</li><li>Escolha o doador e confira a data.</li><li>Selecione cada material e informe a quantidade. Use <strong>Adicionar material</strong> para incluir outros.</li><li>Confira o resumo ao lado e clique em <strong>Registrar doação</strong>.</li></ol><p>A doação é gravada inteira de uma vez: se algo der errado, nada é salvo pela metade.</p>`,
      },
      {
        p: "Posso repetir o mesmo material na mesma doação?",
        r: `<p>Não. Cada material aparece uma vez por doação; para mais unidades, aumente a quantidade. Materiais já escolhidos ficam indisponíveis nas outras linhas.</p>`,
      },
      {
        p: "Como consulto doações anteriores?",
        r: `<p>Em <strong>Doações</strong>, use a busca (doador, material ou observação), o período, a categoria e a ordenação. Alterne entre <strong>Lista</strong> e <strong>Cartões</strong> e clique em uma doação para ver os detalhes. O botão <strong>Exportar CSV</strong> baixa exatamente as doações filtradas.</p>`,
      },
    ],
  },
  {
    grupo: "Painel",
    perguntas: [
      {
        p: "Como interpreto os indicadores do painel?",
        r: `<ul><li><strong>Doações registradas</strong> conta quantas vezes alguém doou.</li><li><strong>Materiais recebidos</strong> soma as quantidades registradas de todos os itens. Como o catálogo usa unidades de medida diferentes (unidade, kit, caixa, exemplar), o total não representa necessariamente o número de objetos físicos: uma caixa conta como 1.</li><li><strong>Evolução mensal</strong> usa a data de cada doação; alterne entre materiais e doações.</li><li><strong>Resumo do mês</strong> compara o mês atual com o anterior em números absolutos.</li></ul><p>Todos os números são calculados a partir dos registros do banco, sem metas ou estimativas.</p>`,
      },
    ],
  },
  {
    grupo: "Conta e segurança",
    perguntas: [
      {
        p: "O que fazer quando a sessão expira?",
        r: `<p>Por segurança, a sessão dura 8 horas. Quando ela expira, o sistema volta para o login com um aviso. Entre novamente: você será levado de volta à página em que estava.</p>`,
      },
      {
        p: "Errei a senha várias vezes e fui bloqueado. E agora?",
        r: `<p>Depois de 5 tentativas sem sucesso para o mesmo e-mail (ou 50 vindas do mesmo computador, com e-mails diferentes), o login fica bloqueado por 15 minutos. Aguarde e tente de novo com a senha correta. Em ambiente de teste, reiniciar a API também libera o bloqueio.</p>`,
      },
      {
        p: "Como mudo para o tema escuro?",
        r: `<p>Use o botão de lua no topo da tela ou vá em <strong>Configurações › Preferências</strong>, onde também existe a opção <strong>Automático</strong>, que segue o tema do sistema operacional.</p>`,
      },
    ],
  },
];

export function telaAjuda(conteudo, { logado }) {
  const busca = el("input", {
    class: "entrada",
    type: "search",
    placeholder: "Buscar na ajuda",
    "aria-label": "Buscar na central de ajuda",
  });
  const lista = el("div", { class: "ajuda-grupos" });
  const semResultado = el(
    "p",
    { class: "texto-vazio", hidden: true, role: "status" },
    "Nenhuma pergunta encontrada. Tente outras palavras.",
  );

  for (const topico of TOPICOS) {
    lista.append(
      el(
        "section",
        { class: "ajuda-grupo", "aria-label": topico.grupo },
        el("h2", {}, topico.grupo),
        el(
          "div",
          { class: "acordeao" },
          ...topico.perguntas.map((q) =>
            el(
              "details",
              { "data-busca": normalizar(q.p + " " + q.r.replace(/<[^>]+>/g, " ")) },
              el("summary", {}, el("span", {}, q.p), ico("chevron_baixo")),
              el("div", { class: "resposta", html: q.r }),
            ),
          ),
        ),
      ),
    );
  }

  busca.addEventListener("input", () => {
    const termo = normalizar(busca.value.trim());
    let algum = false;
    for (const grupo of lista.children) {
      let visiveis = 0;
      for (const item of grupo.querySelectorAll("details")) {
        const mostra = !termo || item.dataset.busca.includes(termo);
        item.hidden = !mostra;
        if (termo && mostra) item.open = true;
        if (mostra) visiveis++;
      }
      grupo.hidden = visiveis === 0;
      algum ||= visiveis > 0;
    }
    semResultado.hidden = algum;
  });

  conteudo.append(
    cabecalhoPagina({
      titulo: "Central de ajuda",
      descricao: "Respostas rápidas sobre o uso do sistema de gestão de doações.",
    }),
    el(
      "div",
      { class: "layout-ajuda" },
      el(
        "div",
        {},
        el("div", { class: "busca com-icone ajuda-busca" }, ico("busca"), busca),
        semResultado,
        lista,
      ),
      el(
        "aside",
        { class: "cartao ajuda-lateral" },
        el("div", {
          class: "cartao-corpo",
          html: `
          <span class="caixa-icone">${icone("info")}</span>
          <h2>Precisa de mais detalhes?</h2>
          <p>Este é um protótipo acadêmico e não possui canal de atendimento. As instruções completas de instalação estão no arquivo README do repositório.</p>
          <ul class="lista-links">
            <li><a href="#/sobre">Sobre o Instituto</a></li>
            <li><a href="#/termos">Termos de uso</a></li>
            <li><a href="#/privacidade">Política de privacidade</a></li>
            <li><a href="#/cookies">Cookies e armazenamento</a></li>
          </ul>`,
        }),
      ),
    ),
  );
  if (!logado)
    conteudo
      .querySelector(".ajuda-lateral .cartao-corpo")
      .append(el("a", { class: "btn btn-bloco", href: "#/login" }, "Acessar o sistema"));
}
