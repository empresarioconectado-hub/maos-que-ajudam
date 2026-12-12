# Arquitetura da aplicação

## Visão geral

ConectaDoa é a interface acadêmica do projeto Mãos que Ajudam. A aplicação é composta por frontend JavaScript modular, API REST Express e persistência MariaDB/MySQL.

```text
Navegador → Vite / SPA → API Express → Pool mysql2 → MariaDB
                    ├── Doadores (CRUD público)
                    ├── Catálogo de itens (consulta pública)
                    └── Doações (registro e ciclo de status público)
```

## Frontend

- `src/ui.js`: criação segura de elementos DOM com `textContent`, campos, botões, mensagens e formatação.
- `src/api.js`: único módulo responsável pelas chamadas HTTP, tratamento de erros, resposta 204 e falhas de rede.
- `src/main.js`: shell, roteamento SPA por hash e verificação de saúde da API.
- `src/pages/doadores.js`: CRUD de doadores, validação nativa, confirmação e tratamento de conflito HTTP 409.
- `src/pages/doacoes.js`: registro de doação com seleção por categoria, múltiplos itens e histórico.

Os dados recebidos da API são inseridos no DOM como texto, sem interpolação de conteúdo de usuário em `innerHTML`.

## API e modo sem login

As rotas `/api/doadores`, `/api/itens` e `/api/doacoes` são públicas para cumprir o escopo do MVP acadêmico sem autenticação. O frontend não armazena tokens nem apresenta tela de login.

O endpoint `POST /api/auth/login` é público para receber credenciais; as demais rotas de sessão (`/api/auth/me`, `/api/auth/logout` e `/api/auth/logout-all`) e os módulos `/api/estoque` e `/api/relatorios` exigem autenticação. Sua utilização exige `AUTH_SECRET` configurado e conta provisionada. Sem o segredo, a API inicia normalmente para atender ao MVP, o login administrativo responde HTTP 503 e as rotas protegidas não conseguem validar sessões. As transições de doação atualizam o estoque na mesma transação, conforme as regras já existentes. Como o fluxo público não possui identidade de usuário, a auditoria registra `id_usuario = NULL`, preservando o histórico do evento e a estrutura relacional.

## Banco e integridade

O núcleo acadêmico utiliza as tabelas `doador`, `categoria`, `item`, `doacao` e `doacao_item`. As extensões operacionais de estoque, movimentação, auditoria, contas e sessões foram mantidas. Não é necessário recriar nem remover tabelas para habilitar o fluxo sem login.

A exclusão de doador continua sujeita às chaves estrangeiras: doadores com doações vinculadas não podem ser excluídos e a API retorna HTTP 409. O registro de uma doação e de seus itens, assim como as transições de estoque, são transacionais.

## Segurança e limitação de uso

O modo sem autenticação foi escolhido para a demonstração acadêmica local. Ele não é adequado para uma implantação pública na internet: qualquer pessoa que alcance a API pode cadastrar, editar ou excluir doadores sem vínculos, registrar doações e alterar seus status. Antes de disponibilizar o sistema publicamente, implemente autenticação, autorização, limitação de requisições, controles de privacidade e política de retenção de dados.

CORS por allowlist, cabeçalhos defensivos, limite de corpo JSON e identificador de requisição permanecem ativos. Esses controles não substituem autenticação nem autorização.
