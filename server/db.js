import mysql from "mysql2/promise";

// Pool: um conjunto de conexões abertas e reaproveitadas a cada consulta.
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  charset: "utf8mb4", // acentos e caracteres especiais preservados
  dateStrings: true, // datas chegam como texto "AAAA-MM-DD", sem conversão de fuso
});

// Modo estrito em toda conexão, qualquer que seja a configuração do servidor.
// Sem ele (configuração comum no XAMPP), o MySQL/MariaDB ajusta valores inválidos
// em silêncio: um número grande demais vira o máximo da coluna, por exemplo.
db.pool.on("connection", (conexao) => {
  conexao.query(
    "SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION'",
  );
});

export default db;
