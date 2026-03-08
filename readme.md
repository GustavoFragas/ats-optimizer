# ATS Optimizer

> **Transforme qualquer currículo em uma aplicação cirúrgica, personalizada para a vaga e 100% legível para robôs de recrutamento — sem inventar uma linha sequer.**

---

## Sobre o Projeto

### O Problema

Mais de 75% dos currículos são descartados automaticamente por sistemas ATS (Applicant Tracking System) antes de chegarem a um humano. Isso acontece por dois motivos principais: formatação inadequada que os robôs não conseguem ler, e ausência das palavras-chave exatas da vaga.

Além disso, candidatos travam na hora de preencher os campos de "Apresentação" em plataformas como Gupy, perdendo uma chance valiosa de demonstrar fit cultural.

As ferramentas de IA genéricas existentes "melhoram" currículos **inventando** habilidades e resultados — o que pode destruir a credibilidade do candidato em uma entrevista técnica.

### A Solução

O ATS Optimizer resolve esses três problemas de forma integrada e ética:

1. Você envia seu currículo, seu LinkedIn e a descrição da vaga
2. A IA identifica as lacunas entre o que você tem e o que a vaga exige
3. Em vez de inventar, o sistema **entrevista você** usando o método STAR sobre as habilidades faltantes
4. Você recebe: currículo ATS-friendly em PDF, plano de ação para o LinkedIn e carta de apresentação alinhada com os valores da empresa

**O diferencial central é a honestidade:** nenhum dado pessoal é alterado, nenhuma experiência é fabricada. O que está no seu currículo permanece intacto — apenas melhorado e reposicionado.

---

## Sobre a Construção

Este projeto foi desenvolvido com uso intenso de **GitHub Copilot (Claude Sonnet 4.6)** como par de programação. Toda a arquitetura do backend em C# e do frontend em React foi implementada através de uma colaboração direta entre o desenvolvedor e a IA ao longo de múltiplos ciclos de desenvolvimento e refinamento.

**O que o desenvolvedor trouxe:**

- A ideia original do produto e a identificação do problema que ele resolve
- A definição de cada funcionalidade, fluxo de usuário e UX
- A tomada de decisão constante sobre o que construir, o que manter e o que descartar
- Múltiplos ciclos de teste com dados reais (CV real + descrições de vagas reais)
- A identificação e reporte de todos os bugs encontrados durante os testes, com contexto preciso para a correção
- A direção criativa do design, tema visual e identidade do produto
- O refinamento contínuo dos prompts de IA para garantir respostas precisas e sem alucinação

**O que a IA executou:**

