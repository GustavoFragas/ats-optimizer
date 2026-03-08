import { useState, useCallback, useRef, useEffect } from "react";
import UploadScreen from "./components/UploadScreen";
import StarScreen from "./components/StarScreen";
import ResultsDashboard from "./components/ResultsDashboard";
import HistoryPanel from "./components/HistoryPanel";
import ErrorPanel from "./components/ErrorPanel";
import type { AppError } from "./components/ErrorPanel";
import { analyzeResume, generateResume } from "./services/api";
import { getHistory, saveToHistory } from "./services/history";
import { createAppError } from "./services/errorTranslator";
import { useTheme } from "./ThemeContext";
import type { HistoryEntry } from "./services/history";
import type { AppState, UserAnswer } from "./types";

// Logo SVG do ATS Optimizer — documento com linhas de escaneamento
function AtsLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Documento */}
      <rect x="8" y="4" width="24" height="32" rx="3" stroke="url(#logo-grad)" strokeWidth="2.2" fill="rgba(0,212,255,0.06)" />
      {/* Linhas do documento */}
      <line x1="13" y1="13" x2="27" y2="13" stroke="rgba(0,212,255,0.4)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="13" y1="18" x2="24" y2="18" stroke="rgba(0,212,255,0.3)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="13" y1="23" x2="26" y2="23" stroke="rgba(0,212,255,0.3)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="13" y1="28" x2="20" y2="28" stroke="rgba(0,212,255,0.2)" strokeWidth="1.5" strokeLinecap="round" />
      {/* Scan beam horizontal */}
      <line x1="5" y1="20" x2="35" y2="20" stroke="url(#scan-grad)" strokeWidth="1.8" strokeLinecap="round" />
      {/* Checkmark circle */}
      <circle cx="30" cy="30" r="7" fill="#0f0f23" stroke="url(#logo-grad)" strokeWidth="1.8" />
      <path d="M26.5 30 L29 32.5 L33.5 27.5" stroke="#00d4ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <defs>
        <linearGradient id="logo-grad" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00d4ff" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="scan-grad" x1="5" y1="20" x2="35" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor="rgba(0,212,255,0)" />
          <stop offset="0.5" stopColor="#00d4ff" />
          <stop offset="1" stopColor="rgba(0,212,255,0)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const initialState: AppState = {
  status: "idle",
  resumeFile: null,
  linkedInFile: null,
  jobDescription: "",
  companyUrl: "",
  analysis: null,
  userAnswers: [],
  result: null,
  error: null,
};

