import "dotenv/config";
import express from "express";
import db from "./db.js";
import auth, { autenticar } from "./auth.js";
import doadores from "./routes/doadores.js";
import itens from "./routes/itens.js";
import doacoes from "./routes/doacoes.js";
import { cabecalhosSeguranca } from "./seguranca.js";

if (!process.env.JWT_SECRET) {
  console.error("Defina JWT_SECRET no arquivo .env (veja o .env.example)");
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.warn("Aviso: use um JWT_SECRET com pelo menos 32 caracteres aleatórios.");
}

const app = express();
app.disable("x-powered-by"); // não anuncia que a API usa Express
app.use(cabecalhosSeguranca);
app.use(express.json({ limit: "20kb" }));
// Sem CORS: o frontend chama a API pelo proxy do Vite (mesma origem).

// Rotas públicas
app.get("/api/health", async (req, res) => {
  try {
    await db.execute("SELECT 1");
    res.json({ status: "ok", banco: "ok", timestamp: new Date().toISOString() });
  } catch {
    // A API responde, mas sem banco não consegue atender: 503 (serviço indisponível)
    res
      .status(503)
      .json({ status: "indisponivel", banco: "sem conexão", timestamp: new Date().toISOString() });
  }
});
app.use("/api/auth", auth);

// Daqui para baixo, toda rota exige token
app.use("/api", autenticar);
app.use("/api/doadores", doadores);
app.use("/api/itens", itens);
app.use("/api/doacoes", doacoes);

// Rota inexistente dentro de /api
app.use("/api", (req, res) => {
  res.status(404).json({ erro: "Rota não encontrada" });
});

// Falhas de conexão com o MySQL (servidor parado, conexão perdida, banco inexistente)
const ERROS_CONEXAO_BANCO = new Set([
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
  "PROTOCOL_CONNECTION_LOST",
  "ER_BAD_DB_ERROR",
  "ER_ACCESS_DENIED_ERROR",
]);

// Tratamento final de erros: qualquer erro não tratado nas rotas chega aqui.
// O log registra só método, rota e mensagem técnica; nunca o corpo da requisição.
app.use((erro, req, res, _next) => {
  if (erro.type === "entity.parse.failed") {
    return res.status(400).json({ erro: "JSON inválido no corpo da requisição" });
  }
  if (erro.type === "entity.too.large") {
    return res.status(413).json({ erro: "Requisição grande demais" });
  }
  console.error(`[erro] ${req.method} ${req.originalUrl}: ${erro.code ?? ""} ${erro.message}`);
  if (ERROS_CONEXAO_BANCO.has(erro.code)) {
    return res
      .status(503)
      .json({ erro: "Banco de dados indisponível. Verifique se o MySQL está em execução." });
  }
  res.status(500).json({ erro: "Erro interno do servidor" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`API do Instituto Caminhos do Saber rodando em http://localhost:${PORT}`);
});
