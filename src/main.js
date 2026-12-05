import "./style.css";
import { verificarSaude } from "./api.js";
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

const layout = {
  nav: document.querySelector("#nav-principal"),
  main: app,
};

async function verificarApi() {
  try {
    await verificarSaude();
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
void verificarApi();
void navegar();
window.addEventListener("focus", () => { void verificarApi(); });
window.addEventListener("online", () => { void verificarApi(); });
window.addEventListener("offline", () => { void verificarApi(); });
