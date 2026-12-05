import { api } from "../api.js";
import { elemento, campo, selectCampo, botao, mensagem, estadoVazio, dataLocal, formatarData } from "../ui.js";

export async function paginaNovaDoacao() {
  const pagina = elemento("section", { className: "painel" });
  pagina.append(elemento("h2", { text: "Registrar nova doação" }), elemento("p", { text: "Selecione o doador e adicione um ou mais itens." }));
  const retorno = elemento("div", { role: "status", "aria-live": "polite" });
  const form = elemento("form", { className: "formulario" });
  const [doadores, itens] = await Promise.all([api.listarDoadores(), api.listarItens()]);
  if (!doadores.length) {
    pagina.append(mensagem("Cadastre pelo menos um doador antes de registrar uma doação.", "erro"));
    return pagina;
  }
  if (!itens.length) {
    pagina.append(mensagem("O catálogo está vazio. Cadastre itens antes de registrar uma doação.", "erro"));
    return pagina;
  }
  const doador = selectCampo("Doador", "id_doador", doadores.map(d => ({ value: d.id_doador, label: d.nome })));
  const data = campo("Data da doação", "data_doacao", { type: "date", required: true, value: dataLocal() });
  const observacao = campo("Observação (opcional)", "observacao", { maxlength: 255, multiline: true, placeholder: "Informações adicionais" });
  const selecao = selectCampo("Item do catálogo", "item", []);
  const itensPorCategoria = new Map();
  for (const item of itens) {
    const nomeCategoria = item.categoria || "Outros";
    if (!itensPorCategoria.has(nomeCategoria)) itensPorCategoria.set(nomeCategoria, []);
    itensPorCategoria.get(nomeCategoria).push(item);
  }
  function atualizarOpcoesItem() {
    selecao.input.replaceChildren(elemento("option", { value: "", text: "Selecione..." }));
    for (const [nomeCategoria, itensCategoria] of [...itensPorCategoria.entries()].sort(([a], [b]) => a.localeCompare(b, "pt-BR"))) {
      const grupo = elemento("optgroup", { label: nomeCategoria });
      for (const item of itensCategoria) grupo.append(elemento("option", { value: item.id_item, text: `${item.nome} (${item.unidade})` }));
      selecao.input.append(grupo);
    }
  }
  atualizarOpcoesItem();
  const quantidade = campo("Quantidade", "quantidade", { type: "number", required: true, value: "1" });
  quantidade.input.min = "1";
  quantidade.input.step = "1";
  const lista = elemento("ul", { className: "lista-itens" });
  const selecionados = new Map();
  const adicionar = botao("Adicionar item", () => {
    const id = Number(selecao.input.value);
    const qtd = Number(quantidade.input.value);
    const item = itens.find(i => i.id_item === id);
    if (!item) return retorno.replaceChildren(mensagem("Selecione um item do catálogo.", "erro"));
    if (!Number.isSafeInteger(qtd) || qtd < 1 || qtd > 2147483647) return retorno.replaceChildren(mensagem("Informe uma quantidade inteira maior que zero.", "erro"));
    if (selecionados.has(id)) return retorno.replaceChildren(mensagem("Esse item já foi adicionado.", "erro"));
    selecionados.set(id, { id_item: id, nome: item.nome, unidade: item.unidade, quantidade: qtd });
    renderLista();
    retorno.replaceChildren();
  }, "botao secundario");
  function renderLista() {
    lista.replaceChildren();
    if (!selecionados.size) return lista.append(elemento("li", { className: "vazio", text: "Nenhum item adicionado." }));
    for (const item of selecionados.values()) {
      const li = elemento("li", {}, `${item.nome}: ${item.quantidade} ${item.unidade} `);
      li.append(botao(`Remover ${item.nome}`, () => { selecionados.delete(item.id_item); renderLista(); }, "link perigo"));
      lista.append(li);
    }
  }
  const enviar = botao("Registrar doação", null, "botao primario", "submit");
  form.append(doador.label, data.label, observacao.label,
    elemento("div", { className: "campo-largo" }, [selecao.label, quantidade.label, adicionar, lista]),
    elemento("div", { className: "acoes" }, enviar));
  pagina.append(retorno, form);
  let ocupada = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (ocupada) return;
    if (!form.reportValidity()) return;
    if (!selecionados.size) return retorno.replaceChildren(mensagem("Adicione pelo menos um item à doação.", "erro"));
    ocupada = true;
    enviar.disabled = true;
    const dados = {
      id_doador: Number(doador.input.value),
      data_doacao: data.input.value,
      observacao: observacao.input.value.trim(),
      itens: Array.from(selecionados.values(), item => ({ id_item: item.id_item, quantidade: item.quantidade })),
    };
    try {
      await api.criarDoacao(dados);
      form.reset();
      data.input.value = dataLocal();
      quantidade.input.value = "1";
      atualizarOpcoesItem();
      selecionados.clear();
      renderLista();
      retorno.replaceChildren(mensagem("Doação registrada com sucesso."));
    } catch (erro) {
      retorno.replaceChildren(mensagem(erro.message, "erro"));
    } finally {
      ocupada = false;
      enviar.disabled = false;
    }
  });
  renderLista();
  return pagina;
}

