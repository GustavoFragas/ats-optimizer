import { useState } from "react";
import type { HistoryEntry } from "../services/history";
import { deleteFromHistory } from "../services/history";

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onSelect: (entry: HistoryEntry) => void;
  onHistoryChange: () => void;
}

export default function HistoryPanel({ entries, onSelect, onHistoryChange }: HistoryPanelProps) {
  const [expanded, setExpanded] = useState(false);

  if (entries.length === 0) return null;

  const visible = expanded ? entries : entries.slice(0, 3);

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteFromHistory(id);
    onHistoryChange();
  };

  return (
    <div className="mb-8 animate-fade-in">
      <div className="flex items-center justify-between mb-3 px-1">
        <h3 className="text-xs font-semibold text-cyan-accent/70 uppercase tracking-wider flex items-center gap-2">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Análises Recentes
        </h3>
        {entries.length > 3 && (
          <button
            onClick={() => setExpanded((v) => !v)}
            className="text-xs text-slate-500 hover:text-cyan-accent transition cursor-pointer"
          >
            {expanded ? "Mostrar menos" : `Ver todas (${entries.length})`}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {visible.map((entry) => (
          <div
            key={entry.id}
            onClick={() => onSelect(entry)}
            className="glass-card glass-card-hover p-4 cursor-pointer transition-all group relative overflow-hidden"
          >
            {/* Gradient accent bar */}
            <div className={`absolute top-0 left-0 right-0 h-0.5 ${
              entry.result
                ? "bg-gradient-to-r from-cyan-accent to-purple-accent"
                : "bg-gradient-to-r from-yellow-400 to-orange-400"
            }`} />

            <div className="flex items-start justify-between gap-2 mb-3">
              {/* Status badge */}
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                entry.result
                  ? "bg-cyan-accent/10 text-cyan-accent border border-cyan-accent/20"
                  : "bg-yellow-400/10 text-yellow-400 border border-yellow-400/20"
              }`}>
                {entry.result ? (
                  <><svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>Completa</>
                ) : (
                  <><svg className="w-2.5 h-2.5" fill="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" /></svg>Pendente</>
                )}
              </span>

              <button
                onClick={(e) => handleDelete(e, entry.id)}
                className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all cursor-pointer p-0.5"
                title="Remover"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            {/* Job title */}
            <p className="text-sm font-medium text-slate-200 group-hover:text-white transition leading-snug line-clamp-2 mb-3">
              {entry.jobTitle || "Análise sem título"}
            </p>

            {/* Footer: date + skills */}
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-600">{entry.date}</span>
              <span className="text-slate-500 flex items-center gap-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                {entry.analysis.missingSkills.length} skills
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