export default function App() {
  const [state, setState] = useState<AppState>(initialState);
  const [history, setHistory] = useState<HistoryEntry[]>(getHistory());
  const [errors, setErrors] = useState<AppError[]>([]);
  const { theme, toggleTheme } = useTheme();
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cooldown timer effect
  useEffect(() => {
    if (cooldown > 0 && !cooldownRef.current) {
      cooldownRef.current = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            if (cooldownRef.current) clearInterval(cooldownRef.current);
            cooldownRef.current = null;
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
      cooldownRef.current = null;
    };
  }, [cooldown > 0]);

  const refreshHistory = useCallback(() => setHistory(getHistory()), []);

  const addError = useCallback((rawMsg: string, type: "error" | "warning" = "error") => {
    setErrors((prev) => [createAppError(rawMsg, type), ...prev].slice(0, 10));
  }, []);

  const dismissError = useCallback((id: string) => {
    setErrors((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearAllErrors = useCallback(() => setErrors([]), []);

  // Restaurar uma análise do histórico
  const handleSelectHistory = (entry: HistoryEntry) => {
    setState({
      ...initialState,
      status: entry.result ? "done" : "awaiting_answers",
      analysis: entry.analysis,
      jobDescription: entry.analysis.jobDescription,
      result: entry.result,
    });
  };

  // Passo 1: Enviar documentos para análise
  const handleAnalyze = async (
    resumeFile: File,
    linkedInFile: File,
    jobDescription: string,
    companyUrl: string
  ) => {
    setState((s) => ({
      ...s,
      status: "analyzing",
      resumeFile,
      linkedInFile,
      jobDescription,
      companyUrl,
      error: null,
    }));

    try {
      const analysis = await analyzeResume(resumeFile, linkedInFile, jobDescription, companyUrl);
      setState((s) => ({
        ...s,
        analysis,
        status: analysis.missingSkills.length > 0 ? "awaiting_answers" : "generating",
      }));

      // Salvar análise no histórico
      saveToHistory(analysis, null);
      refreshHistory();
      setCooldown(60); // 60s cooldown after analysis

      // Se não tem skills faltando, já gera o resultado
      if (analysis.missingSkills.length === 0) {
        await handleGenerate([], analysis.companyValues);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro desconhecido";
      addError(msg);
      setState((s) => ({
        ...s,
        status: "idle",
        error: null,
      }));
    }
  };

  // Passo 2: Gerar currículo com as respostas STAR
  const handleGenerate = async (answers: UserAnswer[], companyValues?: string[]) => {
    setState((s) => ({ ...s, status: "generating", userAnswers: answers }));

    try {
      const result = await generateResume({
        userAnswers: answers,
        originalResumeText: state.analysis?.resumeText ?? "",
        jobDescription: state.analysis?.jobDescription ?? "",
        companyValues: companyValues ?? state.analysis?.companyValues ?? [],
      });
      setState((s) => ({ ...s, result, status: "done" }));
      // Atualizar histórico com resultado
      if (state.analysis) {
        saveToHistory(state.analysis, result);
        refreshHistory();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro desconhecido";
      addError(msg);
      setState((s) => ({
        ...s,
        status: "awaiting_answers",
        error: null,
      }));
    }
  };

  // Recomeçar do zero
  const handleRestart = () => setState(initialState);

  return (
    <div className="relative min-h-screen flex flex-col z-10">
      {/* Header */}
      <header className="glass-card border-x-0 border-t-0 rounded-none sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <AtsLogo className="w-9 h-9" />
            <h1 className="text-lg font-bold tracking-tight text-white">
              ATS<span className="text-cyan-accent">Optimizer</span>
            </h1>
          </div>

          <span className="text-xs text-slate-500 ml-auto hidden sm:block tracking-wide uppercase">
            Currículo otimizado para robôs e humanos
          </span>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-slate-400 hover:text-cyan-accent hover:bg-dark-600/30 transition cursor-pointer"
            title={theme === "dark" ? "Modo claro" : "Modo escuro"}
          >
            {theme === "dark" ? (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
            )}
          </button>

          {/* Error indicator badge */}
          {errors.length > 0 && (
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold hover:bg-red-500/20 transition cursor-pointer"
              title="Ver erros"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
              {errors.length}
            </button>
          )}
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-10">
        {/* Painel de Erros */}
        <ErrorPanel
          errors={errors}
          onDismiss={dismissError}
          onClearAll={clearAllErrors}
        />

        {/* Tela 1: Upload */}
        {(state.status === "idle" || state.status === "analyzing") && (
          <>
            <HistoryPanel
              entries={history}
              onSelect={handleSelectHistory}
              onHistoryChange={refreshHistory}
            />
            <UploadScreen
              onSubmit={handleAnalyze}
              isLoading={state.status === "analyzing"}
              cooldown={cooldown}
            />
          </>
        )}

        {/* Tela 2: Perguntas STAR */}
        {state.status === "awaiting_answers" && state.analysis && (
          <StarScreen
            missingSkills={state.analysis.missingSkills}
            onSubmit={(answers) => handleGenerate(answers)}
            onBack={handleRestart}
            isLoading={false}
          />
        )}

        {/* Loading: Gerando */}
        {state.status === "generating" && (
          <div className="text-center py-24 animate-fade-in">
            <div className="w-16 h-16 spinner-tech mx-auto mb-6" />
            <h2 className="text-xl font-bold text-white text-glow">Gerando seu currículo otimizado...</h2>
            <p className="text-slate-400 mt-3 text-sm">A IA está trabalhando no seu novo currículo ATS-Friendly</p>
            <div className="flex justify-center gap-2 mt-6">
              <span className="w-2 h-2 rounded-full bg-cyan-accent" style={{animation: 'pulse-dot 1.4s ease-in-out infinite'}} />
              <span className="w-2 h-2 rounded-full bg-cyan-accent" style={{animation: 'pulse-dot 1.4s ease-in-out 0.2s infinite'}} />
              <span className="w-2 h-2 rounded-full bg-cyan-accent" style={{animation: 'pulse-dot 1.4s ease-in-out 0.4s infinite'}} />
            </div>
          </div>
        )}

        {/* Tela 3: Resultados */}
        {state.status === "done" && state.result && state.analysis && (
          <ResultsDashboard
            linkedInGaps={state.analysis.linkedInGaps}
            gupyCoverLetter={state.result.gupyCoverLetter}
            pdfUrl={state.result.optimizedResumePdfUrl}
            analysisData={state.analysis}
            generationData={state.result}
            onRestart={handleRestart}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="text-center py-6 text-xs text-slate-600 tracking-wide">
        <span className="text-cyan-accent/50">ATS Optimizer</span> — Ética acima de tudo. Sem invenções, sem alucinações.
      </footer>
    </div>
  );
}
