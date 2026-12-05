// Medidas de segurança da API que não dependem de bibliotecas externas.

// Cabeçalhos HTTP de proteção aplicados a todas as respostas da API
export function cabecalhosSeguranca(req, res, next) {
  res.set({
    "X-Content-Type-Options": "nosniff", // o navegador não "adivinha" o tipo do conteúdo
    "X-Frame-Options": "DENY", // a API não pode ser carregada dentro de um iframe
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store", // respostas com dados pessoais não ficam em cache
  });
  next();
}

// Limite de tentativas de login com erro, guardado em memória.
// 1) Por e-mail + IP: depois de 5 erros, aquele e-mail fica bloqueado para aquele IP por 15 minutos.
//    Como a chave inclui o IP, alguém em outro computador não consegue bloquear a conta de outra pessoa.
// 2) Por IP: depois de 50 erros (com quaisquer e-mails), o IP fica bloqueado pelo mesmo período.
//    Isso impede testar muitas contas diferentes a partir do mesmo computador.
// Um login correto zera os contadores daquele e-mail e daquele IP.
// Reiniciar a API também zera todos os contadores (ficam só na memória).
const MAX_FALHAS = 5;
const MAX_FALHAS_IP = 50;
const JANELA_MS = 15 * 60 * 1000; // 15 minutos
const tentativas = new Map();

const chaveEmail = (req) =>
  `${req.ip}|${String(req.body?.email ?? "")
    .trim()
    .toLowerCase()}`;
const chaveIp = (req) => `${req.ip}|*`;

function registroAtivo(chave, agora) {
  const registro = tentativas.get(chave);
  if (registro && agora - registro.inicio > JANELA_MS) {
    tentativas.delete(chave);
    return null;
  }
  return registro ?? null;
}

// Remove contadores vencidos para a memória não crescer sem limite
function limparVencidos(agora) {
  for (const [chave, registro] of tentativas) {
    if (agora - registro.inicio > JANELA_MS) tentativas.delete(chave);
  }
}

// Devolve os minutos de bloqueio restantes (0 = liberado)
export function loginBloqueado(req, agora = Date.now()) {
  let fim = 0;
  const porEmail = registroAtivo(chaveEmail(req), agora);
  if (porEmail && porEmail.falhas >= MAX_FALHAS) fim = porEmail.inicio + JANELA_MS;
  const porIp = registroAtivo(chaveIp(req), agora);
  if (porIp && porIp.falhas >= MAX_FALHAS_IP) fim = Math.max(fim, porIp.inicio + JANELA_MS);
  return fim ? Math.max(1, Math.ceil((fim - agora) / 60000)) : 0;
}

export function registrarFalha(req, agora = Date.now()) {
  if (tentativas.size > 1000) limparVencidos(agora);
  for (const chave of [chaveEmail(req), chaveIp(req)]) {
    const registro = registroAtivo(chave, agora);
    if (registro) registro.falhas += 1;
    else tentativas.set(chave, { falhas: 1, inicio: agora });
  }
}

export function limparFalhas(req) {
  tentativas.delete(chaveEmail(req));
  tentativas.delete(chaveIp(req));
}

// Usado pelos testes automatizados
export function reiniciarTentativas() {
  tentativas.clear();
}
