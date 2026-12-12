# Referência da API

A API utiliza HTTP e JSON. A URL local padrão é `http://localhost:3000`.

## Rotas públicas do MVP ConectaDoa

As rotas acadêmicas de doadores, catálogo e doações não exigem autenticação. Essa configuração atende ao escopo de demonstração acadêmica sem login. Não exponha a API publicamente na internet sem implementar autenticação, autorização, proteção contra abuso e política de privacidade apropriadas.

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/api/health/live` | Liveness do processo |
| GET | `/api/health/ready` | Readiness do banco |
| GET | `/api/health` | Estado geral |
| GET/POST | `/api/doadores` | Listagem e cadastro |
| GET/PUT/DELETE | `/api/doadores/:id` | Consulta, edição e exclusão |
| GET | `/api/itens` | Catálogo de itens |
| GET/POST | `/api/doacoes` | Histórico e registro de doações |
| PATCH | `/api/doacoes/:id/status` | Atualização do ciclo da doação |

### Doadores

`GET /api/doadores` retorna um array. A pesquisa e paginação opcionais usam `page`, `limit` e `q`, retornando `data` e `pagination`. O limite máximo é 100.

`POST /api/doadores` recebe JSON com `nome` obrigatório e `email` e `telefone` opcionais. `PUT /api/doadores/:id` utiliza os mesmos campos. A exclusão retorna HTTP 204; quando há doações vinculadas, a integridade referencial impede a remoção e a API retorna HTTP 409.

### Itens

`GET /api/itens` retorna o catálogo ordenado por categoria e nome, incluindo `id_item`, `nome`, `unidade` e `categoria`.

### Doações

`POST /api/doacoes` recebe `id_doador`, `data_doacao`, `observacao` opcional e uma lista `itens` com `id_item` e `quantidade`. O registro da doação e dos itens é transacional. A API rejeita doador/item inexistente e dados inválidos.

`GET /api/doacoes` retorna os registros com doador e itens. As transições permitidas são `registrada → recebida`, `registrada → cancelada` e `recebida → distribuida`. O recebimento adiciona os itens ao estoque e a distribuição baixa o saldo; cada operação de estoque é transacional. Transições inválidas ou saldo insuficiente retornam HTTP 409.

A trilha de auditoria mantém `id_usuario = NULL` nas ações feitas pelo fluxo público, sem remover a estrutura de auditoria existente.

## Recursos administrativos legados

O endpoint `POST /api/auth/login` é público, pois recebe as credenciais e emite o token. As demais rotas de sessão (`GET /api/auth/me`, `POST /api/auth/logout` e `POST /api/auth/logout-all`), assim como `/api/estoque/*` e `/api/relatorios/*`, exigem token Bearer. Para habilitar esses recursos legados, configure `AUTH_SECRET` com pelo menos 32 bytes e provisione uma conta administrativa. Sem o segredo, o fluxo público do MVP funciona normalmente; o login administrativo responde HTTP 503 e as rotas protegidas não podem validar sessões. O frontend ConectaDoa não depende dessas rotas.

## Formato de erros

As respostas de erro seguem `{ "erro": "Descrição", "requestId": "UUID" }`. O identificador também é enviado no cabeçalho `X-Request-Id`.

| Código | Significado |
|---|---|
| 200 | Consulta ou atualização concluída |
| 201 | Registro criado |
| 204 | Exclusão concluída sem corpo |
| 400 | Entrada inválida ou referência inexistente |
| 401 | Token ausente, inválido ou expirado em rota protegida |
| 403 | Origem não autorizada ou perfil sem permissão |
| 404 | Recurso ou rota não encontrada |
| 409 | Duplicidade, vínculo referencial ou conflito de estado |
| 413 | Corpo acima do limite de 100 KB |
| 500 | Falha interna |

O contrato OpenAPI está em `openapi.yaml` e os exemplos de chamadas manuais em `api.http`.
