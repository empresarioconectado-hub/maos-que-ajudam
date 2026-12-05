export function elemento(tag, atributos = {}, filhos = []) {
  const node = document.createElement(tag);
  for (const [chave, valor] of Object.entries(atributos)) {
    if (chave === "className") node.className = valor;
    else if (chave === "text") node.textContent = valor ?? "";
    else if (chave.startsWith("on") && typeof valor === "function") node.addEventListener(chave.slice(2).toLowerCase(), valor);
    else if (valor !== null && valor !== undefined && valor !== false) {
      if (valor === true) node.setAttribute(chave, "");
      else node.setAttribute(chave, String(valor));
    }
  }
  for (const filho of Array.isArray(filhos) ? filhos : [filhos]) {
    if (filho instanceof Node) node.append(filho);
    else if (filho !== null && filho !== undefined) node.append(document.createTextNode(String(filho)));
  }
  return node;
}

export function botao(rotulo, acao, classe = "botao primario", tipo = "button") {
  return elemento("button", { type: tipo, className: classe, text: rotulo, onClick: acao });
}

export function mensagem(texto, tipo = "sucesso") {
  return elemento("p", { className: `aviso ${tipo}`, role: tipo === "erro" ? "alert" : "status", text: texto });
}

export function estadoVazio(texto) {
  return elemento("p", { className: "vazio", text: texto });
}

export function dataLocal() {
  const agora = new Date();
  return [agora.getFullYear(), String(agora.getMonth() + 1).padStart(2, "0"), String(agora.getDate()).padStart(2, "0")].join("-");
}

export function formatarData(valor) {
  if (!valor) return "—";
  const texto = String(valor).slice(0, 10);
  const partes = texto.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : texto;
}

export function campo(rotulo, nome, opcoes = {}) {
  const label = elemento("label", { className: "campo" });
  label.append(elemento("span", { text: rotulo }));
  const input = elemento(opcoes.multiline ? "textarea" : "input", {
    name: nome,
    type: opcoes.type || "text",
    required: opcoes.required || null,
    maxlength: opcoes.maxlength || null,
    placeholder: opcoes.placeholder || "",
    autocomplete: opcoes.autocomplete || null,
    rows: opcoes.multiline ? 3 : null,
  });
  if (opcoes.value !== undefined) input.value = opcoes.value;
  label.append(input);
  return { label, input };
}

export function selectCampo(rotulo, nome, opcoes = []) {
  const label = elemento("label", { className: "campo" });
  label.append(elemento("span", { text: rotulo }));
  const select = elemento("select", { name: nome, required: true });
  select.append(elemento("option", { value: "", text: "Selecione..." }));
  for (const item of opcoes) select.append(elemento("option", { value: item.value, text: item.label }));
  label.append(select);
  return { label, input: select };
}

export function mostrarEstado(container, texto, tipo = "carregando") {
  container.replaceChildren(elemento("p", { className: tipo, role: "status", text: texto }));
}

// Aliases semânticos usados pela especificação da Aula 3.
export const el = elemento;
export const mostrarMensagem = mensagem;
export function esconderMensagem(container) { container.replaceChildren(); }
export const estado = mostrarEstado;
export const hoje = dataLocal;
