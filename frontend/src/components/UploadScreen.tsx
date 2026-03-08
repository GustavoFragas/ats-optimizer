import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import LinkedInHelpModal from "./LinkedInHelpModal";

// Logo SVG para o hero da tela de upload
function AtsLogoLarge() {
  return (
    <svg className="w-16 h-16 mx-auto mb-4" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="4" width="24" height="32" rx="3" stroke="url(#logo-grad-u)" strokeWidth="2.2" fill="rgba(0,212,255,0.06)" />
      <line x1="13" y1="13" x2="27" y2="13" stroke="rgba(0,212,255,0.4)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="13" y1="18" x2="24" y2="18" stroke="rgba(0,212,255,0.3)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="13" y1="23" x2="26" y2="23" stroke="rgba(0,212,255,0.3)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="13" y1="28" x2="20" y2="28" stroke="rgba(0,212,255,0.2)" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="5" y1="20" x2="35" y2="20" stroke="url(#scan-grad-u)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="30" cy="30" r="7" fill="#0f0f23" stroke="url(#logo-grad-u)" strokeWidth="1.8" />
      <path d="M26.5 30 L29 32.5 L33.5 27.5" stroke="#00d4ff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <defs>
        <linearGradient id="logo-grad-u" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#00d4ff" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="scan-grad-u" x1="5" y1="20" x2="35" y2="20" gradientUnits="userSpaceOnUse">
          <stop stopColor="rgba(0,212,255,0)" />
          <stop offset="0.5" stopColor="#00d4ff" />
          <stop offset="1" stopColor="rgba(0,212,255,0)" />
        </linearGradient>
      </defs>
    </svg>
  );
}

interface UploadScreenProps {
  onSubmit: (
    resumeFile: File,
    linkedInFile: File,
    jobDescription: string,
    companyUrl: string
  ) => void;
  isLoading: boolean;
  cooldown?: number;
}

// Tela inicial: upload de PDFs + dados da vaga
export default function UploadScreen({ onSubmit, isLoading, cooldown = 0 }: UploadScreenProps) {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [linkedInFile, setLinkedInFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [companyUrl, setCompanyUrl] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [jobImagePreview, setJobImagePreview] = useState<string | null>(null);

  const onDropResume = useCallback((files: File[]) => {
    if (files.length > 0) setResumeFile(files[0]);
  }, []);

  const onDropLinkedIn = useCallback((files: File[]) => {
    if (files.length > 0) setLinkedInFile(files[0]);
  }, []);

  const resumeDropzone = useDropzone({
    onDrop: onDropResume,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const linkedInDropzone = useDropzone({
    onDrop: onDropLinkedIn,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
  });

  const canSubmit = resumeFile && linkedInFile && jobDescription.trim() && !isLoading && cooldown === 0;

  const handleJobImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setJobImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const removeJobImage = () => {
    setJobImagePreview(null);
  };

  const handleSubmit = () => {
    if (canSubmit) {
      onSubmit(resumeFile!, linkedInFile!, jobDescription, companyUrl);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero section */}
      <div className="text-center mb-2">
        <AtsLogoLarge />
        <h2 className="text-3xl font-bold text-white text-glow tracking-tight">
          Upload de Documentos
        </h2>
        <p className="text-slate-400 mt-3 max-w-lg mx-auto text-sm leading-relaxed">
          Envie seu currículo e perfil do LinkedIn em PDF, junto com a descrição da vaga alvo.
        </p>
      </div>

      {/* Grid: 2 dropzones side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Upload Currículo */}
        <div>
          <label className="block text-xs font-semibold text-cyan-accent/70 uppercase tracking-wider mb-2">
            Currículo (PDF)
          </label>
          <div
            {...resumeDropzone.getRootProps()}
            className={`rounded-xl p-6 text-center cursor-pointer transition-all duration-300 ${
              resumeFile ? "dropzone-done" : "dropzone-idle"
            }`}
          >
            <input {...resumeDropzone.getInputProps()} />
            {resumeFile ? (
              <div>
                <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-cyan-accent/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-cyan-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                </div>
                <p className="text-cyan-accent font-medium text-sm truncate">{resumeFile.name}</p>
              </div>
            ) : (
              <div>
                <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-dark-400 flex items-center justify-center">
                  <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                </div>
                <p className="text-slate-500 text-sm">Arraste o PDF aqui ou <span className="text-cyan-accent/80">clique</span></p>
              </div>
            )}
          </div>
        </div>

        {/* Upload LinkedIn */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-cyan-accent/70 uppercase tracking-wider">
              LinkedIn (PDF)
            </label>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="text-xs text-purple-accent/70 hover:text-purple-accent transition cursor-pointer"
            >
              Como baixar?
            </button>
          </div>
          <div
            {...linkedInDropzone.getRootProps()}
            className={`rounded-xl p-6 text-center cursor-pointer transition-all duration-300 ${
              linkedInFile ? "dropzone-done" : "dropzone-idle"
            }`}
          >
            <input {...linkedInDropzone.getInputProps()} />
            {linkedInFile ? (
              <div>
                <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-cyan-accent/10 flex items-center justify-center">
                  <svg className="w-5 h-5 text-cyan-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                </div>
                <p className="text-cyan-accent font-medium text-sm truncate">{linkedInFile.name}</p>
              </div>
            ) : (
              <div>
                <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-dark-400 flex items-center justify-center">
                  <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                </div>
                <p className="text-slate-500 text-sm">Arraste o PDF aqui ou <span className="text-cyan-accent/80">clique</span></p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Descrição da Vaga */}
      <div>
        <label className="block text-xs font-semibold text-cyan-accent/70 uppercase tracking-wider mb-2">
          Descrição da Vaga
        </label>
        <textarea
          value={jobDescription}
          onChange={(e) => setJobDescription(e.target.value)}
          rows={8}
          placeholder="Cole aqui a descrição completa da vaga..."
          className="w-full rounded-xl p-4 text-sm text-slate-200 placeholder-slate-600 bg-dark-800/80 border border-dark-400/50 focus:border-cyan-accent/40 focus:ring-1 focus:ring-cyan-accent/20 outline-none resize-y transition"
        />

        {/* Image upload for job description */}
        <div className="mt-3">
          {jobImagePreview ? (
            <div className="relative inline-block">
              <img
                src={jobImagePreview}
                alt="Foto da vaga"
                className="max-h-48 rounded-lg border border-dark-400/50"
              />
              <button
                onClick={removeJobImage}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white text-xs hover:bg-red-400 transition cursor-pointer"
              >
                ✕
              </button>
              <p className="text-xs text-slate-500 mt-1">Imagem anexada como referência visual</p>
            </div>
          ) : (
            <label className="inline-flex items-center gap-2 text-xs text-slate-500 hover:text-cyan-accent/70 transition cursor-pointer group">
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-dark-400/50 group-hover:border-cyan-accent/30 transition">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                Anexar foto da vaga (opcional)
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleJobImage}
                className="hidden"
              />
            </label>
          )}
        </div>
      </div>

      {/* URL da Empresa */}
      <div>
        <label className="block text-xs font-semibold text-cyan-accent/70 uppercase tracking-wider mb-2">
          URL da Empresa <span className="text-slate-600">(opcional)</span>
        </label>
        <input
          type="url"
          value={companyUrl}
          onChange={(e) => setCompanyUrl(e.target.value)}
          placeholder="https://empresa.com.br/sobre"
          className="w-full rounded-xl p-3 text-sm text-slate-200 placeholder-slate-600 bg-dark-800/80 border border-dark-400/50 focus:border-cyan-accent/40 focus:ring-1 focus:ring-cyan-accent/20 outline-none transition"
        />
      </div>

      {/* Botão de Análise */}
      <button
        onClick={handleSubmit}
        disabled={!canSubmit}
        className="btn-neon w-full py-4 text-lg"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-3">
            <div className="w-5 h-5 spinner-tech" />
            Analisando...
          </span>
        ) : cooldown > 0 ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            Aguarde {cooldown}s para nova análise
          </span>
        ) : (
          <span className="flex items-center justify-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            Analisar Compatibilidade
          </span>
        )}
      </button>

      {showModal && <LinkedInHelpModal onClose={() => setShowModal(false)} />}
    </div>
  );
}
