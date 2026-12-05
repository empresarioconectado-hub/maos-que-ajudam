const BASE = "/api";

async function requisicao(caminho, opcoes = {}) {
  let resposta;
  try {
    resposta = await fetch(BASE + caminho, {
      ...opcoes,
      headers: {
        ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
        Accept: "application/json",
        ...opcoes.headers,
      },
    });
  } catch {
    throw new Error("Não foi possível conectar à API. Verifique se o servidor está em execução.");
  }

  if (resposta.status === 204) return null;
  const texto = await resposta.text();
  let dados = null;
  try { dados = texto ? JSON.parse(texto) : null; }
  catch { dados = texto; }
  if (!resposta.ok) {
    const erro = new Error(dados?.erro || dados?.message || `Falha na requisição (HTTP ${resposta.status}).`);
    erro.status = resposta.status;
    erro.requestId = resposta.headers.get("X-Request-Id") || dados?.requestId || null;
    throw erro;
  }
  return dados;
}

const json = (method, dados) => ({ method, body: JSON.stringify(dados) });

export const api = {
  saude: () => requisicao("/health/ready"),
  listarDoadores: () => requisicao("/doadores"),
  criarDoador: dados => requisicao("/doadores", json("POST", dados)),
  atualizarDoador: (id, dados) => requisicao(`/doadores/${id}`, json("PUT", dados)),
  excluirDoador: id => requisicao(`/doadores/${id}`, { method: "DELETE" }),
  listarItens: () => requisicao("/itens"),
  listarDoacoes: () => requisicao("/doacoes"),
  criarDoacao: dados => requisicao("/doacoes", json("POST", dados)),
  atualizarStatusDoacao: (id, status) => requisicao(`/doacoes/${id}/status`, json("PATCH", { status })),
};

// Exportações nomeadas para consumo explícito e testes isolados.
export const verificarSaude = () => api.saude();
export const listarDoadores = () => api.listarDoadores();
export const criarDoador = dados => api.criarDoador(dados);
export const atualizarDoador = (id, dados) => api.atualizarDoador(id, dados);
export const excluirDoador = id => api.excluirDoador(id);
export const listarItens = () => api.listarItens();
export const listarDoacoes = () => api.listarDoacoes();
export const registrarDoacao = dados => api.criarDoacao(dados);
