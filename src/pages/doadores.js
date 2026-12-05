import { api } from "../api.js";
import { elemento, campo, botao, mensagem, formatarData } from "../ui.js";

export async function paginaDoadores() {
  const pagina = elemento("section", { className: "painel" });
  pagina.append(elemento("div", { className: "cabecalho-secao" }, [
    elemento("div", {}, [elemento("h2", { text: "Doadores" }), elemento("p", { text: "Cadastre, consulte, atualize e remova doadores." })]),
  ]));
  const retorno = elemento("div", { role: "status", "aria-live": "polite" });
  const form = elemento("form", { className: "formulario" });
  const nome = campo("Nome completo", "nome", { required: true, maxlength: 150, placeholder: "Nome do doador", autocomplete: "name" });
  const email = campo("E-mail", "email", { type: "email", maxlength: 100, placeholder: "email@exemplo.com", autocomplete: "email" });
  const telefone = campo("Telefone", "telefone", { type: "tel", maxlength: 20, placeholder: "(11) 99999-9999", autocomplete: "tel" });
  const salvar = botao("Cadastrar doador", null, "botao primario", "submit");
  const cancelar = botao("Cancelar edição", () => resetar(), "botao secundario");
  cancelar.hidden = true;
  form.append(nome.label, email.label, telefone.label, elemento("div", { className: "acoes" }, [salvar, cancelar]));
  const tabela = elemento("div", { className: "tabela-wrap" });
  pagina.append(retorno, form, tabela);

  let editando = null;
  let ocupada = false;
  function resetar() {
    editando = null;
    form.reset();
    salvar.textContent = "Cadastrar doador";
    cancelar.hidden = true;
  }
  async function carregar() {
    tabela.replaceChildren(elemento("p", { className: "carregando", text: "Carregando doadores..." }));
    try {
      const doadores = await api.listarDoadores();
      const table = elemento("table");
      table.append(elemento("caption", { className: "visually-hidden", text: "Lista de doadores cadastrados" }));
      const head = elemento("thead");
      const row = elemento("tr");
      for (const titulo of ["ID", "Nome", "E-mail", "Telefone", "Cadastro", "Ações"]) row.append(elemento("th", { scope: "col", text: titulo }));
      head.append(row);
      const body = elemento("tbody");
      if (!doadores.length) body.append(elemento("tr", {}, elemento("td", { colspan: "6", className: "vazio", text: "Nenhum doador cadastrado." })));
      for (const d of doadores) {
        const tr = elemento("tr");
        for (const valor of [d.id_doador, d.nome, d.email || "—", d.telefone || "—", formatarData(d.data_cadastro)]) tr.append(elemento("td", { text: valor }));
        const acoes = elemento("td", { className: "acoes-tabela" });
        acoes.append(botao("Editar", () => {
          editando = d.id_doador;
          nome.input.value = d.nome;
          email.input.value = d.email || "";
          telefone.input.value = d.telefone || "";
          salvar.textContent = "Salvar alterações";
          cancelar.hidden = false;
          form.scrollIntoView({ behavior: "smooth", block: "center" });
          nome.input.focus();
        }, "link"));
        acoes.append(botao("Excluir", () => excluir(d), "link perigo"));
        tr.append(acoes);
        body.append(tr);
      }
      table.append(head, body);
      tabela.replaceChildren(table);
    } catch (erro) {
      tabela.replaceChildren(mensagem(erro.message, "erro"), botao("Tentar novamente", carregar, "botao secundario"));
    }
  }
  async function excluir(doador) {
    if (!window.confirm(`Deseja excluir o doador "${doador.nome}"?`)) return;
    try {
      await api.excluirDoador(doador.id_doador);
      retorno.replaceChildren(mensagem("Doador excluído com sucesso."));
      await carregar();
    } catch (erro) {
      retorno.replaceChildren(mensagem(erro.status === 409 ? "Este doador possui doações vinculadas e não pode ser excluído." : erro.message, "erro"));
    }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (ocupada) return;
    if (!form.reportValidity()) return;
    ocupada = true;
    salvar.disabled = true;
    const dadosFormulario = Object.fromEntries(new FormData(form));
    const textoDoCampo = chave => {
      const valor = dadosFormulario[chave];
      return typeof valor === "string" ? valor.trim() : "";
    };
    const dados = {
      nome: textoDoCampo("nome"),
      email: textoDoCampo("email"),
      telefone: textoDoCampo("telefone"),
    };
    const estavaEditando = Boolean(editando);
    try {
      if (estavaEditando) await api.atualizarDoador(editando, dados);
      else await api.criarDoador(dados);
      resetar();
      retorno.replaceChildren(mensagem(estavaEditando ? "Doador atualizado." : "Doador cadastrado."));
      await carregar();
    } catch (erro) {
      retorno.replaceChildren(mensagem(erro.status === 409 ? "Já existe um cadastro com esse e-mail." : erro.message, "erro"));
    } finally {
      ocupada = false;
      salvar.disabled = false;
    }
  });
  await carregar();
  return pagina;
}
