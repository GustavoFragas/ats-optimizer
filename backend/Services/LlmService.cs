using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using AtsApi.Models;

namespace AtsApi.Services;

// Serviço que se comunica com a API da OpenAI (interface abstrata para trocar por Anthropic/Gemini)
// Para trocar de provedor, basta alterar o endpoint e o formato do body
public class LlmService
{
    private readonly HttpClient _httpClient;
    private readonly string _apiKey;
    private readonly string _model;
    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public LlmService(HttpClient httpClient, IConfiguration config)
    {
        _httpClient = httpClient;
        _apiKey = config["Llm:ApiKey"] ?? "";
        _model = config["Llm:Model"] ?? "gpt-4o";
        _httpClient.BaseAddress = new Uri(config["Llm:BaseUrl"] ?? "https://api.openai.com/");
        _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _apiKey);
    }

    // ── Prompt 1: Análise de Gaps ──────────────────────────────────────────
    // Compara currículo, LinkedIn e vaga. Retorna JSON do AnalysisResponse.
    public async Task<AnalysisResponse> AnalyzeGapsAsync(string resumeText, string linkedInText, string jobDescription)
    {
        var prompt = $$"""
            Você é um consultor de carreira especialista em ATS (Applicant Tracking Systems) e LinkedIn.
            
            Analise os 3 textos abaixo e retorne APENAS um JSON válido (sem markdown, sem ```json), com esta estrutura exata.
            ATENÇÃO: TODOS os 7 campos abaixo são OBRIGATÓRIOS. Gere os 3 campos de texto PRIMEIRO, depois os arrays.
            {
              "atsRedFlagsAnalysis": "OBRIGATÓRIO: diagnóstico de 3-5 frases sobre problemas ATS no currículo",
              "jobToxicityCheck": "OBRIGATÓRIO: análise de 2-4 frases sobre sinais de alerta na vaga",
              "seniorityRealityCheck": "OBRIGATÓRIO: avaliação de 2-4 frases sobre compatibilidade de nível",
              "missingSkills": ["skill1", "skill2"],
              "resumeGaps": ["ação direta 1", "ação direta 2"],
              "linkedInGaps": ["instrução detalhada 1", "instrução detalhada 2"],
              "companyValues": []
            }
            
            Regras importantes:
            - NÃO invente experiências que o candidato não tem
            - NÃO use porcentagens de match
            - NÃO alucine dados que não existem nos textos fornecidos
            - missingSkills: liste APENAS as hard skills que a vaga exige e que NÃO aparecem no currículo
            - resumeGaps: liste ações diretas e específicas para melhorar o currículo para essa vaga
            
            REGRA ANTI-ALUCINAÇÃO: Baseie-se EXCLUSIVAMENTE nos textos fornecidos. Se uma informação não está nos textos, NÃO a invente.
            
            NOVOS CAMPOS OBRIGATÓRIOS:
            - atsRedFlagsAnalysis: Analise o currículo e identifique problemas comuns que fazem ATS rejeitá-lo (ex: formatação com tabelas/colunas, uso de imagens, cabeçalhos não-padrão, falta de palavras-chave, gaps temporais inexplicados, uso excessivo de jargão genérico). Dê um diagnóstico completo em 3-5 frases.
            - jobToxicityCheck: Analise a descrição da vaga e identifique sinais de alerta (ex: requisitos excessivos para o nível, salário não mencionado, "ninja/rockstar", acúmulo de funções, requisitos contraditórios). Se a vaga parecer razoável, diga isso. Seja honesto e direto em 2-4 frases.
            - seniorityRealityCheck: Compare o nível de experiência do candidato com o que a vaga realmente exige. O candidato está acima, abaixo ou no nível? A vaga pede "pleno" mas quer "sênior"? Avalie realisticamente em 2-4 frases.
            
            REGRAS PARA linkedInGaps (MUITO IMPORTANTE):
            Cada item de linkedInGaps deve ser uma instrução DETALHADA e PRÁTICA com passo a passo de como fazer a mudança no LinkedIn.
            Inclua melhorias para TODAS as seções relevantes: Título, Sobre, Experiência, Competências, Formação, Certificações, Projetos.
            
            Exemplos de formato correto:
            - "COMPETÊNCIAS: Adicione 'React.js' como competência. Vá em seu perfil > clique em 'Adicionar seção do perfil' > 'Competências' > digite 'React.js' e confirme. Peça para 3 colegas validarem essa competência."
            - "TÍTULO: Altere seu título de 'Desenvolvedor' para 'Desenvolvedor Front-End | React | TypeScript'. Clique no ícone de lápis ao lado do seu nome, edite o campo 'Título' e salve."
            - "SOBRE: Reescreva a seção Sobre incluindo palavras-chave da vaga. Clique no ícone de lápis na seção 'Sobre', e inclua um parágrafo mencionando: [tecnologias da vaga]. Mantenha em até 2600 caracteres."
            - "EXPERIÊNCIA: Na experiência em [empresa X], adicione os bullet points: [bullet 1], [bullet 2]. Clique em 'Experiência' > ícone de lápis na experiência desejada > campo 'Descrição'."
            
            Cada instrução DEVE conter: (1) QUAL seção mudar, (2) O QUE mudar exatamente, (3) COMO fazer no LinkedIn passo a passo.
            Gere no mínimo 5 instruções cobrindo diferentes seções do perfil.
            
            - companyValues: deixe array vazio (será preenchido por outro serviço)
            
            === CURRÍCULO ===
            {{resumeText}}
            
            === LINKEDIN ===
            {{linkedInText}}
            
            === DESCRIÇÃO DA VAGA ===
            {{jobDescription}}
            """;

        var json = await SendChatAsync(prompt);
        return JsonSerializer.Deserialize<AnalysisResponse>(json, JsonOpts) ?? new AnalysisResponse();
    }

    // ── Prompt 2: Reescrita do Currículo + Carta Gupy ─────────────────────
    // Recebe os dados do candidato e gera o currículo otimizado + carta
    public async Task<LlmRewriteResponse> RewriteResumeAsync(
        string originalResumeText,
        string jobDescription,
        List<string> companyValues,
        List<UserAnswer> userAnswers)
    {
        var answersBlock = new StringBuilder();
        foreach (var a in userAnswers)
        {
            if (!string.IsNullOrWhiteSpace(a.StarResponse))
                answersBlock.AppendLine($"- {a.Skill}: {a.StarResponse}");
        }

        var valuesBlock = string.Join(", ", companyValues);

        var prompt = $$"""
            Você é um consultor de carreira especialista em ATS. Sua tarefa é tripla:
            
            1. REESCREVER o currículo abaixo, otimizando-o para a vaga descrita.
            2. ESCREVER uma carta de apresentação de 3 parágrafos para a plataforma Gupy.
            3. GERAR uma mensagem fria para LinkedIn e sugestões de micro-projetos.
            
            REGRAS ABSOLUTAS (VIOLAÇÃO = FALHA TOTAL):
            - TODOS os dados pessoais (nome, email, telefone, localização, LinkedIn) devem ser COPIADOS EXATAMENTE do currículo original. NÃO invente nenhum dado.
            - TODAS as experiências profissionais devem vir do currículo original. NÃO invente empresas, cargos ou períodos.
            - TODA a formação acadêmica deve vir do currículo original. NÃO invente instituições ou cursos.
            - Os bullet points das experiências podem ser MELHORADOS e REESCRITOS com foco em resultados, mas devem ser baseados nas informações reais.
            - Se o usuário forneceu respostas STAR sobre habilidades extras, incorpore-as como bullet points nas experiências mais relevantes.
            - A seção skills deve combinar as skills do currículo original COM as skills da vaga que o candidato demonstrou ter.
            - Certificações e idiomas devem vir EXATAMENTE do currículo original.
            - NÃO adicione experiências, certificações ou formações fictícias.
            - O resumo profissional deve ser reescrito focando em palavras-chave da vaga, mas baseado no perfil real.
            
            REGRA ANTI-ALUCINAÇÃO: Baseie-se EXCLUSIVAMENTE nos textos fornecidos. Se algo não está no currículo original, NÃO invente.
            
            Retorne APENAS um JSON válido (sem markdown, sem ```json) com esta estrutura:
            {
              "resume": {
                "fullName": "copie do currículo original",
                "email": "copie do currículo original",
                "phone": "copie do currículo original",
                "location": "copie do currículo original",
                "linkedInUrl": "copie do currículo original",
                "professionalSummary": "reescreva baseado no perfil real + palavras-chave da vaga",
                "experiences": [
                  {
                    "jobTitle": "cargo real do currículo",
                    "company": "empresa real do currículo",
                    "period": "período real do currículo",
                    "bulletPoints": ["bullet otimizado baseado em dados reais"]
                  }
                ],
                "education": [
                  {
                    "degree": "curso real do currículo",
                    "institution": "instituição real do currículo",
                    "period": "período real do currículo"
                  }
                ],
                "skills": ["skills reais + validadas pela vaga"],
                "certifications": ["certificações reais do currículo"],
                "languages": ["idiomas reais do currículo"]
              },
              "gupyCoverLetter": "carta de 3 parágrafos focando no Fit Cultural",
              "linkedInColdMessage": "mensagem de 3-4 frases para enviar ao recrutador no LinkedIn, profissional e personalizada para a vaga, sem ser genérica",
              "microProjects": [
                {
                  "title": "nome do projeto",
                  "description": "descrição breve do que construir e por que demonstra a skill",
                  "stack": "tecnologias sugeridas",
                  "difficulty": "Fácil|Médio|Avançado"
                }
              ]
            }
            
            REGRAS PARA linkedInColdMessage:
            - Mensagem curta, pessoal e que demonstre conhecimento da empresa/vaga
            - Mencione algo específico da vaga para mostrar que não é genérica
            - Tom profissional mas humano
            
            REGRAS PARA microProjects:
            - Sugira 2-3 mini-projetos que o candidato pode construir rapidamente para preencher gaps de skills
            - Cada projeto deve demonstrar uma skill que falta no currículo mas que a vaga exige
            - Seja realista: projetos de 1-2 dias, não meses
            
            === CURRÍCULO ORIGINAL (FONTE DA VERDADE) ===
            {{originalResumeText}}
            
            === DESCRIÇÃO DA VAGA (ALVO) ===
            {{jobDescription}}
            
            === VALORES DA EMPRESA ===
            {{valuesBlock}}
            
            === RESPOSTAS STAR DO USUÁRIO (experiências extras validadas) ===
            {{answersBlock}}
            """;

        var json = await SendChatAsync(prompt);
        return JsonSerializer.Deserialize<LlmRewriteResponse>(json, JsonOpts) ?? new LlmRewriteResponse();
    }

    // Retorna um array de strings a partir de um prompt que pede JSON array
    public async Task<List<string>> GetJsonArrayAsync(string prompt)
    {
        var json = await SendChatAsync(prompt);
        return JsonSerializer.Deserialize<List<string>>(json, JsonOpts) ?? [];
    }

    // Envia mensagem para a API da OpenAI e retorna o conteúdo da resposta
    private async Task<string> SendChatAsync(string userMessage)
    {
        var body = new
        {
            model = _model,
            messages = new[]
            {
                new { role = "system", content = "Você é um assistente que retorna APENAS JSON válido, sem formatação markdown." },
                new { role = "user", content = userMessage }
            },
            temperature = 0.3,
            max_tokens = 4096
        };

        var content = new StringContent(JsonSerializer.Serialize(body), Encoding.UTF8, "application/json");
        var response = await _httpClient.PostAsync("v1/chat/completions", content);
        response.EnsureSuccessStatusCode();

        var responseJson = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(responseJson);
        var messageContent = doc.RootElement
            .GetProperty("choices")[0]
            .GetProperty("message")
            .GetProperty("content")
            .GetString() ?? "{}";

        // Remove possíveis wrappers de markdown que a IA pode adicionar
        messageContent = messageContent.Trim();
        if (messageContent.StartsWith("```"))
        {
            var firstNewline = messageContent.IndexOf('\n');
            if (firstNewline > 0)
                messageContent = messageContent[(firstNewline + 1)..];
            if (messageContent.EndsWith("```"))
                messageContent = messageContent[..^3];
            messageContent = messageContent.Trim();
        }

        return messageContent;
    }
}
