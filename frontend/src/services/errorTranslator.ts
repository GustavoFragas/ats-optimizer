import type { AppError } from "../components/ErrorPanel";

// Traduz erros técnicos em mensagens amigáveis para o usuário
export function translateError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();

  if (lower.includes("429") || lower.includes("rate limit") || lower.includes("quota"))
    return "Você já usou suas cotas de análise. Aguarde alguns minutos e tente novamente.";

  if (lower.includes("401") || lower.includes("unauthorized") || lower.includes("invalid api"))
    return "Chave de API inválida ou expirada. Verifique a configuração do servidor.";

  if (lower.includes("413") || lower.includes("too large") || lower.includes("payload"))
    return "O arquivo enviado é muito grande. Tente com um PDF menor (máx. 10MB).";

  if (lower.includes("timeout") || lower.includes("timed out"))
    return "O servidor demorou para responder. Tente novamente em alguns instantes.";

  if (lower.includes("network") || lower.includes("failed to fetch") || lower.includes("econnrefused"))
    return "Não foi possível conectar ao servidor. Verifique se o backend está rodando.";

  if (lower.includes("500") || lower.includes("internal server"))
    return "Erro interno no servidor. Tente novamente ou verifique os logs do backend.";

  if (lower.includes("400") || lower.includes("bad request"))
    return "Dados inválidos enviados. Verifique se todos os campos foram preenchidos corretamente.";

  if (lower.includes("pdf") && (lower.includes("invalid") || lower.includes("corrupt")))
    return "O PDF enviado parece estar corrompido. Tente exportar novamente.";

  // Se não casou nenhuma regra, retorna a mensagem original limpa
  return rawMessage.replace(/^Erro na (análise|geração): \d+ - /, "").trim() || rawMessage;
}

export function createAppError(rawMessage: string, type: "error" | "warning" = "error"): AppError {
  return {
    id: crypto.randomUUID(),
    message: translateError(rawMessage),
    timestamp: new Date().toLocaleString("pt-BR"),
    type,
  };
}
