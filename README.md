# Password Wallet — Auth Service

## Sobre o projeto

Projeto acadêmico da disciplina de Sistemas Distribuídos, do 7º semestre de Ciência da Computação. O objetivo é aprender e aplicar, na prática, conceitos de sistemas distribuídos (microsserviços, cache distribuído, filas de mensagens) construindo uma aplicação real de gerenciamento de senhas ("carteira de senhas"), com deploy na AWS.

**Stack:**
- **Backend**: NestJS (TypeScript)
- **Frontend**: Angular
- **Cache**: Redis
- **Banco de dados**: PostgreSQL 17
- **Deploy**: AWS (free tier) — frontend hospedado como site estático no S3, backend em EC2, banco em RDS

A visão completa do projeto (contexto, arquitetura distribuída, decisões de infraestrutura) está em [CONCEPT.md](./CONCEPT.md).

Este README descreve um serviço específico da aplicação — a mesma seção "Sobre o projeto" se repete em todos os serviços; a seção abaixo é exclusiva deste repositório.

## Este serviço: Auth Service

Este é o **único** serviço responsável por autenticação e identidade na aplicação. Os demais serviços não implementam login/autenticação própria — eles confiam neste serviço como fonte da verdade.

Responsabilidades:
- Bootstrap da conta de administrador no primeiro acesso (nome, email, senha).
- Cadastro e gestão de credenciais de usuários.
- Login e emissão de tokens (JWT).
- Validação/introspecção de tokens, usada pelos demais serviços para autenticar requisições.

## Rodando o projeto

```bash
$ npm install
```

```bash
# desenvolvimento
$ npm run start

# watch mode
$ npm run start:dev

# produção
$ npm run start:prod
```

## Testes

```bash
# testes unitários
$ npm run test

# testes e2e
$ npm run test:e2e

# cobertura
$ npm run test:cov
```
