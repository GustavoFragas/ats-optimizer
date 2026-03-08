import type { AnalysisResponse, GenerationResponse } from "../types";

export interface HistoryEntry {
  id: string;
  date: string;
  jobTitle: string; // Primeiras palavras da descrição da vaga
  analysis: AnalysisResponse;
  result: GenerationResponse | null;
}

const STORAGE_KEY = "ats-optimizer-history";

// Extrai um título curto da descrição da vaga (primeiras ~60 chars)
function extractJobTitle(jobDescription: string): string {
  const firstLine = jobDescription.split("\n")[0].trim();
  if (firstLine.length <= 60) return firstLine;
  return firstLine.slice(0, 57) + "...";
}

export function getHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as HistoryEntry[];
  } catch {
    return [];
  }
}

export function saveToHistory(
  analysis: AnalysisResponse,
  result: GenerationResponse | null
): HistoryEntry {
  const entry: HistoryEntry = {
    id: crypto.randomUUID(),
    date: new Date().toLocaleString("pt-BR"),
    jobTitle: extractJobTitle(analysis.jobDescription),
    analysis,
    result,
  };
  const history = getHistory();
  history.unshift(entry); // mais recente primeiro
  // Manter no máximo 20 entradas
  if (history.length > 20) history.pop();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return entry;
}

export function deleteFromHistory(id: string): void {
  const history = getHistory().filter((e) => e.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
}
