# Domínio — Auth Service

> Modelo de domínio (DDD) deste serviço. Escopo: identidade e autenticação, apenas. Regras de negócio da aplicação (grupos, cofre, compartilhamento de senhas) pertencem ao `vault-service`.

## Bounded Context: Identity & Access

### Aggregate Root: `Account`

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | UUID | Identificador único da conta |
| `name` | string | Nome do titular |
| `email` | `Email` (VO) | Único no sistema |
| `passwordHash` | `PasswordHash` (VO) | Hash da senha (bcrypt/argon2), nunca texto puro |
| `role` | `Role` (enum) | `ADMIN` \| `USER` |
| `status` | enum | `ACTIVE` \| `DISABLED` |
| `createdAt` | Date | Data de criação |

### Value Objects
- **`Email`** — valida formato, garante unicidade a nível de domínio.
- **`PasswordHash`** — encapsula o algoritmo de hash; a entidade nunca guarda ou expõe senha em texto puro.
- **`Role`** — `ADMIN` | `USER`.

### Invariantes
- Email único em todo o sistema.
- A primeira conta do sistema (bootstrap) é sempre `ADMIN`, criada apenas quando não existe nenhuma conta.
- Após o bootstrap, apenas contas `ADMIN` podem criar novas contas — de qualquer role (`ADMIN` ou `USER`).
- Política mínima de senha (tamanho/complexidade) validada na criação/alteração.

### Casos de uso (application layer)
- `BootstrapAdminAccount` — cria a primeira conta ADMIN; falha se já existir qualquer conta.
- `CreateAccount` — admin cria uma conta (ADMIN ou USER).
- `Authenticate` — valida credenciais (email + senha) e emite tokens.
- `RefreshToken` — troca um refresh token válido por um novo par de tokens.
- `ValidateToken` — introspecção; usado pelo `vault-service` para validar tokens recebidos.
- `Logout` / `RevokeToken` — invalida o refresh token no Redis.
- `ChangePassword`.
- `DisableAccount` (admin desativa uma conta).

## Sessão e tokens

- **Access token**: JWT de curta duração (5–15 min), assinado, stateless — não é persistido. Os demais serviços validam via endpoint de introspecção deste serviço (ou verificação local da assinatura, se compartilharem a chave pública).
- **Refresh token**: persistido no **Redis**, com TTL igual ao tempo de expiração do token. Permite revogação real (logout) e reforça o uso de cache distribuído já previsto no [CONCEPT.md](./CONCEPT.md). Chave sugerida: `refresh_token:{accountId}:{tokenId}`.

## Evento de domínio publicado (SQS)

- **`AccountCreated`** `{ accountId, name, email, role, createdAt }` — publicado sempre que uma conta é criada (bootstrap ou via admin). Consumido pelo `vault-service` para provisionar o perfil e o cofre pessoal do usuário automaticamente, sem acoplamento direto entre os serviços.

## Fora do escopo deste serviço
- Perfil de usuário além de nome/email.
- Grupos, cofre de senhas, compartilhamento — tudo isso é do `vault-service`, que apenas consome `AccountCreated` e referencia `accountId`.