- Scaffolding completo do projeto (frontend + backend) a partir das especificações
- Implementação de todos os componentes, serviços e endpoints
- Diagnóstico e correção de bugs técnicos (rate limits, binding de FormData, interpolação de strings em C#, compatibilidade com React 19)
- Refatorações e melhorias incrementais ao longo de múltiplos ciclos de feedback

Esse modelo de trabalho — **humano como arquiteto de produto, IA como engenheiro de execução** — é exatamente como equipes modernas operam com ferramentas de AI-assisted development.

---

## Stack Técnica

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + Vite 7 + TypeScript |
| Estilização | TailwindCSS v4 |
| Backend | C# .NET 10 Minimal API |
| Leitura de PDF | UglyToad.PdfPig |
| Geração de PDF | QuestPDF |
| LLM | Groq API (llama-3.3-70b-versatile) |
| Web Scraping | HtmlAgilityPack |
| Persistência local | localStorage |

---

## Funcionalidades

### Upload e Análise

- Upload de currículo e perfil LinkedIn em PDF via drag-and-drop
- Textarea para colar a descrição da vaga
- **Upload de imagem da vaga** — suporte a fotos de posts de vagas (screenshots, prints, etc.)
- Campo opcional para URL da empresa, que é scraped para extrair valores culturais
- Análise via LLM que identifica: skills faltantes, gaps no currículo e oportunidades de melhoria no LinkedIn

### Método STAR

- Para cada skill que a vaga exige e que não está no currículo, o sistema abre um card individualizado pedindo uma história no formato STAR (Situação, Tarefa, Ação, Resultado)
- Checkbox **"Não possuo esse conhecimento"** que exclui a skill da geração sem penalizar o restante
- Barra de progresso visual por número de skills respondidas
- Botão de voltar para corrigir os uploads sem perder o fluxo

### Resultados

- **Pré-visualização inline do PDF** gerado, diretamente no browser, sem precisar baixar
- **Currículo PDF ATS-friendly** — documento limpo, texto puro, hierarquizado, lido por qualquer sistema de RH
- **Aba Insights** com análises avançadas:
  - **Red Flags ATS** — diagnóstico de problemas de formatação que fazem robôs rejeitarem o currículo
  - **Toxicidade da Vaga** — alerta sobre sinais de red flag na descrição da vaga (requisitos abusivos, acúmulo de funções, etc.)
  - **Nível de Senioridade** — comparação realista entre o perfil do candidato e o que a vaga realmente exige
  - **Mensagem para Recrutador** — mensagem fria personalizada para LinkedIn, pronta para copiar e enviar
  - **Mini-Projetos Sugeridos** — 2-3 projetos rápidos que o candidato pode construir para preencher gaps de skills, com stack e nível de dificuldade
- **Melhorias do LinkedIn** organizadas em seções colapsáveis (Título, Sobre, Experiência, Competências, Projetos, Formação) com ícone por área e porcentagem de conclusão por seção
- **Carta de apresentação Gupy** — texto moldado para os valores da empresa, com botão de copiar
- **Exportar JSON** — backup completo da análise
- **Baixar Word** — melhorias do LinkedIn + carta de apresentação em formato .doc

### Histórico

- Histórico persistido em localStorage com até 20 análises
- Grid de cards com badge de status (Completa / Pendente), título da vaga e contagem de skills
- Clique em qualquer entrada restaura a análise completa instantaneamente

### Segurança e Resiliência

- **Rate limiting por IP** — 3 requisições a cada 15 minutos por endpoint de IA, retorna HTTP 429 com Retry-After
- **Limite de upload** — 5 MB máximo por requisição (Kestrel)
- **Validação de PDF** — magic number `%PDF-` verificado antes de processar qualquer arquivo
- **Truncamento de input** — descrição da vaga limitada a 10.000 caracteres para proteger o contexto da IA
- **Timeouts de HttpClient** — 45s para chamadas ao LLM, 5s para scraping de empresa
- **Validação de URL** — scraper aceita apenas esquemas `http`/`https` (proteção contra SSRF)
- **Anti-alucinação reforçada** — regras explícitas nos prompts proibindo fabricação de dados

### UX e Interface

- Design dark tech com glassmorphism, grid animado e paleta ciano/roxo
- **Toggle dark/light mode** com persistência no localStorage
- **Favicon SVG personalizado** com o logotipo do projeto
- **Rate limiter visual** — countdown de 60 segundos após cada análise para evitar erros 429
- **Indicador de erros no header** — badge vermelho sempre visível com contagem de erros
- **Painel de erros** com mensagens traduzidas para português, dismissível individualmente ou em lote

---

## Arquitetura

```
ATS OPTIMIZER/
├── frontend/
│   ├── src/
│   │   ├── App.tsx                    # Orquestrador principal, state machine do fluxo
│   │   ├── ThemeContext.tsx           # Provedor de tema dark/light
│   │   ├── components/
│   │   │   ├── UploadScreen.tsx       # Tela 1: uploads e inputs
│   │   │   ├── StarScreen.tsx         # Tela 2: entrevista STAR
│   │   │   ├── ResultsDashboard.tsx   # Tela 3: resultados com 4 abas (Insights, PDF, LinkedIn, Gupy)
│   │   │   ├── HistoryPanel.tsx       # Histórico de análises
│   │   │   ├── ErrorPanel.tsx         # Notificações de erro
│   │   │   └── LinkedInHelpModal.tsx  # Modal de instruções
│   │   ├── services/
│   │   │   ├── api.ts                 # Comunicação com o backend
│   │   │   ├── history.ts             # Persistência localStorage
│   │   │   └── errorTranslator.ts     # Tradução de erros para PT-BR
│   │   └── types/index.ts             # Interfaces TypeScript
│   └── public/favicon.svg
│
└── backend/
    ├── Program.cs           # Endpoints + rate limiting + validação de input
    ├── Models/              # DTOs: Analysis, Generation, ProjectSuggestion, StructuredResume
    └── Services/
        ├── LlmService.cs            # Prompts de análise e reescrita com anti-alucinação reforçada
        ├── PdfReaderService.cs      # Extração de texto com validação de magic number
        ├── PdfGeneratorService.cs   # Geração do currículo ATS em PDF
        └── CompanyScraperService.cs # Scraping com validação de URL e timeout
```

### Fluxo de Dados

```
[Upload PDFs + Descrição da Vaga]
            |
    POST /api/analyze
      ├── PdfReaderService      → extrai texto dos dois PDFs
      ├── CompanyScraperService → extrai valores da empresa (opcional)
      └── LlmService            → identifica gaps, red flags ATS, toxicidade da vaga, fit de senioridade
            |
    [Tela STAR — coleta histórias do usuário por skill]
            |
    POST /api/generate
      ├── LlmService            → reescreve currículo + carta Gupy + mensagem fria + mini-projetos
      └── PdfGeneratorService   → gera PDF ATS-friendly
            |
    [ResultsDashboard — Insights | PDF | LinkedIn | Gupy | Export]
```

---

## Como Executar

### Pré-requisitos

- Node.js 18+
- .NET SDK 10.0+
- Chave de API Groq (gratuita em console.groq.com)

### Backend

```bash
cd backend
# Abra appsettings.json e configure:
# "ApiKey": "gsk_SUA_CHAVE_AQUI"
dotnet run --urls="http://localhost:5000"
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Acesse http://localhost:5173
```

---

## Decisões Técnicas

| Decisão | Motivo |
|---|---|
| HttpRequest + ReadFormAsync no /api/analyze | .NET Minimal APIs não fazem bind automático de IFormFile + string no mesmo endpoint |
| Duplo cifrão em raw strings C# | Necessário para interpolar JSON com chaves sem escapar manualmente |
| Groq como provider LLM | Latência baixa e tier gratuito generoso; API compatível com OpenAI SDK |
| QuestPDF (licença Community) | Geração programática de PDFs tipograficamente corretos, sem dependências de Office |
| Prompts com regras explícitas contra fabricação | Instrução explícita: dados pessoais copiados exatamente, sem inventar empresas ou cargos |
| ReactNode no lugar de JSX.Element | Compatibilidade com o novo JSX transform do React 19 |
| Rate limiting por IP (FixedWindow) | Protege a API Groq contra abuso sem complexidade de infra |
| Validação de magic number no PDF | Previne upload de arquivos maliciosos disfarçados de PDF |
| Truncamento de input a 10K chars | Protege o contexto do LLM e evita timeouts em vagas gigantes |
