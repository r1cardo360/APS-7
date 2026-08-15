# Password Wallet — Definição do Projeto

> Trabalho de Sistemas Distribuídos (APS7). Aplicação de gerenciamento de senhas ("carteira de senhas") com deploy final na AWS.

## 1. Problema e motivação

Usuários e equipes precisam guardar senhas com segurança e recuperá-las com facilidade, tanto individualmente quanto em grupo (ex: uma equipe que compartilha o acesso a um serviço). O objetivo é oferecer uma carteira de senhas online: cada usuário tem um cofre pessoal, e pode compartilhar senhas específicas com grupos dos quais participa.

## 2. Visão funcional (MVP)

- **Primeiro acesso / bootstrap**: ao subir a aplicação pela primeira vez, é criada uma conta de administrador (nome, email, senha).
- **Gestão de usuários**: o admin cria e gerencia usuários.
- **Gestão de grupos**: o admin (ou usuários com permissão) cria grupos e define quem participa.
- **Cofre pessoal**: cada usuário tem um espaço só dele para guardar senhas com segurança (criptografadas).
- **Compartilhamento em grupo**: um usuário pode compartilhar uma senha do seu cofre com um grupo; membros do grupo passam a enxergar essa senha.
- **Consulta**: interface web para consultar rapidamente senhas próprias ou de grupos dos quais o usuário participa.
- **Interface web interativa** em Angular (responsabilidade de outra pessoa da equipe).

Fora do escopo do MVP (mas possíveis extensões futuras): recuperação de senha por e-mail, histórico/versionamento de senhas, políticas de expiração, 2FA.

## 3. Arquitetura distribuída

Dois serviços de backend, **cada um em seu próprio projeto NestJS/repositório**, ambos sob responsabilidade desta pessoa (você), incluindo deploy e pipeline CI/CD:

### 3.1 `auth-service` (este repositório — `password-api`)
Este projeto **é exclusivamente o serviço de autenticação**. Não implementa nenhuma regra de negócio da aplicação (usuários de domínio, grupos, cofre, compartilhamento) — isso fica todo no `vault-service`. Responsabilidades:
- Bootstrap da conta admin no primeiro acesso.
- Cadastro/gestão de credenciais de usuários.
- Login, emissão e validação de tokens (JWT).
- Exposição de um endpoint/contrato para os demais serviços validarem tokens (ex: introspecção ou verificação via chave pública).

### 3.2 `vault-service` (**outro projeto NestJS, a criar separadamente**)
Repositório novo e independente deste. Responsável por todo o restante do domínio de negócio:
- Usuários (perfil), grupos e membros.
- Cofre pessoal de senhas (armazenamento criptografado).
- Compartilhamento de senhas com grupos.
- Consulta agregada (minhas senhas + senhas dos meus grupos).

Comunicação entre os dois serviços via REST (ou gRPC) para validação de token, e o `vault-service` confia no `auth-service` como fonte da verdade de identidade — mas cada um tem seu próprio código, banco de dados e deploy.

### 3.3 Conceitos de Sistemas Distribuídos aplicados
- **Microsserviços**: separação por responsabilidade (identidade vs. domínio de negócio), cada um com seu próprio banco.
- **Cache distribuído**: Redis (ElastiCache) para cache de sessões/tokens validados, evitando round-trip constante ao `auth-service`.
- **Réplicas**: como o free tier só cobre 1 instância de banco gerenciado "de graça", a réplica de leitura é demonstrada com um Postgres secundário (streaming replication) rodando em container na mesma instância EC2 — não é um segundo recurso RDS pago. Fica documentado como a limitação real de custo vs. o que seria em produção (RDS Read Replica).
- **Filas de mensagens**: comunicação assíncrona para eventos de domínio (ex: usuário criado, senha compartilhada, acesso a senha) — desacopla o produtor do consumidor.

### 3.4 Sugestão de terceiro componente (opcional, avaliar depois)
Como vocês já querem demonstrar filas de mensagens, hoje só dois serviços deixam a fila "sem consumidor real". Duas opções leves, sem inflar muito o escopo:
- **API Gateway** na frente dos dois serviços — ponto único de entrada, roteamento e rate limiting. Usar o **AWS API Gateway** gerenciado (free tier: 1M requisições/mês nos primeiros 12 meses) em vez de um Load Balancer (ALB não entra no free tier).
- **`audit-service`** enxuto: consome eventos da fila e grava log de auditoria. Boa opção como **AWS Lambda** (free tier sempre gratuito: 1M invocações/mês) em vez de mais um serviço rodando 24/7 numa instância — não consome as horas gratuitas de EC2.

Ambos ficam como extensão, não bloqueiam o MVP dos dois serviços principais.

## 4. Deploy (AWS Free Tier)

Restrição importante: usar **apenas recursos do AWS Free Tier**, evitando qualquer serviço que gere custo. Isso guia as escolhas de infra (a detalhar na etapa de pipeline):

- **Cômputo**: 1x EC2 `t2.micro`/`t3.micro` (750h/mês grátis nos primeiros 12 meses) rodando `auth-service` e `vault-service` via Docker Compose. Evitar múltiplas instâncias rodando 24/7 simultaneamente — isso estoura as 750h do mês.
- **Banco de dados**: 1x RDS `db.t3.micro` (Single-AZ, 750h/mês, 20GB) grátis nos primeiros 12 meses — usado como banco principal do `vault-service`. Uma segunda instância RDS (ex: read replica gerenciada) **não é gratuita** — ver nota em 3.3.
- **Cache**: ElastiCache `cache.t2.micro`/`t3.micro` (750h/mês grátis nos primeiros 12 meses) para o Redis.
- **Fila de mensagens**: **SQS**, sempre gratuito até 1M requisições/mês (não expira em 12 meses) — melhor opção de free tier do que subir um broker próprio (RabbitMQ) numa instância.
- **Gateway**: AWS API Gateway (free tier 12 meses) em vez de Application Load Balancer (ALB é cobrado por hora, não é free tier).
- **Processamento assíncrono opcional** (`audit-service`): AWS Lambda, free tier permanente.
- **Evitar**: NAT Gateway (cobrado por hora — usar subnet pública), ALB/NLB, Multi-AZ, instâncias fora da família `t2/t3.micro`.

CI/CD: pipeline de build + deploy a definir (ex: GitHub Actions fazendo build da imagem Docker e deploy na instância EC2 ou via ECR).

## 5. Responsabilidades da equipe

- **Você**: backend (`auth-service` + `vault-service`), infraestrutura, deploy e pipeline CI/CD.
- **Outra pessoa**: frontend em Angular, consumindo as APIs dos dois serviços (idealmente via um único ponto de entrada/gateway).
