# ConectaDoa — Projeto Mãos que Ajudam

Aplicação web acadêmica para gestão de doadores e registro de doações. O ConectaDoa é a interface do projeto Mãos que Ajudam, desenvolvido no contexto do Projeto Integrador Extensionista II (PIE II).

## Escopo do MVP

- Cadastro, listagem, edição e exclusão de doadores.
- Consulta do catálogo de itens organizado por categoria.
- Registro de doações com data, observação e múltiplos itens.
- Histórico de doações e acompanhamento de recebimento/distribuição.
- API REST em Express, frontend SPA com Vite+ e persistência MySQL/MariaDB.
- Interface em português brasileiro, responsiva e sem fluxo de login.

> **Atenção:** este modo sem autenticação é destinado à demonstração acadêmica local. Não publique a API aberta na internet nem utilize dados pessoais reais sem controles adicionais de segurança, privacidade e autorização.

## Tecnologias

- Frontend: HTML, CSS e JavaScript ES Modules.
- Build e servidor de desenvolvimento: Vite+.
- Backend: Node.js 22 e Express 5.
- Banco de dados: MariaDB 10.11+ ou MySQL 8+.
- Driver: mysql2/promise.

## Requisitos

- Node.js 22 e npm.
- MariaDB ou MySQL em execução.
- Git.

## Instalação

```bash
git clone https://github.com/empresarioconectado-hub/maos-que-ajudam.git
cd maos-que-ajudam
npm ci
mariadb -u root -p < database/schema.sql
mariadb -u root -p < database/seed.sql
cp .env.example .env
```

Crie um usuário de aplicação no MariaDB/MySQL (ou utilize uma conta local já configurada) e conceda permissões apenas no banco do projeto. Exemplo para uma instalação local, substituindo a senha:

```sql
CREATE USER IF NOT EXISTS 'maos_app'@'127.0.0.1' IDENTIFIED BY 'senha_local_forte';
GRANT SELECT, INSERT, UPDATE, DELETE ON maos_que_ajudam.* TO 'maos_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Edite `.env` com as credenciais locais do banco e use a mesma senha configurada para `maos_app`:


```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=maos_app
DB_PASSWORD=sua_senha_local
DB_NAME=maos_que_ajudam
PORT=3000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
# Opcional: somente para habilitar as rotas administrativas legadas.
# AUTH_SECRET=$(openssl rand -hex 32)
TRUST_PROXY=0
ENABLE_HSTS=0
```

Em um terminal, inicie a API:

```bash
npm run api
```

Em outro terminal, inicie o frontend:

```bash
npm run dev
```

Acesse a URL informada pelo Vite+, normalmente `http://localhost:5173`.

## Endpoints principais

| Método | Endpoint | Finalidade |
|---|---|---|
| GET | `/api/health/ready` | Verificar API e banco |
| GET/POST | `/api/doadores` | Listar e cadastrar doadores |
| GET/PUT/DELETE | `/api/doadores/:id` | Consultar, editar e excluir doador |
| GET | `/api/itens` | Consultar catálogo |
| GET/POST | `/api/doacoes` | Listar e registrar doações |
| PATCH | `/api/doacoes/:id/status` | Atualizar etapa da doação |

As rotas acadêmicas acima não exigem token. As operações de estoque administrativo e as rotas de conta continuam separadas. A auditoria de doações registra o evento com usuário nulo quando a operação é feita pelo fluxo público.

## Verificação

```bash
vp check --fix
vp check
vp build
npm test
```

O projeto também possui testes de integração com banco descartável e workflow de CI no GitHub Actions.

## Modelo de dados

O núcleo acadêmico utiliza as tabelas `doador`, `categoria`, `item`, `doacao` e `doacao_item`. As tabelas adicionais de estoque, movimentação, auditoria, usuários e sessões foram preservadas para compatibilidade com a evolução anterior do repositório.

## Contexto acadêmico

Projeto Integrador Extensionista II — curso de Análise e Desenvolvimento de Sistemas.
