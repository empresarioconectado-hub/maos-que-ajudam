# Relatório Final do PIE II

## 1. Identificação

| Campo | Informação |
|---|---|
| Seu Nome Completo | Fernando Silva Peixoto de Carvalho |
| ONG/Empresa | Mãos que Ajudam (projeto acadêmico) |
| Link do repositório | https://github.com/empresarioconectado-hub/maos-que-ajudam |

## 2. Como rodar o projeto

**Requisitos:** Git, Node.js 22, npm e MariaDB 10.11+ ou MySQL 8+ em execução.

Execute os comandos na ordem:

```bash
git clone https://github.com/empresarioconectado-hub/maos-que-ajudam.git
cd maos-que-ajudam
npm ci
mariadb -u root -p < database/schema.sql
mariadb -u root -p < database/seed.sql
cp .env.example .env
```

Configure no arquivo `.env` as credenciais do banco de dados local. Exemplo:

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=maos_app
DB_PASSWORD=sua_senha_local
DB_NAME=maos_que_ajudam
PORT=3000
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
TRUST_PROXY=0
ENABLE_HSTS=0
```

Se ainda não existir um usuário para a aplicação no banco, crie-o no MariaDB/MySQL, substituindo a senha:

```sql
CREATE USER IF NOT EXISTS 'maos_app'@'127.0.0.1' IDENTIFIED BY 'senha_local_forte';
GRANT SELECT, INSERT, UPDATE, DELETE ON maos_que_ajudam.* TO 'maos_app'@'127.0.0.1';
FLUSH PRIVILEGES;
```

Em um primeiro terminal, inicie a API:

```bash
npm run api
```

Em um segundo terminal, inicie a interface:

```bash
npm run dev
```

Abra no navegador: http://localhost:5173

**Usuário de demonstração:** não há usuário e senha para o fluxo acadêmico principal, pois o cadastro de doadores, o registro de doações e o histórico são acessados sem login. O comando `database/seed.sql` inclui dados fictícios iniciais para demonstração, como a doadora Ana Souza e itens do catálogo.

## 3. O que funciona e o que ficou pendente

### Funciona

- Cadastro, consulta, edição e exclusão de doadores.
- Consulta do catálogo de itens organizado por categoria.
- Registro de doações com data, observação e múltiplos itens.
- Histórico de doações e atualização de status para recebida, distribuída ou cancelada.
- Integração das etapas de recebimento e distribuição com as movimentações do estoque.
- API com validações, tratamento de erros e testes automatizados.

### Pendente / melhorias prioritárias

- Integrar à interface principal as telas de gestão administrativa de estoque e relatórios, cujas rotas de API protegidas já existem.
- Implementar autenticação e controles adicionais de acesso no fluxo principal antes de qualquer implantação pública com dados pessoais reais.
- Ampliar os testes de usabilidade e os ajustes de responsividade em diferentes tamanhos de tela.
