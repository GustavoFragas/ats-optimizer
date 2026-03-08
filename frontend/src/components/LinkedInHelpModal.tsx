// Modal que explica como baixar o LinkedIn em PDF
// 3 passos simples com ícones explicativos
export default function LinkedInHelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="glass-card p-8 max-w-md w-full mx-4 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-white mb-6 text-glow">
          Como baixar seu LinkedIn em PDF?
        </h2>

        <div className="space-y-6">
          <Step
            number={1}
            title="Acesse seu Perfil"
            description='Abra o LinkedIn e clique na sua foto de perfil para ir ao seu perfil.'
          />
          <Step
            number={2}
            title='Clique em "Mais"'
            description='No seu perfil, clique no botão "Mais" (ou "More") logo abaixo da sua foto.'
          />
          <Step
            number={3}
            title="Salvar como PDF"
            description='Selecione "Salvar como PDF" (ou "Save to PDF"). O arquivo será baixado automaticamente.'
          />
        </div>

        <button
          onClick={onClose}
          className="mt-8 w-full btn-neon py-3 text-sm"
        >
          Entendi!
        </button>
      </div>
    </div>
  );
}

function Step({ number, title, description }: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4 items-start">
      <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-accent/20 to-purple-accent/10 border border-cyan-accent/20 flex items-center justify-center">
        <span className="text-cyan-accent font-bold font-mono text-sm">{number}</span>
      </div>
      <div>
        <h3 className="font-semibold text-white text-sm">{title}</h3>
        <p className="text-slate-400 text-xs mt-1 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}
