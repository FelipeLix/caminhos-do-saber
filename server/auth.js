import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "./db.js";
import { validarLogin } from "./validacao.js";
import { limparFalhas, loginBloqueado, registrarFalha } from "./seguranca.js";

const router = Router();
const ALGORITMO = "HS256";

// POST /api/auth/login: confere e-mail e senha e devolve um token
router.post("/login", async (req, res) => {
  const erro = validarLogin(req.body);
  if (erro) return res.status(400).json({ erro });

  const minutos = loginBloqueado(req);
  if (minutos > 0) {
    return res.status(429).json({
      erro: `Muitas tentativas sem sucesso. Tente novamente em ${minutos} minuto${minutos > 1 ? "s" : ""}.`,
    });
  }

  const [linhas] = await db.execute(
    "SELECT id_usuario, nome, email, senha_hash FROM usuario WHERE email = ?",
    [String(req.body.email).trim()],
  );
  const usuario = linhas[0];
  const senhaConfere =
    usuario && (await bcrypt.compare(String(req.body.senha), usuario.senha_hash));
  // Mesma mensagem para e-mail inexistente e senha errada: não revela quem está cadastrado
  if (!senhaConfere) {
    registrarFalha(req);
    return res.status(401).json({ erro: "E-mail ou senha inválidos" });
  }

  limparFalhas(req);
  const token = jwt.sign({ id: usuario.id_usuario, nome: usuario.nome }, process.env.JWT_SECRET, {
    algorithm: ALGORITMO,
    expiresIn: process.env.JWT_EXPIRES_IN || "8h",
  });
  res.json({ token, usuario: { nome: usuario.nome, email: usuario.email } });
});

// Middleware: só deixa passar quem envia um token válido
export function autenticar(req, res, next) {
  const [tipo, token] = (req.headers.authorization || "").split(" ");
  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ erro: "Token ausente" });
  }
  try {
    // Aceita apenas o algoritmo usado na assinatura (evita tokens com algoritmo trocado)
    req.usuario = jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITMO] });
    next();
  } catch {
    res.status(401).json({ erro: "Token inválido ou expirado" });
  }
}

// GET /api/auth/perfil: dados do voluntário dono do token (rota protegida)
router.get("/perfil", autenticar, async (req, res) => {
  const [linhas] = await db.execute(
    "SELECT nome, email, criado_em FROM usuario WHERE id_usuario = ?",
    [req.usuario.id],
  );
  if (linhas.length === 0) return res.status(404).json({ erro: "Usuário não encontrado" });
  res.json({
    ...linhas[0],
    sessao: {
      emitida_em: new Date(req.usuario.iat * 1000).toISOString(),
      expira_em: new Date(req.usuario.exp * 1000).toISOString(),
    },
  });
});

export default router;
