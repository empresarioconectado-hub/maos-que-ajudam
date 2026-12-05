import "./style.css";
import { api } from "./api.js";
import { elemento, botao, mensagem } from "./ui.js";
import { paginaDoadores } from "./pages/doadores.js";
import { paginaNovaDoacao, paginaDoacoes } from "./pages/doacoes.js";

const app = document.querySelector("#app");
const statusApi = document.querySelector("#status-api");
const rotas = {
  "#/doadores": { titulo: "Doadores", render: paginaDoadores },
  "#/doacoes/nova": { titulo: "Nova doação", render: paginaNovaDoacao },
  "#/doacoes": { titulo: "Doações", render: paginaDoacoes },
};
let carregamento = 0;

function shell() {
  const cabecalho = elemento("header", { className: "topo" }, [
    elemento("a", { className: "marca", href: "#/doadores", "aria-label": "ConectaDoa — início" }, [
      elemento("span", { className: "simbolo", "aria-hidden": "true", text: "♡" }),
      elemento("span", {}, [elemento("strong", { text: "ConectaDoa" }), elemento("small", { text: "Projeto Mãos que Ajudam" })]),
    ]),
    elemento("p", { className: "assinatura", text: "Gestão simples de doações" }),
  ]);
  const nav = elemento("nav", { className: "abas", "aria-label": "Navegação principal" });
  for (const [href, rotulo] of [["#/doadores", "Doadores"], ["#/doacoes/nova", "Nova doação"], ["#/doacoes", "Histórico"]]) {
    nav.append(elemento("a", { href, className: "aba", text: rotulo }));
  }
  const main = elemento("main", { id: "conteudo-principal", tabindex: "-1" });
  const footer = elemento("footer", { text: "ConectaDoa · Projeto Integrador Extensionista II — Mãos que Ajudam" });
  app.replaceChildren(cabecalho, nav, main, footer);
  return { nav, main };
}
const layout = shell();

async function verificarApi() {
  try {
    await api.saude();
    statusApi.replaceChildren(elemento("span", { className: "ponto online", "aria-hidden": "true" }), " API conectada");
    statusApi.className = "status-api online";
  } catch {
    statusApi.replaceChildren(elemento("span", { className: "ponto offline", "aria-hidden": "true" }), " API indisponível");
    statusApi.className = "status-api offline";
  }
}

async function navegar() {
  const numero = ++carregamento;
  const hash = location.hash || "#/doadores";
  if (!location.hash) history.replaceState(null, "", "#/doadores");
  const rota = rotas[hash];
  for (const link of layout.nav.querySelectorAll("a")) {
    if (link.getAttribute("href") === hash) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  const titulo = elemento("h1", { text: rota?.titulo || "Página não encontrada" });
  layout.main.replaceChildren(titulo);
  if (!rota) {
    layout.main.append(mensagem("A página solicitada não existe.", "erro"), botao("Ir para doadores", () => { location.hash = "#/doadores"; }, "botao secundario"));
    return;
  }
  layout.main.append(elemento("p", { className: "carregando", text: "Carregando informações..." }));
  try {
    const pagina = await rota.render();
    if (numero !== carregamento) return;
    layout.main.replaceChildren(titulo, pagina);
    layout.main.focus({ preventScroll: true });
  } catch (erro) {
    if (numero !== carregamento) return;
    layout.main.replaceChildren(titulo, mensagem(erro.message, "erro"), botao("Tentar novamente", navegar, "botao secundario"));
  }
}

window.addEventListener("hashchange", navegar);
verificarApi();
navegar();
