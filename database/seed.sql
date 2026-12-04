-- Instituto Caminhos do Saber · seed.sql
-- Dados fictícios de demonstração. Rode depois do schema.sql.
SET NAMES utf8mb4;
USE caminhos_do_saber;

-- Usuário de demonstração
-- e-mail: voluntario@caminhosdosaber.org   senha: caminhos123
-- O banco guarda só o hash bcrypt da senha, nunca a senha.
-- Para trocar a senha: node server/gerar-hash.js NOVA_SENHA e substitua o hash abaixo.
INSERT INTO usuario (nome, email, senha_hash) VALUES
  ('Voluntário Demo', 'voluntario@caminhosdosaber.org',
   '$2b$10$7o6ULL3/KLkd3jAXCHWh3OnsHDQzcgbs2bXSe9tCUXSyN8TX9D/IS');

INSERT INTO categoria (nome) VALUES
  ('Material escolar'), ('Livros'), ('Tecnologia'), ('Arte e esporte');

INSERT INTO item (id_categoria, nome, unidade) VALUES
  (1, 'Caderno 96 folhas', 'unidade'),
  (1, 'Lápis grafite', 'caixa'),
  (1, 'Kit de canetas coloridas', 'kit'),
  (1, 'Mochila escolar', 'unidade'),
  (2, 'Livro de literatura infantojuvenil', 'exemplar'),
  (2, 'Dicionário de língua portuguesa', 'exemplar'),
  (2, 'Livro paradidático de ciências', 'exemplar'),
  (3, 'Notebook usado em bom estado', 'unidade'),
  (3, 'Tablet educacional', 'unidade'),
  (3, 'Calculadora científica', 'unidade'),
  (4, 'Kit de pintura', 'kit'),
  (4, 'Bola de futebol', 'unidade');

INSERT INTO doador (nome, email, telefone) VALUES
  ('Mariana Alves', 'mariana.alves@exemplo.com', '(11) 98765-4321'),
  ('Papelaria Estrela do Saber', 'contato@estreladosaber.exemplo.com', '(11) 3456-7890'),
  ('Ricardo Nogueira', 'ricardo.nogueira@exemplo.com', NULL),
  ('Editora Horizonte', 'doacoes@horizonte.exemplo.com', '(11) 3222-1100'),
  ('TechBem Soluções', 'social@techbem.exemplo.com', '(11) 4002-8922'),
  ('Juliana Pereira', NULL, '(11) 91234-5678');

INSERT INTO doacao (id_doador, data_doacao, observacao) VALUES
  (2, '2026-09-15', 'Campanha de volta às aulas do 2º semestre'),
  (1, '2026-10-03', 'Entregue na sede'),
  (4, '2026-10-20', 'Acervo para a sala de leitura'),
  (5, '2026-11-08', 'Equipamentos revisados pela empresa'),
  (6, '2026-11-25', NULL);

INSERT INTO doacao_item (id_doacao, id_item, quantidade) VALUES
  (1, 1, 120), (1, 2, 30), (1, 3, 40),
  (2, 4, 10), (2, 1, 20),
  (3, 5, 60), (3, 6, 15), (3, 7, 25),
  (4, 8, 5), (4, 9, 8), (4, 10, 12),
  (5, 11, 6), (5, 12, 4);
