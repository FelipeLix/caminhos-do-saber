// Textos dos documentos institucionais. Escritos para ESTE projeto e conferidos com o código:
// descrevem apenas dados, mecanismos e medidas que existem de fato no sistema.
// Conteúdo fixo do código (sem dados de usuários): pode ser exibido como HTML com segurança.

export const DOCUMENTOS = {
  termos: {
    titulo: "Termos de uso",
    descricao:
      "Regras de acesso e uso do sistema de gestão de doações do Instituto Caminhos do Saber, um protótipo acadêmico.",
    secoes: [
      {
        id: "apresentacao",
        titulo: "Apresentação e finalidade",
        html: `<p>Este sistema organiza o cadastro de doadores e o registro de doações de materiais educativos destinados às crianças e jovens do <strong>Instituto Caminhos do Saber</strong>.</p>
<p>Ele permite cadastrar, editar e excluir doadores, registrar doações com um ou mais materiais, consultar o histórico e acompanhar indicadores calculados a partir dos registros.</p>`,
      },
      {
        id: "natureza",
        titulo: "Natureza acadêmica do projeto",
        html: `<p>O sistema é um <strong>protótipo acadêmico</strong>, desenvolvido no Projeto Integrador Extensionista II (PIE II) do curso de Análise e Desenvolvimento de Sistemas.</p>
<p>O Instituto Caminhos do Saber é uma organização <strong>conceitual</strong>, criada para o projeto e inspirada no trabalho de instituições que atuam na educação de crianças e jovens. Os doadores, as doações e o usuário de demonstração são <strong>fictícios</strong>.</p>`,
      },
      {
        id: "acesso",
        titulo: "Condições de acesso",
        html: `<ul>
<li>As áreas de gestão são restritas a voluntários com e-mail e senha cadastrados.</li>
<li>O acesso é feito por uma sessão com validade de <strong>8 horas</strong>. Depois disso, é preciso entrar novamente.</li>
<li>As páginas de documentos, a página sobre o Instituto e a central de ajuda podem ser lidas sem login.</li>
<li>A conta de demonstração existe apenas para a avaliação acadêmica e <strong>não deve ser usada</strong> em uma eventual implantação real.</li>
</ul>`,
      },
      {
        id: "responsabilidades",
        titulo: "Responsabilidades de quem usa",
        html: `<ul>
<li>Registrar informações corretas e apenas as necessárias para a gestão das doações.</li>
<li>Não cadastrar dados pessoais sensíveis, documentos (como CPF) ou endereços: o sistema não foi feito para eles.</li>
<li>Encerrar a sessão (botão <strong>Sair</strong>) ao terminar, principalmente em computadores compartilhados.</li>
</ul>`,
      },
      {
        id: "credenciais",
        titulo: "Proteção das credenciais",
        html: `<p>A senha é pessoal e não deve ser compartilhada. O sistema guarda apenas uma versão cifrada da senha (hash bcrypt), nunca a senha em si.</p>
<p>Por segurança, depois de <strong>5 tentativas de login sem sucesso</strong> para o mesmo e-mail a partir do mesmo computador, novas tentativas ficam bloqueadas por 15 minutos. O mesmo acontece depois de 50 tentativas sem sucesso vindas de um mesmo computador, com quaisquer e-mails.</p>`,
      },
      {
        id: "uso-indevido",
        titulo: "Uso adequado e restrições",
        html: `<p>Não é permitido:</p>
<ul>
<li>tentar acessar áreas restritas sem autorização ou usar credenciais de outra pessoa;</li>
<li>inserir conteúdo ofensivo, ilegal ou que não tenha relação com as doações;</li>
<li>tentar explorar falhas, sobrecarregar o sistema ou alterar seu funcionamento;</li>
<li>usar o ambiente de demonstração para guardar dados pessoais reais.</li>
</ul>`,
      },
      {
        id: "disponibilidade",
        titulo: "Disponibilidade",
        html: `<p>O sistema roda no computador onde foi instalado, sem servidor na internet. Ele fica disponível apenas enquanto a API, o frontend e o banco de dados estiverem em execução nessa máquina. Não há garantia de disponibilidade contínua nem de cópias de segurança automáticas.</p>`,
      },
      {
        id: "limitacoes",
        titulo: "Limitações do ambiente de demonstração",
        html: `<ul>
<li>Os dados de demonstração podem ser apagados e recriados a qualquer momento com o comando <code>npm run banco:recriar</code>.</li>
<li>O ambiente local usa HTTP sem certificado (sem HTTPS), adequado apenas para testes.</li>
<li>Existe um único perfil de acesso (voluntário), sem níveis de permissão diferentes.</li>
</ul>`,
      },
      {
        id: "atualizacoes",
        titulo: "Atualizações destes termos",
        html: `<p>Estes termos podem ser atualizados junto com novas versões do projeto. A data e a versão do documento aparecem no topo desta página.</p>`,
      },
    ],
  },

  privacidade: {
    titulo: "Política de privacidade",
    descricao:
      "Quais dados o sistema trata, para quê, onde ficam guardados e como são protegidos, conforme o funcionamento real do código.",
    secoes: [
      {
        id: "escopo",
        titulo: "Escopo e natureza acadêmica",
        html: `<p>Esta política descreve o tratamento de dados no protótipo acadêmico do Instituto Caminhos do Saber (PIE II). Ela foi escrita tendo como referência a <strong>Lei Geral de Proteção de Dados</strong> (Lei nº 13.709/2018) e as orientações da Autoridade Nacional de Proteção de Dados (ANPD).</p>
<p>Por ser um protótipo, <strong>o projeto não declara conformidade integral com a LGPD</strong>, e o ambiente de demonstração <strong>não deve receber dados pessoais reais</strong>. Todos os dados de demonstração são fictícios.</p>`,
      },
      {
        id: "dados",
        titulo: "Quais dados são tratados",
        html: `<h3>Doadores</h3>
<ul><li>Nome (obrigatório), e-mail (opcional), telefone (opcional) e data de cadastro.</li></ul>
<h3>Doações</h3>
<ul><li>Doador, data da doação, materiais doados, quantidades e uma observação opcional (que não deve conter dados pessoais).</li></ul>
<h3>Voluntários (usuários do sistema)</h3>
<ul><li>Nome, e-mail de acesso, data de criação da conta e o <strong>hash bcrypt</strong> da senha. A senha em si nunca é armazenada.</li></ul>
<p>O sistema <strong>não</strong> coleta CPF, endereço, dados de pagamento, localização, dados sensíveis ou informações de crianças e jovens.</p>`,
      },
      {
        id: "finalidades",
        titulo: "Finalidades",
        html: `<ul>
<li>Identificar quem doou e manter um contato para agradecimentos e futuras campanhas.</li>
<li>Registrar e consultar o histórico de doações e calcular indicadores (totais, categorias, evolução mensal).</li>
<li>Controlar o acesso de voluntários às áreas restritas.</li>
</ul>`,
      },
      {
        id: "armazenamento",
        titulo: "Onde os dados ficam",
        html: `<p>Os dados ficam em um banco <strong>MySQL ou MariaDB</strong> no computador onde o sistema foi instalado. O projeto não envia dados para serviços de terceiros, nuvem, ferramentas de análise ou publicidade.</p>
<p>No navegador, ficam guardados apenas a sessão de acesso e preferências de tela. Os detalhes estão na <a href="#/cookies">política de cookies e armazenamento</a>.</p>`,
      },
      {
        id: "seguranca",
        titulo: "Medidas de segurança implementadas",
        html: `<ul>
<li>Senhas armazenadas apenas como hash <strong>bcrypt</strong>.</li>
<li>Acesso por token <strong>JWT</strong> assinado (algoritmo HS256), com validade de 8 horas, conferido pela API a cada requisição.</li>
<li>Todas as rotas de dados exigem token; sem ele, a API responde 401.</li>
<li>Limite de tentativas de login sem sucesso (5 por e-mail e 50 por computador), com bloqueio de 15 minutos.</li>
<li>Consultas ao banco parametrizadas (proteção contra SQL injection).</li>
<li>Dados exibidos como texto puro na interface e política de segurança de conteúdo (CSP), reduzindo o risco de XSS.</li>
<li>Validação dos dados no navegador e novamente na API.</li>
<li>Cabeçalhos HTTP de proteção e respostas da API sem armazenamento em cache.</li>
<li>Exportação CSV protegida contra injeção de fórmulas em planilhas.</li>
<li>Configurações sigilosas (senha do banco, segredo do JWT) ficam no arquivo <code>.env</code>, que não é publicado no repositório.</li>
</ul>`,
      },
      {
        id: "compartilhamento",
        titulo: "Compartilhamento",
        html: `<p>Os dados <strong>não são compartilhados</strong> com terceiros. A exportação em CSV, disponível na tela de doações, gera um arquivo no computador de quem a solicitou; a guarda desse arquivo passa a ser responsabilidade dessa pessoa.</p>`,
      },
      {
        id: "retencao",
        titulo: "Retenção e exclusão",
        html: `<ul>
<li>Os registros permanecem no banco até serem excluídos por um voluntário.</li>
<li>Doadores <strong>sem doações</strong> podem ser excluídos a qualquer momento pela tela de doadores.</li>
<li>Doadores <strong>com doações</strong> não podem ser excluídos, para preservar o histórico; seus dados de contato podem ser editados ou apagados (e-mail e telefone são opcionais).</li>
<li>Não há exclusão automática por prazo. No ambiente de demonstração, todo o banco pode ser recriado com <code>npm run banco:recriar</code>.</li>
</ul>`,
      },
      {
        id: "direitos",
        titulo: "Direitos dos titulares",
        html: `<p>A LGPD garante aos titulares, entre outros, os direitos de confirmar a existência de tratamento, acessar, corrigir, anonimizar, bloquear ou eliminar dados e obter informações sobre compartilhamento (art. 18).</p>
<p>Neste protótipo, a consulta, a correção e a exclusão de dados de doadores podem ser feitas pelos voluntários na própria interface. Como se trata de um projeto acadêmico, <strong>não há controlador, encarregado (DPO) ou canal oficial de atendimento definidos</strong>. Em uma implantação real, essas funções precisariam ser formalmente estabelecidas pela organização responsável.</p>`,
      },
      {
        id: "limitacoes",
        titulo: "Limitações conhecidas",
        html: `<ul>
<li>O ambiente local funciona sem HTTPS.</li>
<li>O token de acesso fica no <code>localStorage</code> do navegador, o que exige cuidado contra scripts maliciosos (ver política de cookies e armazenamento).</li>
<li>Não há cópias de segurança automáticas nem registro de auditoria de quem alterou cada dado.</li>
</ul>`,
      },
    ],
  },

  cookies: {
    titulo: "Cookies e armazenamento local",
    descricao:
      "O que o sistema guarda no seu navegador, por quê e por quanto tempo. Levantamento feito no código da aplicação.",
    secoes: [
      {
        id: "resumo",
        titulo: "Resumo",
        html: `<ul>
<li><strong>Cookies:</strong> o sistema <strong>não usa cookies</strong>.</li>
<li><strong>Rastreamento:</strong> não há ferramentas de análise, publicidade, redes sociais ou scripts de terceiros.</li>
<li><strong>Armazenamento local:</strong> o navegador guarda apenas a sessão de acesso, o nome exibido no menu e preferências de tela.</li>
</ul>
<p>Como não existem cookies nem tecnologias opcionais de rastreamento, o sistema <strong>não exibe banner de consentimento</strong>: não há nada a aceitar ou recusar.</p>`,
      },
      {
        id: "localstorage",
        titulo: "localStorage (permanece até sair ou limpar)",
        html: `<div class="tabela-rolagem"><table class="tabela">
<thead><tr><th>Chave</th><th>O que guarda</th><th>Tipo</th><th>Quando é apagada</th></tr></thead>
<tbody>
<tr><td><code>caminhos_token</code></td><td>Token de acesso (JWT) da sessão</td><td>Essencial</td><td>Ao sair, quando a sessão expira (8 h) ou quando a API recusa o token</td></tr>
<tr><td><code>caminhos_usuario</code></td><td>Nome do voluntário, exibido no menu</td><td>Essencial</td><td>Junto com o token</td></tr>
<tr><td><code>caminhos_preferencias</code></td><td>Tema (claro, escuro ou automático), menu recolhido e forma de ver as doações</td><td>Preferência</td><td>Em Configurações › Privacidade, ou limpando os dados do navegador</td></tr>
</tbody></table></div>`,
      },
      {
        id: "sessionstorage",
        titulo: "sessionStorage (apenas nesta aba)",
        html: `<div class="tabela-rolagem"><table class="tabela">
<thead><tr><th>Chave</th><th>O que guarda</th><th>Tipo</th><th>Quando é apagada</th></tr></thead>
<tbody>
<tr><td><code>caminhos_destino</code></td><td>A página que você tentou abrir antes de fazer login, para levá-lo de volta a ela</td><td>Essencial</td><td>Logo depois do login, ou ao fechar a aba</td></tr>
</tbody></table></div>`,
      },
      {
        id: "preferencias",
        titulo: "Preferências são opcionais e não identificam você",
        html: `<p>As preferências guardam apenas escolhas de tela, sem nenhum dado pessoal. Se você nunca mudar uma preferência, os valores padrão são usados. Elas podem ser apagadas a qualquer momento em <strong>Configurações › Privacidade</strong>.</p>`,
      },
      {
        id: "riscos",
        titulo: "Sobre o token no localStorage",
        html: `<p>Guardar o token no <code>localStorage</code> é simples e funciona sem servidor adicional, mas um script malicioso executado na página poderia lê-lo. Para reduzir esse risco, o sistema:</p>
<ul>
<li>exibe todos os dados como texto puro (nunca como HTML);</li>
<li>usa uma política de segurança de conteúdo (CSP) que só permite scripts do próprio sistema;</li>
<li>não carrega scripts de terceiros;</li>
<li>limita a validade do token a 8 horas e o apaga ao sair.</li>
</ul>
<p>Em uma implantação real, a alternativa recomendada seria um cookie <code>HttpOnly</code> com HTTPS, que o JavaScript não consegue ler.</p>`,
      },
      {
        id: "controle",
        titulo: "Como controlar",
        html: `<ul>
<li><strong>Sair</strong> apaga o token e o nome guardados.</li>
<li><strong>Configurações › Privacidade › Apagar preferências</strong> restaura o padrão.</li>
<li>Limpar os dados do site nas configurações do navegador remove tudo de uma vez.</li>
</ul>`,
      },
    ],
  },
};
