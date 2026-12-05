// Cria o banco e carrega os dados de demonstração, sem precisar abrir o cliente do MySQL.
// Executa database/schema.sql e depois database/seed.sql com os dados de acesso do .env.
// Uso: npm run banco            (pede confirmação se o banco já existir)
//      npm run banco:recriar    (recria sem perguntar; usado depois dos testes)
import "dotenv/config";
import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import mysql from "mysql2/promise";

const NOME_BANCO = "caminhos_do_saber"; // nome fixo em database/schema.sql
const confirmado = process.argv.includes("--confirmar");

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

// O schema.sql apaga e recria o banco. Se ele já existe, nada é apagado sem confirmação.
async function podeRecriar() {
  const [bancos] = await conexao.query(
    "SELECT SCHEMA_NAME FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?",
    [NOME_BANCO],
  );
  if (bancos.length === 0 || confirmado) return true;
  console.log(`O banco ${NOME_BANCO} já existe. Recriá-lo apaga todos os dados atuais`);
  console.log("e carrega de novo os dados de demonstração.");
  if (!process.stdin.isTTY) {
    console.log("Nada foi alterado. Para recriar sem pergunta, use: npm run banco:recriar");
    return false;
  }
  const leitor = createInterface({ input: process.stdin, output: process.stdout });
  const resposta = await leitor.question('Digite "sim" para recriar: ');
  leitor.close();
  if (resposta.trim().toLowerCase() === "sim") return true;
  console.log("Operação cancelada. Nada foi alterado.");
  return false;
}

try {
  if (process.env.DB_NAME && process.env.DB_NAME !== NOME_BANCO) {
    console.warn(
      `Aviso: o script cria o banco "${NOME_BANCO}"; ajuste DB_NAME no .env para esse nome.`,
    );
  }
  if (!(await podeRecriar())) {
    process.exitCode = 1;
    await conexao.end();
    process.exit();
  }
  for (const arquivo of arquivos) {
    await conexao.query(await readFile(arquivo, "utf8"));
    console.log(`OK  ${arquivo}`);
  }
  const [[contagem]] = await conexao.query(
    "SELECT (SELECT COUNT(*) FROM doador) AS doadores, (SELECT COUNT(*) FROM doacao) AS doacoes FROM DUAL",
  );
  console.log(
    `Banco ${NOME_BANCO} pronto: ${contagem.doadores} doadores e ${contagem.doacoes} doações de demonstração.`,
  );
} catch (erro) {
  console.error(`Erro ao executar o SQL: ${erro.message}`);
  process.exitCode = 1;
} finally {
  await conexao.end();
}
