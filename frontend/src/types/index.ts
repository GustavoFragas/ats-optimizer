// Interfaces TypeScript que espelham os models C# do backend
// Garante que front e back falam a mesma língua

export interface AnalysisResponse {
  missingSkills: string[];
  resumeGaps: string[];
  linkedInGaps: string[];
  companyValues: string[];
  atsRedFlagsAnalysis: string;
  jobToxicityCheck: string;
  seniorityRealityCheck: string;
  resumeText: string;
  linkedInText: string;
  jobDescription: string;
}

export interface UserAnswer {
  skill: string;
  starResponse: string;
}

export interface GenerationRequest {
  userAnswers: UserAnswer[];
  originalResumeText: string;
  jobDescription: string;
  companyValues: string[];
}

export interface GenerationResponse {
  gupyCoverLetter: string;
  optimizedResumePdfUrl: string;
  linkedInColdMessage: string;
  microProjects: ProjectSuggestion[];
}

export interface ProjectSuggestion {
  title: string;
  description: string;
  stack: string;
  difficulty: string;
}

// Estados possíveis do fluxo da aplicação
export type AppStatus =
  | "idle"           // Tela inicial, aguardando input
  | "uploading"      // Enviando arquivos para o backend
  | "analyzing"      // IA analisando os dados
  | "awaiting_answers" // Aguardando respostas STAR do usuário
  | "generating"     // IA gerando o currículo e carta
  | "done";          // Resultados prontos

// Estado completo da aplicação
export interface AppState {
  status: AppStatus;
  resumeFile: File | null;
  linkedInFile: File | null;
  jobDescription: string;
  companyUrl: string;
  analysis: AnalysisResponse | null;
  userAnswers: UserAnswer[];
  result: GenerationResponse | null;
  error: string | null;
}
