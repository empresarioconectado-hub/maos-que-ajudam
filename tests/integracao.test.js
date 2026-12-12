import test from "node:test";
import assert from "node:assert/strict";
import app from "../server/app.js";
import pool from "../server/db.js";
import { gerarHashSenha } from "../server/auth.js";

process.env.AUTH_SECRET ||= "segredo-exclusivo-para-testes-com-mais-de-32-bytes";

void test("API integra cadastro, recebimento, estoque, distribuição e auditoria", async t => {
  if (process.env.TEST_DATABASE !== "1") {
    t.skip("Defina TEST_DATABASE=1 e configure um banco descartável para executar a integração");
    return;
  }

  let servidor;
  t.after(async () => {
    if (servidor) await new Promise(resolve => servidor.close(resolve));
    await pool.end();
  });

  const emailOperador = `operador-${Date.now()}@exemplo.test`;
  const hashSenha = await gerarHashSenha("Senha-forte-para-teste-2026!");
  const emailAdmin = `admin-${Date.now()}@exemplo.test`;
  const hashAdmin = await gerarHashSenha("Outra-senha-forte-para-teste-2026!");
  await pool.execute(
    "INSERT INTO usuario (nome, email, senha_hash, perfil) VALUES (?, ?, ?, 'operador')",
    ["Operador de teste", emailOperador, hashSenha],
  );
  await pool.execute(
    "INSERT INTO usuario (nome, email, senha_hash, perfil) VALUES (?, ?, ?, 'administrador')",
    ["Administrador de teste", emailAdmin, hashAdmin],
  );
  servidor = app.listen(0);
  await new Promise(resolve => servidor.once("listening", resolve));

  const base = `http://127.0.0.1:${servidor.address().port}`;
  let token = null;
  const request = async (path, options = {}) => {
    const response = await fetch(base + path, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
    return { status: response.status, body: response.status === 204 ? null : await response.json() };
  };

  const semAutenticacao = await request("/api/doadores");
  assert.equal(semAutenticacao.status, 200);
  assert.ok(Array.isArray(semAutenticacao.body));
  const catalogoPublico = await request("/api/itens");
  assert.equal(catalogoPublico.status, 200);
  assert.ok(Array.isArray(catalogoPublico.body));

  const cadastroPublico = await request("/api/doadores", {
    method: "POST",
    body: JSON.stringify({ nome: "Doador público de teste", email: `publico-${Date.now()}@exemplo.test` }),
  });
  assert.equal(cadastroPublico.status, 201);
  const consultaPublica = await request(`/api/doadores/${cadastroPublico.body.id_doador}`);
  assert.equal(consultaPublica.status, 200);
  const atualizacaoPublica = await request(`/api/doadores/${cadastroPublico.body.id_doador}`, {
    method: "PUT",
    body: JSON.stringify({ nome: "Doador público atualizado", email: `publico-atualizado-${Date.now()}@exemplo.test` }),
  });
  assert.equal(atualizacaoPublica.status, 200);
  assert.equal(atualizacaoPublica.body.nome, "Doador público atualizado");
  const doadorDescartavel = await request("/api/doadores", {
    method: "POST",
    body: JSON.stringify({ nome: "Doador descartável de teste" }),
  });
  assert.equal(doadorDescartavel.status, 201);
  const exclusaoSemVinculos = await request(`/api/doadores/${doadorDescartavel.body.id_doador}`, { method: "DELETE" });
  assert.equal(exclusaoSemVinculos.status, 204);
  const consultaExcluido = await request(`/api/doadores/${doadorDescartavel.body.id_doador}`);
  assert.equal(consultaExcluido.status, 404);
  const doacaoPublica = await request("/api/doacoes", {
    method: "POST",
    body: JSON.stringify({ id_doador: cadastroPublico.body.id_doador, data_doacao: new Date().toISOString().slice(0, 10), itens: [{ id_item: 1, quantidade: 1 }] }),
  });
  assert.equal(doacaoPublica.status, 201);
  const recebimentoPublico = await request(`/api/doacoes/${doacaoPublica.body.id_doacao}/status`, {
    method: "PATCH", body: JSON.stringify({ status: "recebida" }),
  });
  assert.equal(recebimentoPublico.status, 200);
  const [auditoriaPublica] = await pool.execute(
    "SELECT COUNT(*) AS total FROM auditoria WHERE entidade = 'doacao' AND id_entidade = ? AND id_usuario IS NULL",
    [doacaoPublica.body.id_doacao],
  );
  assert.ok(auditoriaPublica[0].total >= 2);
  const exclusaoPublica = await request(`/api/doadores/${cadastroPublico.body.id_doador}`, { method: "DELETE" });
  assert.equal(exclusaoPublica.status, 409);

  const loginInvalido = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: emailOperador, senha: "senha-incorreta" }),
  });
  assert.equal(loginInvalido.status, 401);

  const login = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: emailOperador, senha: "Senha-forte-para-teste-2026!" }),
  });
  assert.equal(login.status, 200);
  assert.equal(login.body.usuario.perfil, "operador");
  token = login.body.token;
  const tokenOperador = token;
  assert.ok(token);

  const perfil = await request("/api/auth/me");
  assert.equal(perfil.status, 200);
  assert.equal(perfil.body.email, emailOperador);

  const live = await request("/api/health/live");
  assert.equal(live.status, 200);
  assert.ok(live.body.status === "ok");
  const responseWithId = await fetch(base + "/api/health/live");
  assert.match(responseWithId.headers.get("x-request-id") || "", /^[0-9a-f-]{36}$/i);
  assert.equal(responseWithId.headers.get("x-content-type-options"), "nosniff");
  assert.match(responseWithId.headers.get("content-security-policy") || "", /default-src 'none'/);
  const origemPermitida = process.env.CORS_ORIGINS?.split(",")[0];
  if (origemPermitida) {
    const corsPermitido = await fetch(base + "/api/health/live", { headers: { Origin: origemPermitida } });
    assert.equal(corsPermitido.status, 200);
    assert.equal(corsPermitido.headers.get("access-control-allow-origin"), origemPermitida);
    const corsNegado = await fetch(base + "/api/health/live", { headers: { Origin: "https://origem-nao-autorizada.example" } });
    assert.equal(corsNegado.status, 403);
  }
  const health = await request("/api/health/ready");
  assert.equal(health.status, 200);
  assert.equal(health.body.database, "connected");

  const email = `integracao-${Date.now()}@exemplo.test`;
  const cadastro = await request("/api/doadores", {
    method: "POST",
    body: JSON.stringify({ nome: "=2+2", email }),
  });
  assert.equal(cadastro.status, 201);
  const idDoador = cadastro.body.id_doador;
  const duplicado = await request("/api/doadores", {
    method: "POST",
    body: JSON.stringify({ nome: "Duplicado", email }),
  });
  assert.equal(duplicado.status, 409);

  const estoqueAntes = await request("/api/estoque");
  const saldoInicial = estoqueAntes.body.find(item => item.id_item === 1)?.quantidade_atual ?? 0;
  const [doacoesAntesRollback] = await pool.execute(
    "SELECT COUNT(*) AS total FROM doacao WHERE id_doador = ?", [idDoador],
  );
  const rollback = await request("/api/doacoes", {
    method: "POST",
    body: JSON.stringify({
      id_doador: idDoador,
      data_doacao: new Date().toISOString().slice(0, 10),
      itens: [{ id_item: 1, quantidade: 1 }, { id_item: 2147483647, quantidade: 1 }],
    }),
  });
  assert.equal(rollback.status, 400);
  const [doacoesAposRollback] = await pool.execute(
    "SELECT COUNT(*) AS total FROM doacao WHERE id_doador = ?", [idDoador],
  );
  assert.equal(doacoesAposRollback[0].total, doacoesAntesRollback[0].total);

  const doacao = await request("/api/doacoes", {
    method: "POST",
    body: JSON.stringify({
      id_doador: idDoador,
      data_doacao: new Date().toISOString().slice(0, 10),
      observacao: "Teste automatizado",
      itens: [{ id_item: 1, quantidade: 2 }],
    }),
  });
  assert.equal(doacao.status, 201);
  assert.equal(doacao.body.status, "registrada");

  const historicoLegado = await request("/api/doacoes");
  assert.equal(historicoLegado.status, 200);
  assert.ok(Array.isArray(historicoLegado.body));
  const historicoPaginado = await request("/api/doacoes?page=1&limit=1");
  assert.equal(historicoPaginado.status, 200);
  assert.equal(historicoPaginado.body.data.length, 1);
  assert.ok(historicoPaginado.body.pagination.total >= 1);
  const paginacaoInvalida = await request("/api/doacoes?page=0");
  assert.equal(paginacaoInvalida.status, 400);

  // Um recebimento que ultrapassaria o limite INT deve falhar sem alterar
  // status, saldo ou movimentações.
  await pool.execute("UPDATE estoque SET quantidade_atual = 2147483647 WHERE id_item = 1");
  const [movimentacoesAntesOverflow] = await pool.execute(
    "SELECT COUNT(*) AS total FROM movimentacao_estoque WHERE origem = 'doacao' AND id_referencia = ?",
    [doacao.body.id_doacao],
  );
  const recebimentoOverflow = await request(`/api/doacoes/${doacao.body.id_doacao}/status`, {
    method: "PATCH", body: JSON.stringify({ status: "recebida" }),
  });
  assert.equal(recebimentoOverflow.status, 409);
  const [estadoAposOverflow] = await pool.execute(
    "SELECT d.status, e.quantidade_atual FROM doacao d CROSS JOIN estoque e " +
    "WHERE d.id_doacao = ? AND e.id_item = 1",
    [doacao.body.id_doacao],
  );
  assert.equal(estadoAposOverflow[0].status, "registrada");
  assert.equal(Number(estadoAposOverflow[0].quantidade_atual), 2147483647);
  const [movimentacoesAposOverflow] = await pool.execute(
    "SELECT COUNT(*) AS total FROM movimentacao_estoque WHERE origem = 'doacao' AND id_referencia = ?",
    [doacao.body.id_doacao],
  );
  assert.equal(movimentacoesAposOverflow[0].total, movimentacoesAntesOverflow[0].total);
  await pool.execute("UPDATE estoque SET quantidade_atual = ? WHERE id_item = 1", [saldoInicial]);

  const recebimento = await request(`/api/doacoes/${doacao.body.id_doacao}/status`, {
    method: "PATCH", body: JSON.stringify({ status: "recebida" }),
  });
  assert.equal(recebimento.status, 200);

  const estoqueEntrada = await request("/api/estoque");
  const itemEntrada = estoqueEntrada.body.find(item => item.id_item === 1);
  assert.equal(itemEntrada.quantidade_atual, saldoInicial + 2);

  const distribuicao = await request(`/api/doacoes/${doacao.body.id_doacao}/status`, {
    method: "PATCH", body: JSON.stringify({ status: "distribuida" }),
  });
  assert.equal(distribuicao.status, 200);
  const estoqueAposDistribuicao = await request("/api/estoque");
  const itemAposDistribuicao = estoqueAposDistribuicao.body.find(item => item.id_item === 1);
  assert.equal(itemAposDistribuicao.quantidade_atual, saldoInicial);

  const repeticao = await request(`/api/doacoes/${doacao.body.id_doacao}/status`, {
    method: "PATCH", body: JSON.stringify({ status: "distribuida" }),
  });
  assert.equal(repeticao.status, 409);

  const resumo = await request("/api/relatorios/resumo");
  assert.equal(resumo.status, 200);
  assert.ok(resumo.body.doacoes.distribuidas >= 1);

  const [auditoria] = await pool.execute(
    "SELECT COUNT(*) AS total, SUM(id_usuario IS NULL) AS eventos_anonimos " +
    "FROM auditoria WHERE entidade = 'doacao' AND id_entidade = ?",
    [doacao.body.id_doacao],
  );
  assert.ok(auditoria[0].total >= 2);
  assert.ok(Number(auditoria[0].eventos_anonimos) >= 2);
  const [movimentacoes] = await pool.execute(
    "SELECT tipo, quantidade FROM movimentacao_estoque WHERE origem = 'doacao' AND id_referencia = ? ORDER BY id_movimentacao",
    [doacao.body.id_doacao],
  );
  assert.deepEqual(movimentacoes.map(m => [m.tipo, m.quantidade]), [["entrada", 2], ["saida", 2]]);

  const exportacao = await fetch(base + "/api/relatorios/doacoes.csv", {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(exportacao.status, 200);
  assert.ok(exportacao.headers.get("content-type")?.includes("text/csv"));
  const csv = await exportacao.text();
  assert.ok(csv.includes("'=2+2"));

  const ajusteComoOperador = await request("/api/estoque/movimentacoes", {
    method: "POST",
    body: JSON.stringify({ id_item: 1, tipo: "entrada", quantidade: 1 }),
  });
  assert.equal(ajusteComoOperador.status, 403);
  const limiteComoOperador = await request("/api/estoque/1/limite-minimo", {
    method: "PATCH",
    body: JSON.stringify({ quantidade_minima: 2 }),
  });
  assert.equal(limiteComoOperador.status, 403);

  // Administradores podem ajustar o inventário, com saldo, movimentação e
  // auditoria persistidos na mesma transação.
  const loginAdmin = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: emailAdmin, senha: "Outra-senha-forte-para-teste-2026!" }),
  });
  assert.equal(loginAdmin.status, 200);
  token = loginAdmin.body.token;
  const ajusteInvalido = await request("/api/estoque/movimentacoes", {
    method: "POST",
    body: JSON.stringify({ id_item: 1, tipo: "entrada", quantidade: 0 }),
  });
  assert.equal(ajusteInvalido.status, 400);
  const limiteInvalido = await request("/api/estoque/1/limite-minimo", {
    method: "PATCH",
    body: JSON.stringify({ quantidade_minima: -1 }),
  });
  assert.equal(limiteInvalido.status, 400);

  const saldoAntesAjuste = (await request("/api/estoque")).body.find(item => item.id_item === 1).quantidade_atual;
  const entradaManual = await request("/api/estoque/movimentacoes", {
    method: "POST",
    body: JSON.stringify({ id_item: 1, tipo: "entrada", quantidade: 5, observacao: "Contagem física" }),
  });
  assert.equal(entradaManual.status, 201);
  assert.equal(entradaManual.body.quantidade_atual, saldoAntesAjuste + 5);

  const saidaManual = await request("/api/estoque/movimentacoes", {
    method: "POST",
    body: JSON.stringify({ id_item: 1, tipo: "saida", quantidade: 2, observacao: "Ajuste de inventário" }),
  });
  assert.equal(saidaManual.status, 201);
  assert.equal(saidaManual.body.quantidade_atual, saldoAntesAjuste + 3);

  const saidaExcessiva = await request("/api/estoque/movimentacoes", {
    method: "POST",
    body: JSON.stringify({ id_item: 1, tipo: "saida", quantidade: 9999 }),
  });
  assert.equal(saidaExcessiva.status, 409);

  const limiteMinimo = await request("/api/estoque/1/limite-minimo", {
    method: "PATCH",
    body: JSON.stringify({ quantidade_minima: saldoAntesAjuste + 4 }),
  });
  assert.equal(limiteMinimo.status, 200);
  const estoqueBaixo = (await request("/api/estoque")).body.find(item => item.id_item === 1);
  assert.equal(estoqueBaixo.estoque_baixo, 1);
  assert.equal(estoqueBaixo.quantidade_minima, saldoAntesAjuste + 4);

  const limiteDesativado = await request("/api/estoque/1/limite-minimo", {
    method: "PATCH",
    body: JSON.stringify({ quantidade_minima: 0 }),
  });
  assert.equal(limiteDesativado.status, 200);
  const estoqueSemAlerta = (await request("/api/estoque")).body.find(item => item.id_item === 1);
  assert.equal(estoqueSemAlerta.estoque_baixo, 0);

  const [auditoriaEstoque] = await pool.execute(
    "SELECT COUNT(*) AS total FROM auditoria WHERE entidade = 'estoque' AND id_entidade = ? AND id_usuario = ?",
    [1, loginAdmin.body.usuario.id_usuario],
  );
  assert.ok(auditoriaEstoque[0].total >= 4);

  const exclusaoComAdmin = await request(`/api/doadores/${idDoador}`, { method: "DELETE" });
  assert.equal(exclusaoComAdmin.status, 409);

  // Logout individual revoga o token no banco imediatamente.
  const loginLogout = await request("/api/auth/login", {
    method: "POST", body: JSON.stringify({ email: emailAdmin, senha: "Outra-senha-forte-para-teste-2026!" }),
  });
  assert.equal(loginLogout.status, 200);
  token = loginLogout.body.token;
  const logout = await request("/api/auth/logout", { method: "POST" });
  assert.equal(logout.status, 204);
  const rotaPublicaAposLogout = await request("/api/doadores");
  assert.equal(rotaPublicaAposLogout.status, 200);
  const recursoProtegidoAposLogout = await request("/api/estoque");
  assert.equal(recursoProtegidoAposLogout.status, 401);

  // Revogação global invalida sessões abertas em outros dispositivos.
  const loginDispositivoA = await request("/api/auth/login", {
    method: "POST", body: JSON.stringify({ email: emailAdmin, senha: "Outra-senha-forte-para-teste-2026!" }),
  });
  const loginDispositivoB = await request("/api/auth/login", {
    method: "POST", body: JSON.stringify({ email: emailAdmin, senha: "Outra-senha-forte-para-teste-2026!" }),
  });
  assert.equal(loginDispositivoA.status, 200);
  assert.equal(loginDispositivoB.status, 200);
  token = loginDispositivoA.body.token;
  const logoutGlobal = await request("/api/auth/logout-all", { method: "POST" });
  assert.equal(logoutGlobal.status, 204);
  token = loginDispositivoB.body.token;
  const rotaPublicaAposLogoutGlobal = await request("/api/doadores");
  assert.equal(rotaPublicaAposLogoutGlobal.status, 200);
  const outraSessaoRevogada = await request("/api/estoque");
  assert.equal(outraSessaoRevogada.status, 401);

  await pool.execute("UPDATE usuario SET ativo = 0 WHERE email = ?", [emailOperador]);
  token = tokenOperador;
  const acessoContaInativa = await request("/api/estoque");
  assert.equal(acessoContaInativa.status, 401);

  for (let tentativa = 0; tentativa < 10; tentativa += 1) {
    const falhaLogin = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: emailOperador, senha: "senha-incorreta" }),
    });
    assert.equal(falhaLogin.status, 401);
  }
  const limiteLogin = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: emailOperador, senha: "senha-incorreta" }),
  });
  assert.equal(limiteLogin.status, 429);
});
