# ClínicaVet

Sistema web para gerenciamento de tutores, pets e agendamentos de uma clínica veterinária.

## Funcionalidades

- Login com validação de usuário e senha.
- Sessão com expiração após 30 minutos de atividade.
- Tela principal com nome do usuário, acesso aos módulos e opção de sair.
- Cadastro, busca e edição de tutores.
- Cadastro e edição de pets associados a tutores.
- Cadastro e edição de agendamentos.
- Listagem de agendamentos ordenada por data e horário.
- Proteção dos CPF dos tutores por criptografia AES-256-GCM.

## Estrutura do projeto

```text
SAEP-Veterinaria/
├── sistema/
│   ├── public/
│   │   ├── index.html
│   │   └── app.js
│   ├── server.js
│   ├── dados.json
│   └── package.json
├── saep_db.sql
├── documentacao.pdf
├── der.png
└── README.md
```

## Tecnologias

- HTML, CSS e JavaScript no navegador.
- Node.js no servidor, sem pacotes externos.
- Arquivo JSON como armazenamento local da demonstração.
- MySQL/MariaDB para o script de banco de dados fornecido.

## Como executar

1. Instale o Node.js.
2. Abra o terminal no diretório `sistema`.
3. Execute:

```bash
node server.js
```

4. Acesse:

```text
http://localhost:3000
```

## Usuário de demonstração

- **E-mail:** `ana@clinica.com`
- **Senha:** `123456`

## Banco de dados

O arquivo `saep_db.sql` contém:

- Criação do banco `saep_db`.
- Tabelas de usuário, tutor, pet e agendamento.
- Chaves primárias e estrangeiras.
- Pelo menos três registros em todas as tabelas.

Os CPF são armazenados de forma cifrada pela aplicação. Para uso real, mantenha a chave criptográfica em uma variável de ambiente segura e não a inclua no código ou em arquivos versionados.

Exemplo no Windows:

```powershell
$env:CPF_KEY="substitua-por-uma-chave-secreta-forte"
node server.js
```

## Entregas

- `documentacao.pdf`: documentação técnica e funcional.
- `der.png`: diagrama entidade-relacionamento.
- `saep_db.sql`: criação e população do banco.
- `sistema/`: código-fonte da aplicação.
