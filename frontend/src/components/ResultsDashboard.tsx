import { useState, type ReactNode } from "react";
import { getPdfDownloadUrl } from "../services/api";
import type { GenerationResponse, AnalysisResponse } from "../types";

interface ResultsDashboardProps {
  linkedInGaps: string[];
  gupyCoverLetter: string;
  pdfUrl: string;
  analysisData?: AnalysisResponse | null;
  generationData?: GenerationResponse | null;
  onRestart: () => void;
}

// LinkedIn section icons mapping
const sectionIcons: Record<string, ReactNode> = {
  "título": <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" /></svg>,
  "sobre": <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
  "experiência": <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
  "competências": <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>,
  "projetos": <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>,
  "formação": <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5z" /><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5l4-2.222" /></svg>,
};

function getSectionIcon(text: string): ReactNode {
  const lower = text.toLowerCase();
  for (const [key, icon] of Object.entries(sectionIcons)) {
    if (lower.includes(key)) return icon;
  }
  return <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
}

// Tenta agrupar os gaps do LinkedIn por seção (TÍTULO, SOBRE, etc.)
function groupLinkedInGaps(gaps: string[]): { section: string; items: string[] }[] {
  const sectionPattern = /^(?:\*\*)?(?:seção\s*)?(?:\d+[\.\)\-\s]*)?(?:─+\s*)?(título|sobre|experiência|competências|projetos|formação|certificações|recomendações|idiomas|headline|summary)(?:\s*(?:profissional|do linkedin|\/headline))?(?:\*\*)?[\s:─\-]*/i;
  const groups: { section: string; items: string[] }[] = [];
  let current: { section: string; items: string[] } | null = null;

  for (const gap of gaps) {
    const match = gap.match(sectionPattern);
    if (match) {
      const sectionName = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
      const remainder = gap.replace(sectionPattern, "").trim();
      current = { section: sectionName, items: remainder ? [remainder] : [] };
      groups.push(current);
    } else if (current) {
      current.items.push(gap);
    } else {
      // No section header yet — create a general one
      current = { section: "Melhorias Gerais", items: [gap] };
      groups.push(current);
    }
  }

  // If no groups were detected (LLM didn't use section headers), put everything in one group
  if (groups.length === 0 && gaps.length > 0) {
    groups.push({ section: "Melhorias do LinkedIn", items: gaps });
  }

  return groups;
}

