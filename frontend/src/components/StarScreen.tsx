import { useState } from "react";
import type { UserAnswer } from "../types";

interface StarScreenProps {
  missingSkills: string[];
  onSubmit: (answers: UserAnswer[]) => void;
  onBack: () => void;
  isLoading: boolean;
}

// Tela de perguntas STAR: para cada skill faltando, pede uma história do usuário
export default function StarScreen({ missingSkills, onSubmit, onBack, isLoading }: StarScreenProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(
    Object.fromEntries(missingSkills.map((s) => [s, ""]))
  );
  const [noKnowledge, setNoKnowledge] = useState<Set<string>>(new Set());

  const handleChange = (skill: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [skill]: value }));
  };

  const handleSkip = (skill: string) => {
    setAnswers((prev) => ({ ...prev, [skill]: "" }));
  };

  const toggleNoKnowledge = (skill: string) => {
    setNoKnowledge((prev) => {
      const next = new Set(prev);
      if (next.has(skill)) {
        next.delete(skill);
      } else {
        next.add(skill);
        // Limpa a resposta quando marca "não possuo"
        setAnswers((a) => ({ ...a, [skill]: "" }));
      }
      return next;
    });
  };

  const handleSubmit = () => {
    const userAnswers: UserAnswer[] = missingSkills
      .filter((skill) => !noKnowledge.has(skill) && answers[skill]?.trim())
      .map((skill) => ({
        skill,
        starResponse: answers[skill].trim(),
      }));
    onSubmit(userAnswers);
  };

  const answeredCount = missingSkills.filter(
    (s) => noKnowledge.has(s) || answers[s]?.trim()
  ).length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-slate-500 hover:text-cyan-accent transition cursor-pointer group"
      >
        <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
        Voltar para upload
      </button>

      <div className="text-center">
        <h2 className="text-3xl font-bold text-white text-glow tracking-tight">
          Habilidades Faltando
        </h2>
        <p className="text-slate-400 mt-3 max-w-lg mx-auto text-sm leading-relaxed">
          Encontramos <span className="text-cyan-accent font-semibold">{missingSkills.length}</span> habilidades que a vaga exige
          mas não encontramos no seu currículo.
        </p>
        <div className="mt-4 glass-card inline-block px-4 py-2 text-xs text-slate-300">
          💡 Use o método STAR: <span className="text-cyan-accent">S</span>ituação → <span className="text-cyan-accent">T</span>arefa → <span className="text-cyan-accent">A</span>ção → <span className="text-cyan-accent">R</span>esultado
        </div>
      </div>

      {/* Progresso */}
      <div className="space-y-2">
        <div className="h-1.5 rounded-full bg-dark-500 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-accent to-purple-accent transition-all duration-500"
            style={{ width: `${(answeredCount / missingSkills.length) * 100}%` }}
          />
        </div>
        <p className="text-xs text-slate-500 text-right">
          {answeredCount} de {missingSkills.length} respondidas
        </p>
      </div>

      {/* Formulário dinâmico para cada skill */}
      <div className="space-y-5">
        {missingSkills.map((skill, idx) => (
          <div key={skill} className={`glass-card glass-card-hover p-6 transition-all duration-300 ${noKnowledge.has(skill) ? "opacity-60" : ""}`}>
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-white text-sm">
                <span className="text-cyan-accent font-mono">#{idx + 1}</span>{" "}
                <span className="ml-1">{skill}</span>
              </h3>
              {!noKnowledge.has(skill) && answers[skill]?.trim() && (
                <button
                  type="button"
                  onClick={() => handleSkip(skill)}
                  className="text-xs text-red-400/60 hover:text-red-400 transition cursor-pointer"
                >
                  Limpar
                </button>
              )}
            </div>

            {/* Checkbox "Não possuo esse conhecimento" */}
            <label className="flex items-center gap-2 mb-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={noKnowledge.has(skill)}
                onChange={() => toggleNoKnowledge(skill)}
                className="h-4 w-4 rounded border-dark-400 accent-purple-accent"
              />
              <span className="text-xs text-slate-500 group-hover:text-slate-400 transition">
                Não possuo esse conhecimento
              </span>
            </label>

            {!noKnowledge.has(skill) && (
              <>
                <p className="text-slate-500 text-xs mb-3">
                  A vaga pede <strong className="text-slate-400">{skill}</strong>. Conte uma situação em que usou, o que fez e o resultado.
                </p>
                <textarea
                  value={answers[skill] || ""}
                  onChange={(e) => handleChange(skill, e.target.value)}
                  rows={4}
                  placeholder="Ex: No projeto X, precisei usar essa skill para resolver [problema]. Implementei [solução] e o resultado foi [resultado concreto]..."
                  className="w-full rounded-lg p-3 text-sm text-slate-200 placeholder-slate-600 bg-dark-800/60 border border-dark-400/40 focus:border-cyan-accent/40 focus:ring-1 focus:ring-cyan-accent/20 outline-none resize-y transition"
                />
              </>
            )}

            {noKnowledge.has(skill) && (
              <p className="text-xs text-slate-600 italic">
                Essa habilidade não será incluída no currículo otimizado.
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Botão de envio */}
      <button
        onClick={handleSubmit}
        disabled={isLoading}
        className="btn-neon w-full py-4 text-lg"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-3">
            <div className="w-5 h-5 spinner-tech" />
            Gerando currículo otimizado...
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            Salvar Respostas e Gerar Currículo
          </span>
        )}
      </button>
    </div>
  );
}
