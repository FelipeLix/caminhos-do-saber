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
// Depois de MAX_FALHAS erros para o mesmo e-mail e endereço IP, novas tentativas
// ficam bloqueadas até o fim da janela de tempo. Um login correto zera o contador.
// Simples de propósito: como fica em memória, reiniciar a API também zera os contadores.
const MAX_FALHAS = 5;
const JANELA_MS = 15 * 60 * 1000; // 15 minutos
const tentativas = new Map();

function chave(req) {
  return `${req.ip}|${String(req.body?.email ?? "")
    .trim()
    .toLowerCase()}`;
}

export function loginBloqueado(req) {
  const registro = tentativas.get(chave(req));
  if (!registro) return 0;
  if (Date.now() - registro.inicio > JANELA_MS) {
    tentativas.delete(chave(req));
    return 0;
  }
  if (registro.falhas < MAX_FALHAS) return 0;
  return Math.ceil((registro.inicio + JANELA_MS - Date.now()) / 60000); // minutos restantes
}

export function registrarFalha(req) {
  const k = chave(req);
  const registro = tentativas.get(k);
  if (!registro || Date.now() - registro.inicio > JANELA_MS) {
    tentativas.set(k, { falhas: 1, inicio: Date.now() });
  } else {
    registro.falhas += 1;
  }
}

export function limparFalhas(req) {
  tentativas.delete(chave(req));
}
