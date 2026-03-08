import type { AnalysisResponse, GenerationRequest, GenerationResponse } from "../types";

// URL base do backend (roda na porta 5000 por padrão)
const API_BASE = "http://localhost:5000";

// Envia os PDFs e dados da vaga para análise
export async function analyzeResume(
  resumeFile: File,
  linkedInFile: File,
  jobDescription: string,
  companyUrl: string
): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append("resumeFile", resumeFile);
  formData.append("linkedInFile", linkedInFile);
  formData.append("jobDescription", jobDescription);
  if (companyUrl) formData.append("companyUrl", companyUrl);

  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Erro na análise: ${res.status} - ${text}`);
  }

  return res.json();
}

// Envia as respostas STAR e gera o currículo otimizado
export async function generateResume(
  request: GenerationRequest
): Promise<GenerationResponse> {
  const res = await fetch(`${API_BASE}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Erro na geração: ${res.status} - ${text}`);
  }

  return res.json();
}

// Monta a URL completa para download de um PDF gerado
export function getPdfDownloadUrl(relativePath: string): string {
  return `${API_BASE}${relativePath}`;
}