// Dashboard de resultados: abas LinkedIn + Gupy + download do PDF
export default function ResultsDashboard({
  linkedInGaps,
  gupyCoverLetter,
  pdfUrl,
  analysisData,
  generationData,
  onRestart,
}: ResultsDashboardProps) {
  const [activeTab, setActiveTab] = useState<"linkedin" | "gupy" | "preview" | "insights">("insights");
  const [checkedItems, setCheckedItems] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Set<number>>(new Set());

  const linkedInGroups = groupLinkedInGaps(linkedInGaps);

  const toggleCheck = (idx: number) => {
    setCheckedItems((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleSection = (sectionIdx: number) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionIdx)) next.delete(sectionIdx);
      else next.add(sectionIdx);
      return next;
    });
  };

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(gupyCoverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-white text-glow tracking-tight">
          Resultados Prontos
        </h2>
        <p className="text-slate-400 mt-2 text-sm">Seu currículo otimizado e melhorias estão prontos.</p>
      </div>

      {/* Botão de Download PDF — CTA Principal */}
      <a
        href={getPdfDownloadUrl(pdfUrl)}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full py-5 btn-neon text-center text-xl rounded-xl"
      >
        <span className="flex items-center justify-center gap-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          Baixar Currículo Otimizado
        </span>
      </a>

      {/* Export buttons row */}
      <div className="flex gap-3">
        {analysisData && (
          <button
            onClick={() => {
              const json = JSON.stringify(analysisData, null, 2);
              const blob = new Blob([json], { type: "application/json" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "ats-analysis.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="flex-1 py-3 glass-card text-slate-400 text-sm font-semibold hover:border-cyan-accent/30 hover:text-cyan-accent transition cursor-pointer flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Exportar JSON
          </button>
        )}
        <button
          onClick={() => {
            const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Melhorias LinkedIn</title></head><body><h1>Melhorias do LinkedIn</h1>${linkedInGaps.map((g) => `<p>• ${g}</p>`).join("")}<h1>Apresentação Gupy</h1><p>${gupyCoverLetter.replace(/\n/g, "<br>")}</p></body></html>`;
            const blob = new Blob([html], { type: "application/msword" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "ats-melhorias.doc";
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="flex-1 py-3 glass-card text-slate-400 text-sm font-semibold hover:border-purple-accent/30 hover:text-purple-accent transition cursor-pointer flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
          Baixar Word
        </button>
      </div>

      {/* Tabs */}
      <div className="flex glass-card p-1 gap-1">
        <button
          onClick={() => setActiveTab("insights")}
          className={`flex-1 py-3 text-center text-sm font-semibold rounded-xl transition-all cursor-pointer ${
            activeTab === "insights"
              ? "bg-gradient-to-r from-cyan-accent/20 to-purple-accent/10 text-cyan-accent border border-cyan-accent/20"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          Insights
        </button>
        <button
          onClick={() => setActiveTab("preview")}
          className={`flex-1 py-3 text-center text-sm font-semibold rounded-xl transition-all cursor-pointer ${
            activeTab === "preview"
              ? "bg-gradient-to-r from-cyan-accent/20 to-purple-accent/10 text-cyan-accent border border-cyan-accent/20"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          PDF
        </button>
        <button
          onClick={() => setActiveTab("linkedin")}
          className={`flex-1 py-3 text-center text-sm font-semibold rounded-xl transition-all cursor-pointer ${
            activeTab === "linkedin"
              ? "bg-gradient-to-r from-cyan-accent/20 to-purple-accent/10 text-cyan-accent border border-cyan-accent/20"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          LinkedIn ({linkedInGaps.length})
        </button>
        <button
          onClick={() => setActiveTab("gupy")}
          className={`flex-1 py-3 text-center text-sm font-semibold rounded-xl transition-all cursor-pointer ${
            activeTab === "gupy"
              ? "bg-gradient-to-r from-cyan-accent/20 to-purple-accent/10 text-cyan-accent border border-cyan-accent/20"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          Gupy
        </button>
      </div>

      {/* Conteúdo das Tabs */}
      {activeTab === "insights" && (
        <div className="space-y-4">
          {/* ATS Red Flags */}
          {analysisData?.atsRedFlagsAnalysis && (
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                <h3 className="text-sm font-bold text-red-400 uppercase tracking-wider">Red Flags ATS</h3>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{analysisData.atsRedFlagsAnalysis}</p>
            </div>
          )}
          {/* Job Toxicity Check */}
          {analysisData?.jobToxicityCheck && (
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <svg className="w-5 h-5 text-yellow-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M20.618 5.984A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                <h3 className="text-sm font-bold text-yellow-400 uppercase tracking-wider">Toxicidade da Vaga</h3>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{analysisData.jobToxicityCheck}</p>
            </div>
          )}
          {/* Seniority Reality Check */}
          {analysisData?.seniorityRealityCheck && (
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <svg className="w-5 h-5 text-cyan-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                <h3 className="text-sm font-bold text-cyan-accent uppercase tracking-wider">Nível de Senioridade</h3>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{analysisData.seniorityRealityCheck}</p>
            </div>
          )}
          {/* LinkedIn Cold Message */}
          {generationData?.linkedInColdMessage && (
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
                <h3 className="text-sm font-bold text-blue-400 uppercase tracking-wider">Mensagem para Recrutador</h3>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{generationData.linkedInColdMessage}</p>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(generationData.linkedInColdMessage);
                }}
                className="mt-3 px-4 py-2 text-xs text-slate-400 glass-card hover:border-blue-400/30 hover:text-blue-400 transition cursor-pointer"
              >
                Copiar mensagem
              </button>
            </div>
          )}
          {/* Micro Projects */}
          {generationData?.microProjects && generationData.microProjects.length > 0 && (
            <div className="glass-card p-5">
              <div className="flex items-center gap-2 mb-3">
                <svg className="w-5 h-5 text-purple-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                <h3 className="text-sm font-bold text-purple-accent uppercase tracking-wider">Mini-Projetos Sugeridos</h3>
              </div>
              <div className="space-y-3">
                {generationData.microProjects.map((project, i) => (
                  <div key={i} className="p-4 rounded-lg bg-dark-600/30 border border-dark-400/20">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-semibold text-white">{project.title}</h4>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                        project.difficulty === "Fácil" ? "bg-green-500/15 text-green-400" :
                        project.difficulty === "Médio" ? "bg-yellow-500/15 text-yellow-400" :
                        "bg-red-500/15 text-red-400"
                      }`}>{project.difficulty}</span>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed mb-2">{project.description}</p>
                    <p className="text-[11px] text-cyan-accent/70"><span className="text-slate-500">Stack:</span> {project.stack}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Empty state */}
          {!analysisData?.atsRedFlagsAnalysis && !analysisData?.jobToxicityCheck && !analysisData?.seniorityRealityCheck && !generationData?.linkedInColdMessage && (
            <div className="glass-card p-8 text-center">
              <p className="text-slate-500 text-sm">Nenhum insight avançado disponível nesta análise.</p>
            </div>
          )}
        </div>
      )}
      {activeTab === "preview" && (
        <div className="glass-card overflow-hidden" style={{ height: "600px" }}>
          <iframe
            src={getPdfDownloadUrl(pdfUrl)}
            title="Pré-visualização do currículo"
            className="w-full h-full border-0"
          />
        </div>
      )}
      {activeTab === "linkedin" && (
        <div className="space-y-4">
          {linkedInGroups.map((group, sectionIdx) => {
            const isCollapsed = collapsedSections.has(sectionIdx);
            const sectionChecked = group.items.filter((_, i) => {
              const globalIdx = linkedInGroups.slice(0, sectionIdx).reduce((acc, g) => acc + g.items.length, 0) + i;
              return checkedItems.has(globalIdx);
            }).length;

            return (
              <div key={sectionIdx} className="glass-card overflow-hidden">
                {/* Section header */}
                <button
                  onClick={() => toggleSection(sectionIdx)}
                  className="w-full flex items-center gap-3 p-4 hover:bg-dark-600/30 transition cursor-pointer"
                >
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-accent/15 to-purple-accent/10 border border-cyan-accent/15 flex items-center justify-center text-cyan-accent">
                    {getSectionIcon(group.section)}
                  </div>
                  <div className="flex-1 text-left">
                    <h4 className="text-sm font-semibold text-white">{group.section}</h4>
                    <p className="text-[11px] text-slate-500">{group.items.length} melhoria{group.items.length !== 1 ? "s" : ""} • {sectionChecked} concluída{sectionChecked !== 1 ? "s" : ""}</p>
                  </div>
                  {/* Progress ring */}
                  {group.items.length > 0 && (
                    <div className="text-xs text-slate-500 mr-2">
                      <span className={sectionChecked === group.items.length ? "text-cyan-accent font-semibold" : ""}>
                        {Math.round((sectionChecked / group.items.length) * 100)}%
                      </span>
                    </div>
                  )}
                  <svg className={`w-4 h-4 text-slate-500 transition-transform ${isCollapsed ? "" : "rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Section items */}
                {!isCollapsed && (
                  <div className="border-t border-dark-400/20 px-4 pb-3 pt-2 space-y-2">
                    {group.items.map((item, i) => {
                      const globalIdx = linkedInGroups.slice(0, sectionIdx).reduce((acc, g) => acc + g.items.length, 0) + i;
                      const isChecked = checkedItems.has(globalIdx);

                      return (
                        <label
                          key={i}
                          className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                            isChecked
                              ? "bg-cyan-accent/5 border border-cyan-accent/15"
                              : "hover:bg-dark-600/20 border border-transparent"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCheck(globalIdx)}
                            className="mt-0.5 h-4 w-4 rounded border-dark-400 accent-cyan-400 flex-shrink-0"
                          />
                          <div className={`text-sm leading-relaxed space-y-1.5 ${
                            isChecked ? "text-cyan-accent/60 line-through" : "text-slate-300"
                          }`}>
                            {item.split(/(?<=\.\s)/).filter(s => s.trim()).map((sentence, si) => (
                              <p key={si}>{sentence.trim()}</p>
                            ))}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <p className="text-xs text-slate-600 text-right px-1">
            {checkedItems.size} de {linkedInGaps.length} concluídas no total
          </p>
        </div>
      )}

      {activeTab === "gupy" && (
        <div className="space-y-4">
          <div className="glass-card p-6">
            <p className="text-slate-300 whitespace-pre-wrap leading-relaxed text-sm">
              {gupyCoverLetter}
            </p>
          </div>
          <button
            onClick={copyToClipboard}
            className="w-full py-3 glass-card text-slate-300 text-sm font-semibold hover:border-cyan-accent/30 hover:text-cyan-accent transition cursor-pointer flex items-center justify-center gap-2"
          >
            {copied ? (
              <>
                <svg className="w-4 h-4 text-cyan-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                Copiado!
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                Copiar para área de transferência
              </>
            )}
          </button>
        </div>
      )}

      {/* Recomeçar */}
      <button
        onClick={onRestart}
        className="w-full py-3 glass-card text-slate-500 text-sm font-semibold hover:border-slate-500/30 hover:text-slate-300 transition cursor-pointer"
      >
        ↻ Analisar outra vaga
      </button>
    </div>
  );
}
