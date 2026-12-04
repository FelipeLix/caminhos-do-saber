// Cria o banco e carrega os dados de demonstração, sem precisar abrir o cliente do MySQL.
// Executa database/schema.sql e depois database/seed.sql com os dados de acesso do .env.
// Uso: npm run banco
import "dotenv/config";
import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const arquivos = ["database/schema.sql", "database/seed.sql"];

let conexao;
try {
  conexao = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true, // permite rodar o arquivo .sql inteiro de uma vez
  });
} catch (erro) {
  console.error(`Não foi possível conectar ao MySQL: ${erro.message}`);
  console.error(
    "Confira se o MySQL/MariaDB está ligado e se DB_USER e DB_PASSWORD no .env estão certos.",
  );
  process.exit(1);
}

try {
  for (const arquivo of arquivos) {
    await conexao.query(await readFile(arquivo, "utf8"));
    console.log(`OK  ${arquivo}`);
  }
  const [[contagem]] = await conexao.query(
    "SELECT (SELECT COUNT(*) FROM doador) AS doadores, (SELECT COUNT(*) FROM doacao) AS doacoes FROM DUAL",
  );
  console.log(
    `Banco ${process.env.DB_NAME || "caminhos_do_saber"} pronto: ${contagem.doadores} doadores e ${contagem.doacoes} doações de demonstração.`,
  );
} catch (erro) {
  console.error(`Erro ao executar o SQL: ${erro.message}`);
  process.exitCode = 1;
} finally {
  await conexao.end();
}
