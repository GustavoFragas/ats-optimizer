import { useState } from "react";

export interface AppError {
  id: string;
  message: string;
  timestamp: string;
  type: "error" | "warning";
}

interface ErrorPanelProps {
  errors: AppError[];
  onDismiss: (id: string) => void;
  onClearAll: () => void;
}

export default function ErrorPanel({ errors, onDismiss, onClearAll }: ErrorPanelProps) {
  const [expanded, setExpanded] = useState(true);

  if (errors.length === 0) return null;

  return (
    <div className="glass-card border-red-500/20 bg-red-950/10 p-4 mb-6 animate-fade-in">
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-sm font-semibold text-red-400 cursor-pointer"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          Erros ({errors.length})
          <svg className={`w-3 h-3 transition-transform ${expanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        <button
          onClick={onClearAll}
          className="text-xs text-slate-600 hover:text-slate-400 transition cursor-pointer"
        >
          Limpar tudo
        </button>
      </div>

      {expanded && (
        <div className="space-y-2">
          {errors.map((err) => (
            <div
              key={err.id}
              className={`flex items-start gap-3 p-3 rounded-lg border ${
                err.type === "error"
                  ? "bg-red-950/20 border-red-500/20"
                  : "bg-yellow-950/20 border-yellow-500/20"
              }`}
            >
              <span className={`text-sm mt-0.5 ${err.type === "error" ? "text-red-400" : "text-yellow-400"}`}>
                {err.type === "error" ? "✕" : "⚠"}
              </span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${err.type === "error" ? "text-red-300" : "text-yellow-300"}`}>
                  {err.message}
                </p>
                <p className="text-xs text-slate-600 mt-1">{err.timestamp}</p>
              </div>
              <button
                onClick={() => onDismiss(err.id)}
                className="flex-shrink-0 text-slate-600 hover:text-slate-400 transition cursor-pointer p-1"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
