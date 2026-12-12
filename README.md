# ConectaDoa — Projeto Mãos que Ajudam

Aplicação web acadêmica para cadastro de doadores e gerenciamento de doações. O ConectaDoa é a interface do projeto **Mãos que Ajudam**, desenvolvido no contexto do Projeto Integrador Extensionista II (PIE II), do curso de Análise e Desenvolvimento de Sistemas.

## Funcionalidades do MVP

- Cadastro, consulta, edição e exclusão de doadores.
- Consulta do catálogo de itens, organizado por categoria.
- Registro de uma doação com data, observação e um ou mais itens, cada um com sua quantidade.
- Histórico de doações com identificação do doador, itens e situação.
- Atualização do fluxo da doação: registrada, recebida, distribuída ou cancelada.
- Atualização do estoque e registro de movimentações quando uma doação é recebida ou distribuída.
- API REST para comunicação entre frontend e backend.

O fluxo acadêmico principal é acessado sem autenticação. O repositório também contém módulos administrativos adicionais de estoque e relatórios, protegidos por autenticação, que não fazem parte da navegação principal do MVP.

> **Importante:** a ausência de login no fluxo principal é uma configuração voltada à demonstração acadêmica local. Não disponibilize a aplicação publicamente nem utilize dados pessoais reais sem implementar e avaliar controles adequados de autenticação, autorização e privacidade.

## Tecnologias utilizadas

- **Frontend:** HTML, CSS e JavaScript com módulos ES.
- **Ferramenta de desenvolvimento e build:** Vite+.
- **Backend:** Node.js 22 e Express 5.
- **Banco de dados:** MariaDB 10.11 ou MySQL 8 ou superior.
- **Acesso ao banco:** mysql2/promise.

## Requisitos

- Node.js 22 e npm.
- MariaDB 10.11+ ou MySQL 8+ em execução.
- Git.

## Como instalar e executar

### 1. Clonar o repositório

```bash
git clone https://github.com/empresarioconectado-hub/maos-que-ajudam.git
cd maos-que-ajudam
```

### 2. Instalar as dependências

```bash
npm ci
```

### 3. Criar as tabelas e inserir os dados de demonstração

Execute os comandos abaixo com um usuário do MariaDB/MySQL que tenha permissão para criar o banco e as tabelas:

```bash
mariadb -u root -p < database/schema.sql
mariadb -u root -p < database/seed.sql
```

Os comandos também podem ser executados com `mysql`, caso esse seja o cliente instalado.

O arquivo `schema.sql` cria o banco `maos_que_ajudam` e as tabelas necessárias. O arquivo `seed.sql` insere categorias, itens e um doador fictício para demonstração. A execução dos scripts de estrutura e dados iniciais foi preparada para poder ser repetida sem recriar os registros já existentes.

### 4. Configurar a conexão com o banco

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

Crie um usuário local para a aplicação, se ainda não existir. Exemplo para MariaDB/MySQL:

```sql
CREATE USER IF NOT EXISTS 'maos_app'@'127.0.0.1' IDENTIFIED BY 'defina_uma_senha_local';
GRANT SELECT, INSERT, UPDATE, DELETE ON maos_que_ajudam.* TO 'maos_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Edite o arquivo `.env` com os dados da sua instalação. Exemplo:

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=maos_app
DB_PASSWORD=sua_senha_local
DB_NAME=maos_que_ajudam
PORT=3000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
AUTH_SECRET=
TRUST_PROXY=0
ENABLE_HSTS=0
```

Use no campo `DB_PASSWORD` a mesma senha definida ao criar o usuário do banco. As configurações `AUTH_SECRET`, `TRUST_PROXY` e `ENABLE_HSTS` não são necessárias para executar o fluxo acadêmico principal em ambiente local.

### 5. Iniciar a API

Em um terminal, execute:

```bash
npm run api
```

Por padrão, a API ficará disponível em:

```
http://localhost:3000
```

### 6. Iniciar o frontend

Em outro terminal, na pasta do projeto, execute:

```bash
npm run dev
```

Acesse a URL apresentada pelo Vite+, normalmente:

```
http://localhost:5173
```

A interface verifica a disponibilidade da API e apresenta o estado da conexão.

## Dados de demonstração

Após executar `database/seed.sql`, o banco contém:

- Categorias: Alimento, Higiene e Vestuário.
- Itens de exemplo, como arroz, feijão, sabonete, camiseta e outros.
- Um doador fictício: **Ana Souza** (`ana.souza@exemplo.com`).

Esse doador é apenas um registro de demonstração; não representa uma conta de acesso. O fluxo principal do MVP não possui tela de login.

## Principais endpoints da API

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/health/live` | Verifica se a API está em execução. |
| GET | `/api/health/ready` | Verifica a disponibilidade da API e a conexão com o banco. |
| GET, POST | `/api/doadores` | Lista e cadastra doadores. |
| GET, PUT, DELETE | `/api/doadores/:id` | Consulta, edita e exclui um doador. |
| GET | `/api/itens` | Lista os itens do catálogo e suas categorias. |
| GET, POST | `/api/doacoes` | Lista e registra doações. |
| PATCH | `/api/doacoes/:id/status` | Atualiza a situação de uma doação. |

As rotas de doadores, itens e doações utilizadas pelo MVP são públicas e não exigem token. As rotas de autenticação ficam em `/api/auth`; os módulos administrativos de estoque (`/api/estoque`) e relatórios (`/api/relatorios`) exigem autenticação.

## Testes e verificações

O projeto utiliza o test runner nativo do Node.js e possui verificações automatizadas no GitHub Actions. Para executar os comandos localmente:

```bash
npm test
npx vp check --fix
npx vp check
npx vp build
```

Os testes de integração dependem de um banco MariaDB/MySQL configurado para testes. O workflow de CI prepara esse serviço, executa os scripts de banco, os testes automatizados e os testes de ponta a ponta com Playwright.

## Estrutura básica do banco de dados

As principais entidades do fluxo de doações são:

- `doador`: dados cadastrais dos doadores.
- `categoria`: categorias utilizadas para organizar os itens.
- `item`: itens disponíveis no catálogo.
- `doacao`: registro principal da doação e seu status.
- `doacao_item`: tabela associativa que armazena os itens e as quantidades de cada doação.

O banco também possui estruturas complementares para estoque, movimentações, auditoria, usuários e sessões, utilizadas pelos módulos administrativos e pela evolução do sistema.

## Contexto acadêmico

**Projeto:** Mãos que Ajudam — ConectaDoa  
**Atividade:** Projeto Integrador Extensionista II (PIE II)  
**Curso:** Análise e Desenvolvimento de Sistemas  
**Repositório:** https://github.com/empresarioconectado-hub/maos-que-ajudam
