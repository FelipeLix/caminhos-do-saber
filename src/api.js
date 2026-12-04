// Todas as chamadas à API passam por aqui. As telas nunca usam fetch diretamente.
// Também controla a sessão: guarda o token, sabe quando ele expira e encerra a sessão.
const CHAVE_TOKEN = "caminhos_token";
const CHAVE_NOME = "caminhos_usuario";

let aoExpirarSessao = () => {};
let temporizadorSessao;

export function quandoSessaoExpirar(funcao) {
  aoExpirarSessao = funcao;
}

export function lerToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

export function lerNomeUsuario() {
  return localStorage.getItem(CHAVE_NOME) ?? "Voluntário";
}

// Lê a parte pública do JWT (emissão e validade). Não verifica a assinatura:
// quem garante a validade é a API, que confere a assinatura a cada requisição.
export function dadosSessao() {
  const token = lerToken();
  if (!token) return null;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const dados = JSON.parse(atob(base64));
    return { emitidaEm: new Date(dados.iat * 1000), expiraEm: new Date(dados.exp * 1000) };
  } catch {
    return null;
  }
}

export function sessaoValida() {
  const sessao = dadosSessao();
  return Boolean(sessao && sessao.expiraEm > new Date());
}

export function sair() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_NOME);
  clearTimeout(temporizadorSessao);
}

// Agenda o fim da sessão para o momento exato em que o token expira
export function vigiarSessao() {
  clearTimeout(temporizadorSessao);
  const sessao = dadosSessao();
  if (!sessao) return;
  const restante = sessao.expiraEm - Date.now();
  if (restante <= 0) {
    sair();
    aoExpirarSessao();
    return;
  }
  // setTimeout aceita no máximo ~24 dias; o token dura 8 horas
  temporizadorSessao = setTimeout(
    () => {
      sair();
      aoExpirarSessao();
    },
    Math.min(restante, 2 ** 31 - 1),
  );
}

async function requisicao(metodo, caminho, corpo) {
  const opcoes = { method: metodo, headers: {} };
  if (corpo !== undefined) {
    opcoes.headers["Content-Type"] = "application/json";
    opcoes.body = JSON.stringify(corpo);
  }
  const token = lerToken();
  if (token) opcoes.headers.Authorization = `Bearer ${token}`;

  let resposta;
  try {
    resposta = await fetch(`/api${caminho}`, opcoes);
  } catch {
    throw new Error("Sem conexão com o servidor. Verifique se o sistema está em execução.");
  }

  if (resposta.status === 204) return null; // excluído: resposta sem corpo

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    // Token expirado ou inválido em uma rota protegida: encerra a sessão
    if (resposta.status === 401 && token && caminho !== "/auth/login") {
      sair();
      aoExpirarSessao();
    }
    const erro = new Error(
      dados?.erro ??
        `O servidor não respondeu como esperado (erro ${resposta.status}). A API está rodando?`,
    );
    erro.status = resposta.status;
    throw erro;
  }
  return dados;
}

// Autenticação
export async function entrar(email, senha) {
  const dados = await requisicao("POST", "/auth/login", { email, senha });
  localStorage.setItem(CHAVE_TOKEN, dados.token);
  localStorage.setItem(CHAVE_NOME, dados.usuario.nome);
  vigiarSessao();
  return dados.usuario;
}
export const buscarPerfil = () => requisicao("GET", "/auth/perfil");

// Doadores
export const listarDoadores = () => requisicao("GET", "/doadores");
export const criarDoador = (doador) => requisicao("POST", "/doadores", doador);
export const atualizarDoador = (id, doador) => requisicao("PUT", `/doadores/${id}`, doador);
export const excluirDoador = (id) => requisicao("DELETE", `/doadores/${id}`);

// Catálogo de materiais e doações
export const listarItens = () => requisicao("GET", "/itens");
export const listarDoacoes = () => requisicao("GET", "/doacoes");
export const registrarDoacao = (doacao) => requisicao("POST", "/doacoes", doacao);

// Saúde da API e do banco (pública). Responde 500 com { banco: "sem conexão" } se o banco cair.
export async function verificarSaude() {
  const resposta = await fetch("/api/health");
  const dados = await resposta.json().catch(() => null);
  if (!dados) throw new Error("fora do ar");
  return dados;
}
