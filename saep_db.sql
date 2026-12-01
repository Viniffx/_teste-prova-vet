-- Clínica Veterinária - SAEP
CREATE DATABASE IF NOT EXISTS saep_db;
USE saep_db;

CREATE TABLE usuario (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL
);

CREATE TABLE tutor (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  cpf VARCHAR(512) NOT NULL UNIQUE,
  telefone VARCHAR(20),
  email VARCHAR(120)
);

CREATE TABLE pet (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nome VARCHAR(100) NOT NULL,
  especie VARCHAR(50) NOT NULL,
  raca VARCHAR(80),
  idade INT,
  tutor_id INT NOT NULL,
  FOREIGN KEY (tutor_id) REFERENCES tutor(id)
);

CREATE TABLE agendamento (
  id INT PRIMARY KEY AUTO_INCREMENT,
  pet_id INT NOT NULL,
  tutor_id INT NOT NULL,
  data DATE NOT NULL,
  hora TIME NOT NULL,
  tipo VARCHAR(80) NOT NULL,
  status VARCHAR(30) NOT NULL,
  FOREIGN KEY (pet_id) REFERENCES pet(id),
  FOREIGN KEY (tutor_id) REFERENCES tutor(id)
);

INSERT INTO usuario (nome, email, senha) VALUES
('Ana Silva', 'ana@clinica.com', '123456'),
('Carlos Souza', 'carlos@clinica.com', '123456'),
('Marina Lima', 'marina@clinica.com', '123456');

-- CPF armazenado cifrado em aplicação (AES-256-GCM)
INSERT INTO tutor (nome, cpf, telefone, email) VALUES
('João Pereira', 'enc:gcm:12345678901', '(11) 98888-1001', 'joao@email.com'),
('Maria Oliveira', 'enc:gcm:98765432100', '(11) 98888-1002', 'maria@email.com'),
('Pedro Santos', 'enc:gcm:45678912322', '(11) 98888-1003', 'pedro@email.com');

INSERT INTO pet (nome, especie, raca, idade, tutor_id) VALUES
('Thor', 'Cão', 'Golden Retriever', 5, 1),
('Luna', 'Gato', 'Siamês', 3, 2),
('Mel', 'Cão', 'Poodle', 7, 3);

INSERT INTO agendamento (pet_id, tutor_id, data, hora, tipo, status) VALUES
(1, 1, '2026-12-03', '09:00', 'Consulta', 'Agendado'),
(2, 2, '2026-12-03', '10:30', 'Vacinação', 'Agendado'),
(3, 3, '2026-12-05', '14:00', 'Retorno', 'Confirmado');
