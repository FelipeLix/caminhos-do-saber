-- Instituto Caminhos do Saber · schema.sql
-- Cria o banco do zero. Atenção: apaga os dados que já existirem.
-- Rode este arquivo antes do seed.sql.
SET NAMES utf8mb4;

DROP DATABASE IF EXISTS caminhos_do_saber;
CREATE DATABASE caminhos_do_saber CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE caminhos_do_saber;

-- Voluntários que entram no sistema. Guarda só o hash bcrypt da senha.
CREATE TABLE usuario (
  id_usuario  INT AUTO_INCREMENT PRIMARY KEY,
  nome        VARCHAR(100) NOT NULL,
  email       VARCHAR(100) NOT NULL UNIQUE,
  senha_hash  CHAR(60) NOT NULL,
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Pessoas e empresas que doam materiais educativos ao Instituto
CREATE TABLE doador (
  id_doador     INT AUTO_INCREMENT PRIMARY KEY,
  nome          VARCHAR(150) NOT NULL,
  email         VARCHAR(100) UNIQUE,
  telefone      VARCHAR(20),
  data_cadastro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Agrupa os itens do catálogo (material escolar, livros, tecnologia...)
CREATE TABLE categoria (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,
  nome         VARCHAR(60) NOT NULL UNIQUE
);

-- Catálogo de materiais que o Instituto aceita como doação
CREATE TABLE item (
  id_item      INT AUTO_INCREMENT PRIMARY KEY,
  id_categoria INT NOT NULL,
  nome         VARCHAR(150) NOT NULL,
  unidade      VARCHAR(20) NOT NULL DEFAULT 'unidade',
  FOREIGN KEY (id_categoria) REFERENCES categoria (id_categoria)
);

-- Cada doação recebida: quem doou, quando e uma observação opcional
CREATE TABLE doacao (
  id_doacao   INT AUTO_INCREMENT PRIMARY KEY,
  id_doador   INT NOT NULL,
  data_doacao DATE NOT NULL,
  observacao  VARCHAR(255),
  criado_em   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (id_doador) REFERENCES doador (id_doador)
);

-- Itens de cada doação (relacionamento N:N entre doacao e item)
CREATE TABLE doacao_item (
  id_doacao  INT NOT NULL,
  id_item    INT NOT NULL,
  quantidade INT NOT NULL CHECK (quantidade > 0),
  PRIMARY KEY (id_doacao, id_item),
  FOREIGN KEY (id_doacao) REFERENCES doacao (id_doacao) ON DELETE CASCADE,
  FOREIGN KEY (id_item) REFERENCES item (id_item)
);
