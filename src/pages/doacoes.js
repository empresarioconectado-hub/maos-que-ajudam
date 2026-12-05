import { api } from "../api.js";
import { elemento, campo, selectCampo, botao, mensagem, estadoVazio, dataLocal, formatarData } from "../ui.js";

export async function paginaNovaDoacao() {
  const pagina = elemento("section", { className: "painel" });
  pagina.append(elemento("h2", { text: "Registrar nova doação" }), elemento("p", { text: "Selecione o doador e adicione um ou mais itens." }));
  const retorno = elemento("div", { "aria-live": "polite" });
  const form = elemento("form", { className: "formulario" });
  const [doadores, itens] = await Promise.all([api.listarDoadores(), api.listarItens()]);
  const doador = selectCampo("Doador", "id_doador", doadores.map(d => ({ value: d.id_doador, label: d.nome })));
  const data = campo("Data da doação", "data_doacao", { type: "date", required: true, value: dataLocal() });
  const observacao = campo("Observação (opcional)", "observacao", { maxlength: 255, multiline: true, placeholder: "Informações adicionais" });
  const categorias = Array.from(new Set(itens.map(i => i.categoria))).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const categoria = selectCampo("Categoria", "categoria", categorias.map(nome => ({ value: nome, label: nome })));
  const selecao = selectCampo("Item do catálogo", "item", []);
  function atualizarOpcoesItem() {
    const categoriaEscolhida = categoria.input.value;
    const disponiveis = itens.filter(i => !categoriaEscolhida || i.categoria === categoriaEscolhida);
    selecao.input.replaceChildren(elemento("option", { value: "", text: "Selecione..." }));
    for (const item of disponiveis) selecao.input.append(elemento("option", { value: item.id_item, text: `${item.nome} (${item.unidade})` }));
  }
  categoria.input.addEventListener("change", atualizarOpcoesItem);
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
      li.append(botao("Remover", () => { selecionados.delete(item.id_item); renderLista(); }, "link perigo"));
      lista.append(li);
    }
  }
  const enviar = botao("Registrar doação", null, "botao primario", "submit");
  form.append(doador.label, data.label, observacao.label,
    elemento("div", { className: "campo-largo" }, [categoria.label, selecao.label, quantidade.label, adicionar, lista]),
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
  const conteudo = elemento("div");
  pagina.append(conteudo);
  async function carregar() {
    conteudo.replaceChildren(elemento("p", { className: "carregando", text: "Carregando doações..." }));
    try {
      const doacoes = await api.listarDoacoes();
      if (!doacoes.length) return conteudo.replaceChildren(estadoVazio("Nenhuma doação registrada."));
      const lista = elemento("div", { className: "historico" });
      for (const d of doacoes) {
        const card = elemento("article", { className: "doacao" });
        const info = elemento("div", {}, [
          elemento("strong", { text: `Doação #${d.id_doacao}` }),
          elemento("p", { text: `${formatarData(d.data_doacao)} · ${d.doador?.nome || "Doador"} · ${d.status}` }),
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