export async function paginaDoacoes() {
  const pagina = elemento("section", { className: "painel" });
  pagina.append(elemento("h2", { text: "Histórico de doações" }), elemento("p", { text: "Consulte os registros e acompanhe o recebimento e a distribuição." }));
  const resumo = elemento("div", { className: "resumo-doacoes", role: "status", "aria-live": "polite" });
  const conteudo = elemento("div");
  pagina.append(resumo);
  pagina.append(conteudo);
  async function carregar() {
    conteudo.replaceChildren(elemento("p", { className: "carregando", text: "Carregando doações..." }));
    try {
      const doacoes = await api.listarDoacoes();
      const totais = doacoes.reduce((acc, doacao) => { acc[doacao.status] = (acc[doacao.status] || 0) + 1; return acc; }, {});
      resumo.replaceChildren(elemento("strong", { text: `Total: ${doacoes.length} · Registradas: ${totais.registrada || 0} · Recebidas: ${totais.recebida || 0} · Distribuídas: ${totais.distribuida || 0} · Canceladas: ${totais.cancelada || 0}` }));
      if (!doacoes.length) return conteudo.replaceChildren(estadoVazio("Nenhuma doação registrada."));
      const lista = elemento("div", { className: "historico" });
      for (const d of doacoes) {
        const card = elemento("article", { className: "doacao" });
        const info = elemento("div", {}, [
          elemento("strong", { text: `Doação #${d.id_doacao}` }),
          elemento("p", {}, [elemento("time", { datetime: String(d.data_doacao).slice(0, 10), text: formatarData(d.data_doacao) }), ` · ${d.doador?.nome || "Doador"} · ${d.status}`]),
        ]);
        if (d.observacao) info.append(elemento("p", { text: d.observacao }));
        const itens = elemento("ul");
        for (const i of d.itens || []) itens.append(elemento("li", { text: `${i.nome}: ${i.quantidade} ${i.unidade}` }));
        const acoes = elemento("div", { className: "acoes" });
        if (d.status === "registrada") {
          acoes.append(botao("Confirmar recebimento", () => alterar(d.id_doacao, "recebida"), "botao primario"));
          acoes.append(botao("Cancelar doação", () => alterar(d.id_doacao, "cancelada"), "botao secundario"));
        } else if (d.status === "recebida") {
          acoes.append(botao("Confirmar distribuição", () => alterar(d.id_doacao, "distribuida"), "botao primario"));
        }
        card.append(info, itens, acoes);
        lista.append(card);
      }
      conteudo.replaceChildren(lista);
    } catch (erro) {
      conteudo.replaceChildren(mensagem(erro.message, "erro"), botao("Tentar novamente", carregar, "botao secundario"));
    }
  }
  async function alterar(id, status) {
    const pergunta = status === "recebida" ? "Confirmar recebimento e entrada dos itens no estoque?" : status === "distribuida" ? "Confirmar distribuição e baixa dos itens no estoque?" : "Cancelar esta doação?";
    if (!window.confirm(pergunta)) return;
    try { await api.atualizarStatusDoacao(id, status); await carregar(); }
    catch (erro) { conteudo.prepend(mensagem(erro.message, "erro")); }
  }
  await carregar();
  return pagina;
}
